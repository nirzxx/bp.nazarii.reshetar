import React from 'react';
import { Pressable, StyleSheet, Text, TextInput, View, ScrollView, Image, SafeAreaView, ActivityIndicator, Alert } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { theme } from 'src/styles/theme';

type Block = {
  id: string;
  type: 'text' | 'image' | 'code';
  content?: string;
  url?: string;
  code?: string;
  language?: string;
};

type Props = {
  navigation: any;
  route: any;
};

const LANGUAGE_OPTIONS = [
  { value: 'js', label: 'JavaScript' },
  { value: 'ts', label: 'TypeScript' },
  { value: 'python', label: 'Python' },
  { value: 'java', label: 'Java' },
  { value: 'html', label: 'HTML' },
  { value: 'css', label: 'CSS' },
  { value: 'json', label: 'JSON' },
  { value: 'bash', label: 'Bash' },
  { value: 'sql', label: 'SQL' },
  { value: 'cpp', label: 'C++' },
  { value: 'csharp', label: 'C#' },
];

export default function LessonEditScreen({ navigation, route }: Props) {
  const { lesson, onSave, onOpenQuiz } = route.params;
  const [title, setTitle] = React.useState(lesson?.title || '');
  const [blocks, setBlocks] = React.useState<Block[]>([]);
  const [submitting, setSubmitting] = React.useState(false);

  React.useEffect(() => {
    if (lesson) {
      setTitle(lesson.title || '');
      try {
        const parsed = JSON.parse(lesson.content || '[]');
        setBlocks(Array.isArray(parsed) ? parsed : []);
      } catch {
        setBlocks([]);
      }
    }
  }, [lesson]);

  React.useLayoutEffect(() => {
    navigation.setOptions({
      title: lesson ? 'Edit Lesson' : 'Create Lesson',
      headerLeft: () => (
        <Pressable onPress={() => navigation.goBack()} style={styles.headerBtn}>
          <Ionicons name="chevron-back" size={24} color={theme.colors.primary} />
        </Pressable>
      ),
      headerLeftContainerStyle: { paddingLeft: theme.spacing.md },
      headerRight: () => (
        <Pressable 
          onPress={handleSave} 
          disabled={submitting}
          style={styles.headerBtn}
        >
          {submitting ? (
            <ActivityIndicator size="small" color={theme.colors.primary} />
          ) : (
            <Ionicons name="checkmark" size={24} color={theme.colors.primary} />
          )}
        </Pressable>
      ),
      headerRightContainerStyle: { paddingRight: theme.spacing.md },
    });
  }, [navigation, lesson, submitting, title, blocks]);

  const addTextBlock = () => {
    const newBlock: Block = {
      id: Date.now().toString(),
      type: 'text',
      content: '',
    };
    setBlocks([...blocks, newBlock]);
  };

  const addImageBlock = () => {
    const newBlock: Block = {
      id: Date.now().toString(),
      type: 'image',
      url: '',
    };
    setBlocks([...blocks, newBlock]);
  };

  const addCodeBlock = () => {
    const newBlock: Block = {
      id: Date.now().toString(),
      type: 'code',
      code: '',
      language: 'js',
    };
    setBlocks([...blocks, newBlock]);
  };

  const updateBlock = (id: string, updates: Partial<Block>) => {
    setBlocks(blocks.map(b => (b.id === id ? { ...b, ...updates } : b)));
  };

  const deleteBlock = (id: string) => {
    setBlocks(blocks.filter(b => b.id !== id));
  };

  const moveBlockUp = (index: number) => {
    if (index > 0) {
      const newBlocks = [...blocks];
      [newBlocks[index - 1], newBlocks[index]] = [newBlocks[index], newBlocks[index - 1]];
      setBlocks(newBlocks);
    }
  };

  const moveBlockDown = (index: number) => {
    if (index < blocks.length - 1) {
      const newBlocks = [...blocks];
      [newBlocks[index], newBlocks[index + 1]] = [newBlocks[index + 1], newBlocks[index]];
      setBlocks(newBlocks);
    }
  };

  const handleSave = async () => {
    if (!title.trim()) {
      Alert.alert('Error', 'Please enter the lesson title');
      return;
    }
    setSubmitting(true);
    try {
      await onSave({ title, content: JSON.stringify(blocks) });
      navigation.goBack();
    } catch (err) {
      Alert.alert('Error', 'Failed to save lesson');
      console.error('Lesson save error:', err);
    } finally {
      setSubmitting(false);
    }
  };

  const handleOpenQuiz = async () => {
    if (!lesson?.id) {
      Alert.alert('Info', 'Save the lesson first, then open quiz editor.');
      return;
    }

    if (typeof onOpenQuiz === 'function') {
      await onOpenQuiz(lesson.id);
      return;
    }

    Alert.alert('Info', 'Quiz action is not available.');
  };

  return (
    <SafeAreaView style={styles.container}>
      <ScrollView style={styles.content} showsVerticalScrollIndicator={false}>
        <Text style={styles.label}>Lesson Title</Text>
        <TextInput
          value={title}
          onChangeText={setTitle}
          placeholder="Enter lesson title"
          placeholderTextColor={theme.colors.textTertiary}
          style={styles.titleInput}
        />

        <View style={styles.blocksHeader}>
          <Text style={styles.sectionTitle}>Lesson Content</Text>
          <View style={styles.addButtons}>
            <Pressable style={[styles.addBtn, { marginRight: theme.spacing.sm }]} onPress={addTextBlock}>
              <Text style={styles.addBtnText}>+ Text</Text>
            </Pressable>
            <Pressable style={[styles.addBtn, { marginRight: theme.spacing.sm }]} onPress={addImageBlock}>
              <Text style={styles.addBtnText}>+ Image</Text>
            </Pressable>            <Pressable style={[styles.addBtn, { marginRight: theme.spacing.md }]} onPress={addCodeBlock}>
              <Text style={styles.addBtnText}>Code</Text>
            </Pressable>            <Pressable style={styles.addBtn} onPress={handleOpenQuiz}>
              <Text style={styles.addBtnText}>+ Quiz</Text>
            </Pressable>
          </View>
        </View>

        {blocks.length === 0 && (
          <View style={styles.emptyState}>
            <Text style={styles.emptyIcon}>📝</Text>
            <Text style={styles.emptyText}>No content blocks</Text>
            <Text style={styles.emptySubtext}>Add text blocks or images</Text>
          </View>
        )}

        {blocks.map((block, index) => (
          <View key={block.id} style={styles.block}>
            <View style={styles.blockHeader}>
              <Text style={styles.blockType}>
                {block.type === 'text' ? '📝 Text' : block.type === 'image' ? '🖼️ Image' : '💻 Code'}
              </Text>
              <View style={styles.blockActions}>
                {index > 0 && (
                  <Pressable onPress={() => moveBlockUp(index)} style={[styles.blockBtn, { marginRight: theme.spacing.xs }]}>
                    <Text style={styles.blockBtnText}>↑</Text>
                  </Pressable>
                )}
                {index < blocks.length - 1 && (
                  <Pressable onPress={() => moveBlockDown(index)} style={[styles.blockBtn, { marginRight: theme.spacing.xs }]}>
                    <Text style={styles.blockBtnText}>↓</Text>
                  </Pressable>
                )}
                <Pressable onPress={() => deleteBlock(block.id)} style={[styles.blockBtn, styles.deleteBtn]}>
                  <Text style={styles.deleteBtnText}>✕</Text>
                </Pressable>
              </View>
            </View>

            {block.type === 'text' ? (
              <TextInput
                value={block.content || ''}
                onChangeText={(text) => updateBlock(block.id, { content: text })}
                placeholder="Enter text..."
                placeholderTextColor={theme.colors.textTertiary}
                style={styles.textInput}
                multiline
              />
            ) : block.type === 'image' ? (
              <View>
                <TextInput
                  value={block.url || ''}
                  onChangeText={(text) => updateBlock(block.id, { url: text })}
                  placeholder="Image URL (http://localhost:4000/uploads/...)"
                  placeholderTextColor={theme.colors.textTertiary}
                  style={styles.urlInput}
                />
                {block.url && (
                  <Image
                    source={{ uri: block.url }}
                    style={styles.imagePreview}
                    resizeMode="contain"
                  />
                )}
              </View>
            ) : (
              <View>
                <Text style={styles.label}>Language</Text>
                <View style={styles.pickerContainer}>
                  {LANGUAGE_OPTIONS.map((lang) => (
                    <Pressable
                      key={lang.value}
                      style={[
                        styles.languageChip,
                        block.language === lang.value && styles.languageChipSelected
                      ]}
                      onPress={() => updateBlock(block.id, { language: lang.value })}
                    >
                      <Text style={[
                        styles.languageChipText,
                        block.language === lang.value && styles.languageChipTextSelected
                      ]}>
                        {lang.label}
                      </Text>
                    </Pressable>
                  ))}
                </View>
                <Text style={styles.label}>Code</Text>
                <TextInput
                  value={block.code || ''}
                  onChangeText={(text) => updateBlock(block.id, { code: text })}
                  placeholder="Paste code here..."
                  placeholderTextColor={theme.colors.textTertiary}
                  style={[styles.textInput, { fontFamily: 'monospace' }]}
                  multiline
                />
              </View>
            )}
          </View>
        ))}

        <View style={styles.spacer} />
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: theme.colors.background,
  },
  headerBtn: {
    padding: theme.spacing.md,
  },
  content: {
    flex: 1,
    paddingHorizontal: theme.spacing.lg,
  },
  label: {
    fontSize: theme.typography.caption.fontSize,
    fontWeight: '600',
    color: theme.colors.textSecondary,
    marginTop: theme.spacing.lg,
    marginBottom: theme.spacing.sm,
  },
  titleInput: {
    ...theme.typography.h3,
    borderWidth: 1,
    borderColor: theme.colors.border,
    borderRadius: theme.borderRadius.md,
    padding: theme.spacing.md,
    color: theme.colors.textPrimary,
    marginBottom: theme.spacing.lg,
  },
  blocksHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: theme.spacing.md,
  },
  sectionTitle: {
    ...theme.typography.h4,
    color: theme.colors.textPrimary,
  },
  addButtons: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  addBtn: {
    backgroundColor: theme.colors.primary,
    paddingVertical: theme.spacing.sm,
    paddingHorizontal: theme.spacing.md,
    borderRadius: theme.borderRadius.md,
  },
  addBtnSecondary: {
    backgroundColor: theme.colors.secondary,
  },
  addBtnText: {
    ...theme.typography.button,
    color: theme.colors.background,
  },
  emptyState: {
    alignItems: 'center',
    paddingVertical: theme.spacing.xl,
  },
  emptyIcon: {
    fontSize: 48,
    marginBottom: theme.spacing.md,
  },
  emptyText: {
    fontSize: theme.typography.body.fontSize,
    color: theme.colors.textPrimary,
    marginBottom: theme.spacing.sm,
  },
  emptySubtext: {
    fontSize: theme.typography.caption.fontSize,
    color: theme.colors.textTertiary,
  },
  block: {
    backgroundColor: theme.colors.surfaceVariant,
    borderRadius: theme.borderRadius.md,
    padding: theme.spacing.md,
    marginBottom: theme.spacing.md,
  },
  blockHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: theme.spacing.md,
  },
  blockType: {
    fontSize: theme.typography.body.fontSize,
    fontWeight: '600',
    color: theme.colors.textPrimary,
  },
  blockActions: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  blockBtn: {
    paddingVertical: theme.spacing.xs,
    paddingHorizontal: theme.spacing.sm,
    backgroundColor: theme.colors.primary,
    borderRadius: theme.borderRadius.sm,
  },
  blockBtnText: {
    fontSize: theme.typography.caption.fontSize,
    color: theme.colors.background,
  },
  deleteBtn: {
    backgroundColor: theme.colors.error,
  },
  deleteBtnText: {
    fontSize: theme.typography.caption.fontSize,
    color: theme.colors.background,
  },
  pickerContainer: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: theme.spacing.xs,
    marginBottom: theme.spacing.md,
  },
  languageChip: {
    paddingVertical: theme.spacing.xs,
    paddingHorizontal: theme.spacing.md,
    borderRadius: theme.borderRadius.sm,
    backgroundColor: theme.colors.backgroundSecondary,
    borderWidth: 1,
    borderColor: theme.colors.border,
  },
  languageChipSelected: {
    backgroundColor: theme.colors.primary,
    borderColor: theme.colors.primary,
  },
  languageChipText: {
    fontSize: theme.typography.caption.fontSize,
    color: theme.colors.textSecondary,
  },
  languageChipTextSelected: {
    color: theme.colors.background,
    fontWeight: '600',
  },
  textInput: {
    ...theme.typography.body,
    borderWidth: 1,
    borderColor: theme.colors.border,
    borderRadius: theme.borderRadius.md,
    padding: theme.spacing.md,
    color: theme.colors.textPrimary,
    minHeight: 280,
    maxHeight: 400,
    textAlignVertical: 'top',
  },
  urlInput: {
    ...theme.typography.body,
    borderWidth: 1,
    borderColor: theme.colors.border,
    borderRadius: theme.borderRadius.md,
    padding: theme.spacing.md,
    color: theme.colors.textPrimary,
    marginBottom: theme.spacing.sm,
  },
  imagePreview: {
    width: '100%',
    height: 200,
    borderRadius: theme.borderRadius.md,
    backgroundColor: theme.colors.backgroundSecondary,
  },
  spacer: {
    height: theme.spacing.xl,
  },
});
