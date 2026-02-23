import React from 'react';
import { Pressable, StyleSheet, Text, TextInput, View, ScrollView, Image, SafeAreaView, ActivityIndicator, Alert } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { theme } from 'src/styles/theme';

type Block = {
  id: string;
  type: 'text' | 'image';
  content?: string;
  url?: string;
};

type Props = {
  navigation: any;
  route: any;
};

export default function LessonEditScreen({ navigation, route }: Props) {
  const { lesson, courseId, onSave } = route.params;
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
      headerShown: false,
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
    console.log('[LessonEdit] Save started', { lessonId: lesson?.id, title });
    setSubmitting(true);
    try {
      await onSave({ title, content: JSON.stringify(blocks) });
      console.log('[LessonEdit] Save success', { lessonId: lesson?.id });
      navigation.goBack();
    } catch (err) {
      Alert.alert('Error', 'Failed to save lesson');
      console.error('[LessonEdit] Save failed', err);
      console.error('Lesson save error:', err);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.topBar}>
        <Pressable onPress={() => navigation.goBack()} style={styles.topBarBtn}>
          <Ionicons name="close" size={25} color={theme.colors.primary} />
        </Pressable>
        <Pressable 
          onPress={handleSave} 
          disabled={submitting}
          style={styles.topBarBtn}
        >
          {submitting ? (
            <ActivityIndicator size="small" color={theme.colors.primary} />
          ) : (
            <Ionicons name="checkmark" size={25} color={theme.colors.primary} />
          )}
        </Pressable>
      </View>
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
            <Pressable style={[styles.addBtn, { marginRight: theme.spacing.md }]} onPress={addTextBlock}>
              <Text style={styles.addBtnText}>Text</Text>
            </Pressable>
            <Pressable style={styles.addBtn} onPress={addImageBlock}>
              <Text style={styles.addBtnText}>Image</Text>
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
                {block.type === 'text' ? '📝 Text' : '🖼️ Image'}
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
            ) : (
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
  topBar: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: theme.spacing.lg,
    paddingVertical: theme.spacing.md,
    backgroundColor: theme.colors.surface,
    borderBottomWidth: 1,
    borderBottomColor: theme.colors.border,
    paddingLeft: theme.spacing.lg,
    paddingRight: theme.spacing.lg,
  },
  topBarBtn: {
    padding: theme.spacing.sm,
  },
  headerBtn: {
    padding: theme.spacing.md,
  },
  content: {
    flex: 1,
    paddingHorizontal: theme.spacing.lg,
    width: '100%',
  },
  backBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: theme.spacing.xs,
    paddingVertical: theme.spacing.xs,
    paddingHorizontal: theme.spacing.sm,
  },
  backText: {
    ...theme.typography.body,
    color: theme.colors.primary,
    fontWeight: '600',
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
    borderRadius: 4,
    padding: theme.spacing.md,
    color: theme.colors.textPrimary,
    marginBottom: theme.spacing.lg,
    outlineStyle: 'none',
  },
  blocksHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: theme.spacing.md,
  },
  sectionTitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: theme.spacing.md,
  },
  topBackBtn: {
    alignItems: 'flex-start',
    marginBottom: theme.spacing.md,
    marginLeft: -theme.spacing.lg,
    marginTop: -theme.spacing.lg,
    paddingLeft: theme.spacing.lg,
  },
  backBtn: {
    paddingVertical: theme.spacing.xs,
    paddingHorizontal: theme.spacing.xs,
  },
  backText: {
    ...theme.typography.body,
    color: theme.colors.primary,
    fontWeight: '600',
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
    paddingVertical: 0,
    paddingHorizontal: 0,
  },
  addBtnSecondary: {
    backgroundColor: 'transparent',
  },
  addBtnText: {
    ...theme.typography.body,
    color: theme.colors.primary,
    fontWeight: '600',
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
  textInput: {
    ...theme.typography.body,
    borderWidth: 1,
    borderColor: theme.colors.border,
    borderRadius: 4,
    padding: theme.spacing.md,
    color: theme.colors.textPrimary,
    minHeight: 280,
    maxHeight: 400,
    textAlignVertical: 'top',
    outlineStyle: 'none',
  },
  urlInput: {
    ...theme.typography.body,
    borderWidth: 1,
    borderColor: theme.colors.border,
    borderRadius: 4,
    padding: theme.spacing.md,
    color: theme.colors.textPrimary,
    marginBottom: theme.spacing.sm,
    outlineStyle: 'none',
  },
  imagePreview: {
    width: '100%',
    height: 200,
    borderRadius: 4,
    backgroundColor: theme.colors.backgroundSecondary,
  },
  spacer: {
    height: theme.spacing.xl,
  },
});
