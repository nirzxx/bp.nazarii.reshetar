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
  const { lesson, courseId, onSave, onOpenQuiz } = route.params;
  const [title, setTitle] = React.useState(lesson?.title || '');
  const [blocks, setBlocks] = React.useState<Block[]>([]);
  const [attachmentUrl, setAttachmentUrl] = React.useState(lesson?.attachment_url || '');
  const [submitting, setSubmitting] = React.useState(false);

  const normalizeImageUrl = (rawUrl?: string) => {
    const input = (rawUrl || '').trim();
    if (!input) return '';

    try {
      const parsed = new URL(input);
      if (parsed.hostname.includes('google.') && parsed.pathname.includes('/imgres')) {
        const imgUrl = parsed.searchParams.get('imgurl');
        if (imgUrl) return decodeURIComponent(imgUrl);
      }
    } catch {
      return input;
    }

    return input;
  };

  const getGoogleDriveFileId = (rawUrl?: string) => {
    const input = (rawUrl || '').trim();
    if (!input) return null;

    try {
      const parsed = new URL(input);
      const host = parsed.hostname.toLowerCase();
      if (!host.includes('drive.google.com')) return null;

      const filePathMatch = parsed.pathname.match(/\/file\/d\/([^/]+)/);
      if (filePathMatch?.[1]) return filePathMatch[1];

      const openId = parsed.searchParams.get('id');
      if (openId) return openId;

      return null;
    } catch {
      return null;
    }
  };

  const normalizeGoogleDrivePdfUrl = (rawUrl?: string) => {
    const fileId = getGoogleDriveFileId(rawUrl);
    if (!fileId) return (rawUrl || '').trim();
    return `https://drive.google.com/file/d/${fileId}/preview`;
  };

  const isDirectPdfUrl = (rawUrl?: string) => {
    const input = (rawUrl || '').trim();
    if (!input) return false;

    try {
      const parsed = new URL(input);
      if (!['http:', 'https:'].includes(parsed.protocol)) return false;

      const path = parsed.pathname.toLowerCase();
      if (path.endsWith('.pdf')) return true;

      const full = `${parsed.pathname}${parsed.search}`.toLowerCase();
      return full.includes('.pdf');
    } catch {
      return false;
    }
  };

  React.useEffect(() => {
    if (lesson) {
      setTitle(lesson.title || '');
      setAttachmentUrl(lesson.attachment_url || '');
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
      Alert.alert('Chyba', 'Zadajte názov lekcie');
      return;
    }

    const trimmedAttachmentUrl = attachmentUrl.trim();
    if (trimmedAttachmentUrl) {
      const fileId = getGoogleDriveFileId(trimmedAttachmentUrl);
      const directPdf = isDirectPdfUrl(trimmedAttachmentUrl);
      if (!fileId && !directPdf) {
        Alert.alert('Neplatný odkaz na PDF', 'Zadajte odkaz na súbor v Google Drive alebo priamu URL na .pdf.');
        return;
      }
    }

    console.log('[LessonEdit] Save started', { lessonId: lesson?.id, title });
    setSubmitting(true);
    try {
      const normalizedBlocks = blocks.map((block) =>
        block.type === 'image'
          ? { ...block, url: normalizeImageUrl(block.url) }
          : block
      );
      await onSave({
        title,
        content: JSON.stringify(normalizedBlocks),
        attachment_url: trimmedAttachmentUrl ? normalizeGoogleDrivePdfUrl(trimmedAttachmentUrl) : null,
      });
      console.log('[LessonEdit] Save success', { lessonId: lesson?.id });
      navigation.goBack();
    } catch (err) {
      Alert.alert('Chyba', 'Nepodarilo sa uložiť lekciu');
      console.error('[LessonEdit] Save failed', err);
      console.error('Lesson save error:', err);
    } finally {
      setSubmitting(false);
    }
  };

  const handleOpenQuiz = async () => {
    if (!lesson?.id) {
      Alert.alert('Informácia', 'Najprv uložte lekciu, potom otvorte editor kvízu.');
      return;
    }

    if (typeof onOpenQuiz === 'function') {
      await onOpenQuiz(lesson.id);
      return;
    }

    Alert.alert('Informácia', 'Akcia s kvízom nie je dostupná.');
  };

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.topBar}>
        <Pressable onPress={() => navigation.goBack()} style={styles.backBtn}>
          <Ionicons name="arrow-back" size={18} color={theme.colors.primary} />
          <Text style={styles.backText}>Späť</Text>
        </Pressable>
        <Pressable
          onPress={handleSave}
          disabled={submitting}
          style={[styles.saveBtn, submitting && styles.saveBtnDisabled]}
        >
          {submitting ? <ActivityIndicator color={theme.colors.background} size="small" /> : <Text style={styles.saveBtnText}>Uložiť</Text>}
        </Pressable>
      </View>

      <ScrollView style={styles.content} showsVerticalScrollIndicator={false}>
        <Text style={styles.label}>Názov lekcie</Text>
        <TextInput
          value={title}
          onChangeText={setTitle}
          placeholder="Zadajte názov lekcie"
          placeholderTextColor={theme.colors.textTertiary}
          style={styles.titleInput}
        />

        <Text style={styles.label}>Odkaz na PDF (voliteľný)</Text>
        <TextInput
          value={attachmentUrl}
          onChangeText={setAttachmentUrl}
          placeholder="Odkaz z Google Drive alebo https://example.com/file.pdf"
          placeholderTextColor={theme.colors.textTertiary}
          style={styles.urlInput}
          autoCapitalize="none"
          autoCorrect={false}
        />
        <Text style={styles.helperText}>Študenti otvoria tento súbor v režime len na čítanie na obrazovke lekcie.</Text>

        <View style={styles.blocksHeader}>
          <Text style={styles.sectionTitle}>Obsah lekcie</Text>
          <View style={styles.addButtons}>
            <Pressable style={[styles.addBtn, { marginRight: theme.spacing.md }]} onPress={addTextBlock}>
              <Text style={styles.addBtnText}>Text</Text>
            </Pressable>
            <Pressable style={[styles.addBtn, { marginRight: theme.spacing.md }]} onPress={addImageBlock}>
              <Text style={styles.addBtnText}>Obrázok</Text>
            </Pressable>
            <Pressable style={[styles.addBtn, { marginRight: theme.spacing.md }]} onPress={addCodeBlock}>
              <Text style={styles.addBtnText}>Kód</Text>
            </Pressable>
            <Pressable style={styles.addBtn} onPress={handleOpenQuiz}>
              <Text style={styles.addBtnText}>Kvíz</Text>
            </Pressable>
          </View>
        </View>

        {blocks.length === 0 && (
          <View style={styles.emptyState}>
            <Ionicons name="document-text-outline" size={44} color={theme.colors.textSecondary} style={styles.emptyIcon} />
            <Text style={styles.emptyText}>Žiadne bloky obsahu</Text>
            <Text style={styles.emptySubtext}>Pridajte textové bloky alebo obrázky</Text>
          </View>
        )}

        {blocks.map((block, index) => (
          <View key={block.id} style={styles.block}>
            <View style={styles.blockHeader}>
              <Text style={styles.blockType}>
                {block.type === 'text' ? 'Text' : block.type === 'image' ? 'Obrázok' : 'Kód'}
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
                placeholder="Zadajte text..."
                placeholderTextColor={theme.colors.textTertiary}
                style={styles.textInput}
                multiline
              />
            ) : block.type === 'image' ? (
              <View>
                <TextInput
                  value={block.url || ''}
                  onChangeText={(text) => updateBlock(block.id, { url: normalizeImageUrl(text) })}
                  placeholder="URL obrázka (http://localhost:4000/uploads/...)"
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
                <Text style={styles.label}>Jazyk</Text>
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
                <Text style={styles.label}>Kód</Text>
                <TextInput
                  value={block.code || ''}
                  onChangeText={(text) => updateBlock(block.id, { code: text })}
                  placeholder="Vložte sem kód..."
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
  saveBtn: {
    backgroundColor: theme.colors.primary,
    borderRadius: theme.borderRadius.sm,
    paddingVertical: theme.spacing.xs,
    paddingHorizontal: theme.spacing.md,
    minWidth: 72,
    alignItems: 'center',
    justifyContent: 'center',
  },
  saveBtnDisabled: {
    opacity: 0.7,
  },
  saveBtnText: {
    ...theme.typography.body,
    color: theme.colors.background,
    fontWeight: '700',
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
    borderRadius: 4,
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
    borderRadius: 4,
    padding: theme.spacing.md,
    color: theme.colors.textPrimary,
    marginBottom: theme.spacing.sm,
  },
  imagePreview: {
    width: '100%',
    height: 200,
    borderRadius: 4,
    backgroundColor: theme.colors.backgroundSecondary,
  },
  helperText: {
    ...theme.typography.caption,
    color: theme.colors.textSecondary,
    marginTop: -theme.spacing.xs,
    marginBottom: theme.spacing.sm,
  },
  spacer: {
    height: theme.spacing.xl,
  },
});
