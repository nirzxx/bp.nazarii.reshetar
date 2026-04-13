import React from 'react';
import { View, Text, Button, TextInput, StyleSheet, Alert, TouchableOpacity, ScrollView, Linking, Platform, Animated, ActivityIndicator } from 'react-native';
import * as DocumentPicker from 'expo-document-picker';
import { addCourse, getCourse, updateCourse, removeCourse } from 'src/store/courses';
import { listQuizzes, createQuiz } from 'src/store/quizzes';
import { CourseForm } from 'src/components/CourseForm';
import { theme } from 'src/styles/theme';
import { useResponsive, getResponsiveContainerStyle } from 'src/styles/responsive';
import { FullScreenTextEditor } from 'src/components/FullScreenTextEditor';
import { getApiUrl } from 'src/services/api';

const API_URL = getApiUrl();

// Web file input ref
let webFileInput: HTMLInputElement | null = null;

export default function TeacherCourseEditScreen({ route, navigation }: any) {
  const id = route?.params?.id as string | undefined;
  const [course, setCourse] = React.useState<any | undefined>(undefined);
  const [modules, setModules] = React.useState<any[]>([]);
  const [uploading, setUploading] = React.useState(false);
  const [activeUploadModule, setActiveUploadModule] = React.useState<string | null>(null);
  const [currentTitle, setCurrentTitle] = React.useState('');
  const [currentDescription, setCurrentDescription] = React.useState('');
  const [currentPassword, setCurrentPassword] = React.useState('');
  const [quizzes, setQuizzes] = React.useState<any[]>([]);
  const [editingQuizzes, setEditingQuizzes] = React.useState<Record<string, any>>({});
  const [saveStatus, setSaveStatus] = React.useState<'idle' | 'saving' | 'saved' | 'error'>('idle');
  const scaleAnim = React.useRef(new Animated.Value(1)).current;
  const opacityAnim = React.useRef(new Animated.Value(1)).current;
  const responsive = useResponsive();

  // Create hidden file input for web
  React.useEffect(() => {
    if (Platform.OS === 'web') {
      webFileInput = document.createElement('input');
      webFileInput.type = 'file';
      webFileInput.style.display = 'none';
      webFileInput.onchange = handleWebFileSelect;
      document.body.appendChild(webFileInput);
      return () => {
        if (webFileInput) {
          document.body.removeChild(webFileInput);
          webFileInput = null;
        }
      };
    }
  }, []);

  const handleWebFileSelect = async (e: any) => {
    const file = e.target?.files?.[0];
    if (!file || !activeUploadModule) return;
    const [, blockId] = activeUploadModule.split('::');
    await uploadFile(file, blockId);
    if (webFileInput) webFileInput.value = '';
  };

  const uploadFile = async (file: any, blockId: string) => {
    setUploading(true);
    try {
      const form = new FormData();
      form.append('file', file, file.name || 'upload');
      const up = await fetch(`${API_URL}/upload`, { method: 'POST', body: form });
      const data = await up.json();
      if (data?.url) {
        const fullUrl = `${API_URL}${data.url}`;
        const [moduleId, ] = activeUploadModule?.split('::') || [];
        if (moduleId) {
          updateBlock(moduleId, blockId, { url: fullUrl });
        }
        Alert.alert('Nahrané', 'Súbor bol úspešne nahraný.');
      } else {
        Alert.alert('Nahrávanie zlyhalo', 'Server nevrátil URL');
      }
    } catch (e: any) {
      Alert.alert('Chyba nahrávania', e.message || 'Nepodarilo sa nahrať súbor');
    } finally {
      setUploading(false);
      setActiveUploadModule(null);
    }
  };

  const loadCourse = React.useCallback(async () => {
    if (id) {
      const data = await getCourse(id);
      setCourse(data);
      setCurrentTitle(data?.title || '');
      setCurrentDescription(data?.description || '');
      setCurrentPassword(data?.password || '');
      const lessons = (data?.lessons || []).map((lesson: any) => {
        let blocks = [];
        try {
          const parsed = JSON.parse(lesson.content || '[]');
          blocks = Array.isArray(parsed) ? parsed : [];
        } catch {
          blocks = [];
        }
        return { ...lesson, blocks, content: undefined };
      });
      setModules(lessons);
      const qs = await listQuizzes(id);
      setQuizzes(qs);
      
      // Load quiz names for blocks
      await loadQuizTitlesForBlocks(lessons);
    }
  }, [id]);

  const loadQuizTitlesForBlocks = async (lessons: any[]) => {
    const { getQuiz } = await import('src/store/quizzes');
    
    for (const lesson of lessons) {
      for (const block of lesson.blocks || []) {
        if (block.type === 'quiz' && block.quizId) {
          try {
            const quiz = await getQuiz(block.quizId);
            if (quiz && quiz.title) {
              updateBlock(lesson.id, block.id, { quizTitle: quiz.title });
            }
          } catch (e) {
            console.error('Failed to load quiz title', e);
          }
        }
      }
    }
  };

  const addTempModule = () => {
    const tempId = `temp-${Date.now()}`;
    setModules(prev => [...prev, { id: tempId, title: '', blocks: [], isNew: true }]);
  };

  const addBlock = (moduleId: string, type: 'text' | 'image' | 'quiz') => {
    const blockId = `block-${Date.now()}`;
    setModules(prev => prev.map(m => {
      if (m.id === moduleId) {
        let newBlock;
        if (type === 'text') {
          newBlock = { id: blockId, type: 'text', content: '' };
        } else if (type === 'image') {
          newBlock = { id: blockId, type: 'image', url: '' };
        } else {
          newBlock = { id: blockId, type: 'quiz', quizId: null };
        }
        const currentBlocks = Array.isArray(m.blocks) ? m.blocks : [];
        return { ...m, blocks: [...currentBlocks, newBlock], dirty: !m.isNew };
      }
      return m;
    }));
  };

  const updateBlock = (moduleId: string, blockId: string, data: any) => {
    setModules(prev => prev.map(m => {
      if (m.id === moduleId) {
        const updatedModule = {
          ...m,
          blocks: (m.blocks || []).map((b: any) => b.id === blockId ? { ...b, ...data } : b),
          dirty: true
        };
        
        // If this is a quiz block with quizId - save immediately
        if (data.quizId && !m.isNew) {
          const content = JSON.stringify(updatedModule.blocks || []);
          fetch(`${API_URL}/lessons/${moduleId}`, {
            method: 'PATCH',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ title: updatedModule.title, content, attachment_url: null }),
          }).catch(() => {});
        }
        
        return updatedModule;
      }
      return m;
    }));
  };

  const removeBlock = (moduleId: string, blockId: string) => {
    setModules(prev => prev.map(m => {
      if (m.id === moduleId) {
        return { ...m, blocks: (m.blocks || []).filter((b: any) => b.id !== blockId), dirty: !m.isNew };
      }
      return m;
    }));
  };

  const updateModuleTitle = (moduleId: string, title: string) => {
    setModules(prev => prev.map(m => m.id === moduleId ? { ...m, title, dirty: !m.isNew } : m));
  };

  const removeTempModule = (moduleId: string) => {
    setModules(prev => prev.filter(m => m.id !== moduleId));
  };

  const loadQuizForBlock = async (blockId: string, quizId: number) => {
    const { getQuiz } = await import('src/store/quizzes');
    const quiz = await getQuiz(quizId);
    setEditingQuizzes(prev => ({ ...prev, [blockId]: quiz }));
  };

  const createNewQuizForBlock = async (blockId: string, moduleId: string) => {
    if (!id) return;
    try {
      const quiz = await createQuiz(id, 'Nový kvíz');
      setEditingQuizzes(prev => ({ ...prev, [blockId]: quiz }));
      
      // Update the block with quiz ID and title
      updateBlock(moduleId, blockId, { quizId: quiz.id, quizTitle: quiz.title });
      
      // Save the module to the server immediately
      const module = modules.find(m => m.id === moduleId);
      if (module && !module.isNew) {
        const content = JSON.stringify(module.blocks || []);
        await fetch(`${API_URL}/lessons/${moduleId}`, {
          method: 'PATCH',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ title: module.title, content, attachment_url: null }),
        });
      }
      
      return quiz.id;
    } catch (e: any) {
      Alert.alert('Error', 'Failed to create quiz: ' + e.message);
    }
  };

  const addQuestionToQuiz = async (blockId: string, quizId: number) => {
    const { addQuestion } = await import('src/store/quizzes');
    await addQuestion(quizId, 'Nová otázka');
    await loadQuizForBlock(blockId, quizId);
  };

  const updateQuestionText = async (blockId: string, quizId: number, questionId: number, text: string) => {
    const { patchQuestion } = await import('src/store/quizzes');
    await patchQuestion(questionId, text);
    await loadQuizForBlock(blockId, quizId);
  };

  const deleteQuestion = async (blockId: string, quizId: number, questionId: number) => {
    const { removeQuestion } = await import('src/store/quizzes');
    await removeQuestion(questionId);
    await loadQuizForBlock(blockId, quizId);
  };

  const addAnswerToQuestion = async (blockId: string, quizId: number, questionId: number) => {
    const { addAnswer } = await import('src/store/quizzes');
    await addAnswer(questionId, 'Nová odpoveď', false);
    await loadQuizForBlock(blockId, quizId);
  };

  const updateAnswerData = async (blockId: string, quizId: number, answerId: number, updates: any) => {
    const { patchAnswer } = await import('src/store/quizzes');
    await patchAnswer(answerId, updates);
    await loadQuizForBlock(blockId, quizId);
  };

  const deleteAnswer = async (blockId: string, quizId: number, answerId: number) => {
    const { removeAnswer } = await import('src/store/quizzes');
    await removeAnswer(answerId);
    await loadQuizForBlock(blockId, quizId);
  };

  React.useEffect(() => {
    loadCourse();
  }, [loadCourse]);

  // Watch for quizTitle changes in editingQuizzes
  React.useEffect(() => {
    Object.entries(editingQuizzes).forEach(([blockId, quiz]) => {
      // Find the block and update its title
      modules.forEach(module => {
        const block = (module.blocks || []).find((b: any) => b.id === blockId);
        if (block && quiz.title && block.quizTitle !== quiz.title) {
          updateBlock(module.id, blockId, { quizTitle: quiz.title });
        }
      });
    });
  }, [editingQuizzes, modules]);

  const handleSave = React.useCallback(async () => {
    if (!currentTitle.trim()) {
      Alert.alert('Chyba overenia', 'Názov kurzu je povinný');
      return;
    }

    setSaveStatus('saving');
    try {
      if (!id) {
        const newCourse = await addCourse({ title: currentTitle, description: currentDescription, lessons: [] });
        setSaveStatus('saved');
        Alert.alert('Úspech', 'Kurz bol vytvorený!');
        navigation.replace('EditCourse', { id: newCourse.id });
        return;
      }

      await updateCourse(id, { title: currentTitle, description: currentDescription, password: currentPassword || null });

      const newModules = modules.filter(m => m.isNew);
      const dirtyModules = modules.filter(m => m.dirty && !m.isNew);

      for (const mod of newModules) {
        if (!mod.title?.trim()) {
          Alert.alert('Chyba overenia', 'Všetky moduly musia mať názov');
          return;
        }
        const content = JSON.stringify(mod.blocks || []);
        await fetch(`${API_URL}/courses/${id}/lessons`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ title: mod.title, content, attachment_url: null }),
        });
      }

      for (const mod of dirtyModules) {
        const content = JSON.stringify(mod.blocks || []);
        await fetch(`${API_URL}/lessons/${mod.id}`, {
          method: 'PATCH',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ title: mod.title, content, attachment_url: null }),
        });
      }

      setSaveStatus('saved');
      Alert.alert('Úspech', 'Všetky zmeny boli uložené!');
      await loadCourse();
      
      // Reset status after 2 seconds
      setTimeout(() => setSaveStatus('idle'), 2000);
    } catch (e: any) {
      setSaveStatus('error');
      Alert.alert('Chyba', e.message || 'Nepodarilo sa uložiť');
      setTimeout(() => setSaveStatus('idle'), 2000);
    }
  }, [id, modules, currentTitle, currentDescription, loadCourse, navigation]);

  // Animate when status changes
  React.useEffect(() => {
    Animated.sequence([
      Animated.parallel([
        Animated.timing(scaleAnim, { toValue: 0.85, duration: 100, useNativeDriver: true }),
        Animated.timing(opacityAnim, { toValue: 0.6, duration: 100, useNativeDriver: true }),
      ]),
      Animated.parallel([
        Animated.spring(scaleAnim, { toValue: 1, friction: 3, useNativeDriver: true }),
        Animated.timing(opacityAnim, { toValue: 1, duration: 200, useNativeDriver: true }),
      ]),
    ]).start();
  }, [saveStatus]);

  React.useLayoutEffect(() => {
    const getButtonContent = () => {
      if (saveStatus === 'saving') {
        return <ActivityIndicator size="small" color="#007AFF" />;
      }
      if (saveStatus === 'saved') {
        return <Text style={{ fontSize: 20 }}>✓</Text>;
      }
      if (saveStatus === 'error') {
        return <Text style={{ fontSize: 18 }}>⚠️</Text>;
      }
      return <Text style={{ fontSize: 18 }}>💾</Text>;
    };

    const getBgColor = () => {
      if (saveStatus === 'saved') return '#34C759';
      if (saveStatus === 'error') return '#FF3B30';
      return '#007AFF';
    };

    navigation.setOptions({
      headerRight: () => (
        <TouchableOpacity 
          onPress={handleSave} 
          style={{ marginRight: 16 }}
          disabled={saveStatus === 'saving'}
          activeOpacity={0.7}
        >
          <Animated.View style={[{
            width: 36,
            height: 36,
            borderRadius: 18,
            backgroundColor: getBgColor(),
            alignItems: 'center',
            justifyContent: 'center',
            transform: [{ scale: scaleAnim }],
            opacity: opacityAnim,
          }]}>
            {getButtonContent()}
          </Animated.View>
        </TouchableOpacity>
      ),
    });
  }, [navigation, handleSave, saveStatus, scaleAnim, opacityAnim]);

  const deleteModule = async (lessonId: string) => {
    await fetch(`${API_URL}/lessons/${lessonId}`, { method: 'DELETE' });
    loadCourse();
  };

  const pickAndUpload = async (moduleId: string, blockId: string) => {
    setActiveUploadModule(`${moduleId}::${blockId}`);
    if (Platform.OS === 'web') {
      webFileInput?.click();
      return;
    }
    const res = await DocumentPicker.getDocumentAsync({ copyToCacheDirectory: true });
    if (res.canceled) {
      setActiveUploadModule(null);
      return;
    }
    const file = res.assets?.[0];
    if (!file) {
      setActiveUploadModule(null);
      return;
    }
    await uploadFile(file, blockId);
  };

  return (
    <ScrollView 
      style={styles.scrollView}
      contentContainerStyle={[styles.screen, getResponsiveContainerStyle(responsive) as any]}
      showsVerticalScrollIndicator={false}
    >
      {responsive.isDesktop && (
        <View style={styles.pageHeader}>
          <Text style={styles.pageTitle}>{id ? 'Upraviť kurz' : 'Vytvoriť kurz'}</Text>
          <Text style={styles.pageSubtitle}>Spravujte údaje kurzu a moduly</Text>
        </View>
      )}

      <View style={styles.mainSection}>
        <View style={styles.sectionCard}>
          <Text style={styles.sectionTitle}>Informácie o kurze</Text>
          <CourseForm 
            initial={course} 
            onSubmit={(data, title, description) => {
              setCurrentTitle(title);
              setCurrentDescription(description);
            }} 
          />
          
          {/* Password Field */}
          <View style={styles.fieldGroup}>
            <Text style={styles.label}>Heslo kurzu (voliteľné)</Text>
            <View style={styles.passwordFieldContainer}>
              <Text style={styles.passwordIcon}>🔐</Text>
              <TextInput
                value={currentPassword}
                onChangeText={setCurrentPassword}
                style={[styles.passwordInput, { flex: 1 }]}
                placeholder="Nastavte heslo na ochranu tohto kurzu"
                placeholderTextColor={theme.colors.textTertiary}
                secureTextEntry
              />
              {currentPassword && (
                <TouchableOpacity onPress={() => setCurrentPassword('')}>
                  <Text style={styles.clearButton}>✕</Text>
                </TouchableOpacity>
              )}
            </View>
            <Text style={styles.passwordHint}>Študenti budú toto heslo potrebovať na zápis a prístup k obsahu kurzu</Text>
          </View>
        </View>

        {id && (
          <View style={styles.sectionCard}>
            <View style={styles.sectionHeader}>
              <View>
                <Text style={styles.sectionTitle}>Moduly kurzu</Text>
                <Text style={styles.sectionSubtitle}>Pridávajte a organizujte vzdelávací obsah</Text>
              </View>
              <TouchableOpacity onPress={addTempModule} style={styles.addModuleBtn}>
                <Text style={styles.addModuleBtnIcon}>+</Text>
                <Text style={styles.addModuleBtnText}>Pridať modul</Text>
              </TouchableOpacity>
            </View>

          <View style={styles.modulesContainer}>
            {modules.map((item, index) => (
              <View key={item.id} style={styles.moduleCard}>
                <View style={styles.moduleHeader}>
                  <View style={styles.moduleNumberBadge}>
                    <Text style={styles.moduleNumberText}>{index + 1}</Text>
                  </View>
                  <View style={styles.moduleTitleContainer}>
                    <Text style={styles.moduleLabel}>
                      {item.isNew ? 'Nový modul' : `Modul ${index + 1}`}
                    </Text>
                    <TextInput
                      style={styles.moduleTitleInput}
                      value={item.title}
                      placeholder="Zadajte názov modulu"
                      onChangeText={t => updateModuleTitle(item.id, t)}
                    />
                  </View>
                </View>

                <View style={styles.blocksSection}>
                  <View style={styles.blocksHeader}>
                    <Text style={styles.blocksLabel}>Bloky obsahu</Text>
                    <Text style={styles.blocksHint}>Text, obrázky alebo integrovaný kvíz</Text>
                  </View>
                  <View style={styles.addBlocksRow}>
                    <TouchableOpacity onPress={() => addBlock(item.id, 'text')} style={styles.addBlockBtn}>
                      <Text style={styles.addBlockIcon}></Text>
                      <Text style={styles.addBlockText}>Text</Text>
                    </TouchableOpacity>
                    <TouchableOpacity onPress={() => addBlock(item.id, 'image')} style={styles.addBlockBtn}>
                      <Text style={styles.addBlockIcon}></Text>
                      <Text style={styles.addBlockText}>Obrázok</Text>
                    </TouchableOpacity>
                    <TouchableOpacity onPress={() => addBlock(item.id, 'quiz')} style={styles.addBlockBtn}>
                    <Text style={styles.addBlockIcon}></Text>
                      <Text style={styles.addBlockText}>Kvíz</Text>
                    </TouchableOpacity>
                  </View>
                </View>

                <View style={styles.blockList}>
                  {Array.isArray(item.blocks) && item.blocks.map((block: any) => (
                    <View key={block.id} style={styles.blockCard}>
                      <View style={styles.blockHeader}>
                        <View style={styles.blockTypePill}>
                          <Text style={styles.blockTypeText}>
                            {block.type === 'text' ? 'TEXT' : block.type === 'image' ? 'OBRÁZOK' : block.quizTitle ? `KVÍZ · ${block.quizTitle}` : 'KVÍZ'}
                          </Text>
                        </View>
                        <TouchableOpacity onPress={() => removeBlock(item.id, block.id)} style={styles.blockRemoveBtn}>
                          <Text style={styles.blockRemoveText}>Odstrániť</Text>
                        </TouchableOpacity>
                      </View>

                      {block.type === 'text' ? (
                        <View style={styles.textEditorRow}>
                          <FullScreenTextEditor
                            value={block.content || ''}
                            onSave={async (t) => updateBlock(item.id, block.id, { content: t })}
                            title="Upraviť textový blok"
                            placeholder="Zadajte textový obsah"
                            buttonLabel="Upraviť text"
                          />
                        </View>
                      ) : block.type === 'image' ? (
                        <>
                          <TextInput
                            style={styles.input}
                            value={block.url || ''}
                            placeholder="URL obrázka"
                            placeholderTextColor={theme.colors.textTertiary}
                            onChangeText={t => updateBlock(item.id, block.id, { url: t })}
                          />
                          <TouchableOpacity 
                            onPress={() => pickAndUpload(item.id, block.id)} 
                            style={[styles.uploadBtn, uploading && { opacity: 0.6 }]} 
                            disabled={uploading}
                          >
                            <Text style={styles.uploadBtnText}>
                              {uploading ? 'Nahráva sa...' : 'Vybrať obrázok'}
                            </Text>
                          </TouchableOpacity>
                        </>
                      ) : (
                        <View style={styles.quizInlineSection}>
                          {!block.quizId ? (
                            <TouchableOpacity
                              style={styles.createQuizInlineBtn}
                              onPress={async () => {
                                const newQuizId = await createNewQuizForBlock(block.id, item.id);
                                if (newQuizId) {
                                  navigation.navigate('EditQuiz', { quizId: newQuizId });
                                }
                              }}
                            >
                              <Text style={styles.createQuizInlineBtnText}>Vytvoriť a upraviť kvíz</Text>
                            </TouchableOpacity>
                          ) : (
                            <TouchableOpacity
                              style={styles.createQuizInlineBtn}
                              onPress={() => navigation.navigate('EditQuiz', { quizId: block.quizId })}
                            >
                              <Text style={styles.createQuizInlineBtnText}>
                                {block.quizTitle || 'Kvíz'} (ID: {block.quizId})
                              </Text>
                            </TouchableOpacity>
                          )}
                        </View>
                      )}
                    </View>
                  ))}
                </View>

                <View style={styles.moduleActions}>
                  {item.isNew ? (
                    <TouchableOpacity style={styles.cancelBtn} onPress={() => removeTempModule(item.id)}>
                      <Text style={styles.cancelBtnText}>Zrušiť</Text>
                    </TouchableOpacity>
                  ) : (
                    <TouchableOpacity onPress={() => deleteModule(item.id)} style={styles.deleteModuleBtn}>
                      <Text style={styles.deleteModuleBtnText}>Odstrániť modul</Text>
                    </TouchableOpacity>
                  )}
                </View>
              </View>
            ))}
          </View>
          
          {id && (
            <TouchableOpacity 
              style={styles.deleteCourseBtn}
              onPress={async () => {
                if (Platform.OS === 'web') {
                  if (window.confirm('Naozaj chcete odstrániť tento kurz?')) {
                    await removeCourse(id);
                    navigation.goBack();
                  }
                } else {
                  Alert.alert(
                    'Odstrániť kurz',
                    'Naozaj chcete odstrániť tento kurz?',
                    [
                      { text: 'Zrušiť', style: 'cancel' },
                      { 
                        text: 'Odstrániť', 
                        style: 'destructive',
                        onPress: async () => {
                          await removeCourse(id);
                          navigation.goBack();
                        }
                      }
                    ]
                  );
                }
              }}
            >
              <Text style={styles.deleteCourseBtnText}>Odstrániť celý kurz</Text>
            </TouchableOpacity>
          )}
          </View>
        )}
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create<any>({
  scrollView: {
    flex: 1,
    backgroundColor: theme.colors.background,
  },
  screen: {
    paddingVertical: theme.spacing.xl,
    paddingHorizontal: theme.spacing.xl,
    gap: theme.spacing.xl,
  },
  pageHeader: {
    backgroundColor: theme.colors.surface,
    borderRadius: theme.borderRadius.lg,
    padding: theme.spacing.xl,
    gap: theme.spacing.xs,
    ...theme.shadows.md,
    borderWidth: 1,
    borderColor: theme.colors.border,
  },
  pageTitle: {
    ...theme.typography.h2,
    color: theme.colors.text,
  },
  pageSubtitle: {
    ...theme.typography.body,
    color: theme.colors.textSecondary,
  },
  mainSection: {
    gap: theme.spacing.xl,
  },
  sectionCard: {
    backgroundColor: theme.colors.surface,
    borderRadius: theme.borderRadius.lg,
    padding: theme.spacing.xl,
    gap: theme.spacing.lg,
    ...theme.shadows.md,
    borderWidth: 1,
    borderColor: theme.colors.border,
  },
  sectionHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    flexWrap: 'wrap',
    gap: theme.spacing.md,
  },
  sectionTitle: {
    ...theme.typography.h3,
    color: theme.colors.text,
  },
  sectionSubtitle: {
    ...theme.typography.caption,
    color: theme.colors.textSecondary,
  },
  addModuleBtn: {
    backgroundColor: theme.colors.primary,
    paddingVertical: theme.spacing.md,
    paddingHorizontal: theme.spacing.lg,
    borderRadius: theme.borderRadius.md,
    flexDirection: 'row',
    alignItems: 'center',
    gap: theme.spacing.sm,
    ...theme.shadows.sm,
  },
  addModuleBtnIcon: {
    fontSize: 18,
    color: '#fff',
    fontWeight: '700',
  },
  addModuleBtnText: {
    ...theme.typography.button,
    color: '#fff',
    fontSize: 15,
  },
  modulesContainer: {
    gap: theme.spacing.lg,
  },
  moduleCard: {
    backgroundColor: theme.colors.surface,
    borderRadius: theme.borderRadius.lg,
    padding: theme.spacing.xl,
    gap: theme.spacing.lg,
    borderWidth: 1,
    borderColor: theme.colors.border,
    ...theme.shadows.md,
  },
  moduleHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: theme.spacing.md,
  },
  moduleNumberBadge: {
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: theme.colors.primary + '20',
    borderWidth: 2,
    borderColor: theme.colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
  },
  moduleNumberText: {
    ...theme.typography.h4,
    color: theme.colors.primary,
  },
  moduleTitleContainer: {
    flex: 1,
    gap: theme.spacing.xs,
  },
  moduleLabel: {
    ...theme.typography.caption,
    color: theme.colors.textSecondary,
    textTransform: 'uppercase',
    fontWeight: '700',
    letterSpacing: 0.6,
  },
  moduleTitleInput: {
    ...theme.typography.body,
    backgroundColor: theme.colors.surfaceSecondary,
    borderWidth: 1,
    borderColor: theme.colors.border,
    borderRadius: theme.borderRadius.md,
    padding: theme.spacing.md,
    color: theme.colors.text,
  },
  blocksSection: {
    gap: theme.spacing.sm,
    paddingVertical: theme.spacing.sm,
  },
  blocksLabel: {
    ...theme.typography.label,
    color: theme.colors.text,
  },
  blocksHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  blocksHint: {
    ...theme.typography.caption,
    color: theme.colors.textSecondary,
  },
  addBlocksRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: theme.spacing.sm,
  },
  addBlockBtn: {
    backgroundColor: theme.colors.success,
    borderRadius: theme.borderRadius.md,
    paddingVertical: theme.spacing.md,
    paddingHorizontal: theme.spacing.lg,
    flexDirection: 'row',
    alignItems: 'center',
    gap: theme.spacing.sm,
    ...theme.shadows.sm,
  },
  addBlockIcon: {
    fontSize: 16,
    color: '#fff',
  },
  addBlockText: {
    ...theme.typography.body,
    color: '#fff',
    fontWeight: '600',
  },
  blockList: {
    gap: theme.spacing.md,
  },
  blockCard: {
    backgroundColor: theme.colors.surface,
    borderRadius: theme.borderRadius.md,
    padding: theme.spacing.lg,
    borderWidth: 1,
    borderColor: theme.colors.border,
    ...theme.shadows.sm,
    gap: theme.spacing.md,
  },
  blockHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  blockTypePill: {
    backgroundColor: theme.colors.primaryLight,
    paddingHorizontal: theme.spacing.sm,
    paddingVertical: theme.spacing.xs,
    borderRadius: theme.borderRadius.round,
  },
  blockTypeText: {
    ...theme.typography.caption,
    color: theme.colors.primary,
    fontWeight: '700',
    letterSpacing: 0.5,
  },
  blockRemoveBtn: {
    borderWidth: 1,
    borderColor: theme.colors.error,
    paddingVertical: theme.spacing.xs,
    paddingHorizontal: theme.spacing.md,
    borderRadius: theme.borderRadius.sm,
    backgroundColor: theme.colors.errorLight,
  },
  blockRemoveText: {
    ...theme.typography.caption,
    color: theme.colors.error,
    fontWeight: '600',
  },
  textEditorRow: {
    alignSelf: 'flex-start',
  },
  input: {
    ...theme.typography.body,
    backgroundColor: theme.colors.surfaceSecondary,
    borderWidth: 1,
    borderColor: theme.colors.border,
    borderRadius: theme.borderRadius.md,
    padding: theme.spacing.md,
    color: theme.colors.text,
  },
  textarea: {
    ...theme.typography.body,
    backgroundColor: theme.colors.surfaceSecondary,
    borderWidth: 1,
    borderColor: theme.colors.border,
    borderRadius: theme.borderRadius.md,
    padding: theme.spacing.md,
    color: theme.colors.text,
    minHeight: 110,
    textAlignVertical: 'top',
  },
  uploadBtn: {
    backgroundColor: theme.colors.primary,
    borderRadius: theme.borderRadius.md,
    paddingVertical: theme.spacing.md,
    paddingHorizontal: theme.spacing.lg,
    alignItems: 'center',
    alignSelf: 'flex-start',
    ...theme.shadows.sm,
  },
  uploadBtnText: {
    ...theme.typography.button,
    color: '#fff',
    letterSpacing: 0.2,
  },
  quizInlineSection: {
    gap: theme.spacing.sm,
    padding: theme.spacing.md,
    borderWidth: 1,
    borderColor: theme.colors.border,
    borderRadius: theme.borderRadius.md,
    backgroundColor: theme.colors.surfaceSecondary,
  },
  createQuizInlineBtn: {
    backgroundColor: theme.colors.primary,
    borderRadius: theme.borderRadius.md,
    paddingVertical: theme.spacing.md,
    paddingHorizontal: theme.spacing.lg,
    alignItems: 'center',
    alignSelf: 'flex-start',
    ...theme.shadows.sm,
  },
  createQuizInlineBtnText: {
    ...theme.typography.button,
    color: '#fff',
  },
  moduleActions: {
    flexDirection: 'row',
    justifyContent: 'flex-end',
    marginTop: theme.spacing.md,
    paddingTop: theme.spacing.md,
    borderTopWidth: 1,
    borderTopColor: theme.colors.border,
    gap: theme.spacing.sm,
  },
  cancelBtn: {
    backgroundColor: theme.colors.surface,
    borderRadius: theme.borderRadius.md,
    paddingVertical: theme.spacing.md,
    paddingHorizontal: theme.spacing.xl,
    borderWidth: 1,
    borderColor: theme.colors.border,
  },
  cancelBtnText: {
    ...theme.typography.button,
    color: theme.colors.textSecondary,
  },
  deleteModuleBtn: {
    backgroundColor: theme.colors.error,
    borderRadius: theme.borderRadius.md,
    paddingVertical: theme.spacing.md,
    paddingHorizontal: theme.spacing.xl,
  },
  deleteModuleBtnText: {
    ...theme.typography.button,
    color: '#fff',
  },
  deleteCourseBtn: {
    backgroundColor: theme.colors.error,
    borderRadius: theme.borderRadius.lg,
    padding: theme.spacing.lg,
    alignItems: 'center',
    marginTop: theme.spacing.xl,
    ...theme.shadows.md,
  },
  deleteCourseBtnText: {
    ...theme.typography.button,
    color: '#fff',
  },
  fieldGroup: {
    gap: theme.spacing.sm,
  },
  label: {
    ...theme.typography.label,
    color: theme.colors.text,
  },
  passwordFieldContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: theme.colors.surfaceSecondary,
    borderWidth: 1,
    borderColor: theme.colors.border,
    borderRadius: theme.borderRadius.md,
    paddingHorizontal: theme.spacing.md,
    gap: theme.spacing.sm,
  },
  passwordIcon: {
    fontSize: 18,
  },
  passwordInput: {
    ...theme.typography.body,
    color: theme.colors.text,
    paddingVertical: theme.spacing.md,
  },
  clearButton: {
    fontSize: 18,
    color: theme.colors.textSecondary,
    fontWeight: '600',
  },
  passwordHint: {
    ...theme.typography.caption,
    color: theme.colors.textSecondary,
    fontStyle: 'italic',
  },
});
