import React from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  SafeAreaView,
  ActivityIndicator,
  TouchableOpacity,
  NativeScrollEvent,
  NativeSyntheticEvent,
} from 'react-native';
import { Image } from 'expo-image';
import { useFocusEffect } from '@react-navigation/native';
import { Ionicons } from '@expo/vector-icons';
import NativePdfViewer, { toNativePdfUrl } from 'src/components/NativePdfViewer';
import { theme } from 'src/styles/theme';
import { getApiUrl, getLesson } from 'src/services/api';
import { getAttemptStatusByUserId, getQuiz } from 'src/store/quizzes';
import { useAuth } from 'src/store/AuthContext';
import { useLanguage } from 'src/store/LanguageContext';
import { normalizeRemoteImageUrl } from 'src/utils/mediaUrl';
import {
  LessonScreenNavigationProp,
  LessonScreenRouteProp,
  ROUTES,
} from 'src/types/navigation';

type Props = {
  navigation: LessonScreenNavigationProp;
  route: LessonScreenRouteProp;
};

export default function LessonScreen({ navigation, route }: Props) {
  const { courseId, moduleId, lessonId } = route.params;
  const quizPassedFromRoute = (route.params as any).quizPassed;
  const { userId } = useAuth();
  const { t } = useLanguage();
  const [loading, setLoading] = React.useState(true);
  const [contentViewed, setContentViewed] = React.useState(false);
  const [lesson, setLesson] = React.useState<any>(null);
  const [error, setError] = React.useState<string | null>(null);
  const [quizPassedState, setQuizPassedState] = React.useState(Boolean(quizPassedFromRoute));
  const [hasQuizAvailable, setHasQuizAvailable] = React.useState(false);
  const viewportHeightRef = React.useRef(0);
  const contentHeightRef = React.useRef(0);

  const getValidQuizId = React.useCallback((value: unknown): string | null => {
    if (value === null || value === undefined) return null;
    const normalized = String(value).trim();
    if (!normalized) return null;

    const lowered = normalized.toLowerCase();
    if (lowered === '0' || lowered === 'null' || lowered === 'undefined' || lowered === 'false') {
      return null;
    }

    return normalized;
  }, []);

  const inlinePdfUrl = React.useMemo(() => {
    const input = (lesson?.attachment_url || '').trim();
    return toNativePdfUrl(input);
  }, [lesson?.attachment_url]);

  const apiBaseUrl = React.useMemo(() => getApiUrl(), []);

  const extractQuizIdFromContent = React.useCallback((rawContent: unknown): string | null => {
    if (!rawContent) return null;
    try {
      const parsed = typeof rawContent === 'string' ? JSON.parse(rawContent) : rawContent;
      if (!Array.isArray(parsed)) return null;
      for (const tile of parsed) {
        if (!tile || typeof tile !== 'object') continue;
        const tileType = String((tile as any).type || '').toLowerCase();
        if (tileType !== 'quiz') continue;
        const id = getValidQuizId((tile as any).quizId ?? (tile as any).quiz_id ?? (tile as any).id);
        if (id) return id;
      }
      return null;
    } catch {
      return null;
    }
  }, [getValidQuizId]);

  const validQuizId = React.useMemo(() => {
    const directQuizId = getValidQuizId(lesson?.quizId);
    if (directQuizId) return directQuizId;
    return extractQuizIdFromContent(lesson?.content);
  }, [extractQuizIdFromContent, getValidQuizId, lesson?.content, lesson?.quizId]);
  const hasQuiz = hasQuizAvailable && Boolean(validQuizId);

  const hasCourseMaterials = React.useMemo(() => {
    const raw = lesson?.content;
    if (raw === null || raw === undefined) return false;

    if (Array.isArray(raw)) {
      return raw.length > 0;
    }

    if (typeof raw !== 'string') {
      return Boolean(raw);
    }

    const trimmed = raw.trim();
    if (!trimmed || trimmed === '[]' || trimmed === '{}') return false;

    if (trimmed.startsWith('[')) {
      try {
        const parsed = JSON.parse(trimmed);
        if (Array.isArray(parsed)) {
          return parsed.some((tile) => {
            if (!tile || typeof tile !== 'object') return false;
            return Boolean(
              String(
                tile.content ||
                tile.code ||
                tile.url ||
                tile.imageUrl ||
                tile.videoUrl ||
                ''
              ).trim()
            );
          });
        }
      } catch {
        return false;
      }
    }

    return true;
  }, [lesson?.content]);

  const loadLesson = React.useCallback(async () => {
    try {
      setLoading(true);
      setContentViewed(false);
      setHasQuizAvailable(false);
      const data = await getLesson(lessonId);
      console.log('📖 Lesson loaded:', data);
      console.log('🎯 Lesson quizId:', data?.quizId);
      setLesson(data);

      const quizId = getValidQuizId(data?.quizId) || extractQuizIdFromContent(data?.content);
      if (!quizId) {
        setHasQuizAvailable(false);
        setQuizPassedState(false);
        return;
      }

      // Keep the quiz CTA visible when an id exists even if prefetch/status checks fail.
      setHasQuizAvailable(true);

      try {
        await getQuiz(quizId);
      } catch {
        // Prefetch failure should not hide the quiz button.
      }

      if (!userId) {
        setQuizPassedState(false);
        return;
      }

      const numericQuizId = Number(quizId);
      if (!Number.isFinite(numericQuizId) || numericQuizId <= 0) {
        setQuizPassedState(false);
        return;
      }

      try {
        const attemptStatus = await getAttemptStatusByUserId(numericQuizId, userId);
        setQuizPassedState(Boolean(attemptStatus.completed && attemptStatus.passed));
      } catch {
        setQuizPassedState(false);
      }
    } catch (err) {
      console.error('Error loading lesson:', err);
      setError(t('lessonFailedLoad'));
    } finally {
      setLoading(false);
    }
  }, [extractQuizIdFromContent, getValidQuizId, lessonId, t, userId]);

  useFocusEffect(
    React.useCallback(() => {
      loadLesson();
    }, [loadLesson])
  );

  React.useEffect(() => {
    const routeQuizPassed = (route.params as any)?.quizPassed;
    if (typeof routeQuizPassed === 'boolean') {
      setQuizPassedState(routeQuizPassed);
    }
  }, [route.params]);

  React.useLayoutEffect(() => {
    if (lesson) {
      navigation.setOptions({
        title: lesson.title,
      });
    }
  }, [navigation, lesson]);

  const handleScroll = (event: NativeSyntheticEvent<NativeScrollEvent>) => {
    const { layoutMeasurement, contentOffset, contentSize } = event.nativeEvent;
    const progress = (contentOffset.y + layoutMeasurement.height) / contentSize.height;

    // Consider content viewed if scrolled 80% or more
    if (progress >= 0.8) {
      setContentViewed(true);
    }
  };

  const unlockQuizForShortContent = React.useCallback(() => {
    if (!lesson || !hasCourseMaterials) return;
    const viewportHeight = viewportHeightRef.current;
    const contentHeight = contentHeightRef.current;
    if (viewportHeight > 0 && contentHeight > 0 && contentHeight <= viewportHeight + 24) {
      setContentViewed(true);
    }
  }, [hasCourseMaterials, lesson]);

  // If the content is short (<500 chars), allow the quiz immediately
  React.useEffect(() => {
    if (!lesson) return;
    if (!hasCourseMaterials) {
      setContentViewed(true);
      return;
    }

    if (typeof lesson.content === 'string' && lesson.content.length < 500) {
      setContentViewed(true);
    }
    unlockQuizForShortContent();
  }, [hasCourseMaterials, lesson, unlockQuizForShortContent]);

  const handleStartQuiz = () => {
    if (lesson && validQuizId) {
      navigation.navigate(ROUTES.QUIZ, {
        quizId: validQuizId,
        lessonId,
        courseId,
        moduleId,
      });
    }
  };

  if (loading) {
    return (
      <View style={styles.centerContainer}>
        <ActivityIndicator size="large" color={theme.colors.primary} />
      </View>
    );
  }

  if (!lesson || error) {
    return (
      <View style={styles.centerContainer}>
        <Text style={styles.emptyIcon}>📄</Text>
        <Text style={styles.emptyText}>{error || t('lessonNotFound')}</Text>
      </View>
    );
  }

  const isCodeLikeSection = (section: string) => {
    const lines = section
      .split('\n')
      .map((line) => line.trim())
      .filter(Boolean);

    if (lines.length < 2) return false;

    const codeLikeCount = lines.filter((line) =>
      /^(const|let|var|function|if|for|while|switch|return|try|catch|import|export|class|interface|type|console\.|\{|\}|\[|\]|\(|\)|<\/?\w+|\w+\s*=|.*=>|.*;\s*$|\/\/)/i.test(line)
    ).length;

    return codeLikeCount >= Math.max(2, Math.ceil(lines.length * 0.6));
  };

  type CodeTokenType = 'plain' | 'keyword' | 'string' | 'number' | 'comment' | 'boolean' | 'operator';
  type CodeToken = { value: string; type: CodeTokenType };
  const jsKeywords = new Set([
    'const', 'let', 'var', 'function', 'return', 'if', 'else', 'for', 'while', 'switch', 'case',
    'break', 'continue', 'try', 'catch', 'finally', 'throw', 'new', 'class', 'extends', 'import',
    'export', 'from', 'default', 'async', 'await', 'typeof', 'instanceof', 'in', 'of', 'this'
  ]);

  const jsBooleans = new Set(['true', 'false', 'null', 'undefined']);

  const getTokenStyle = (type: CodeTokenType) => {
    switch (type) {
      case 'keyword':
        return styles.codeKeyword;
      case 'string':
        return styles.codeString;
      case 'number':
        return styles.codeNumber;
      case 'comment':
        return styles.codeComment;
      case 'boolean':
        return styles.codeBoolean;
      case 'operator':
        return styles.codeOperator;
      default:
        return styles.codePlain;
    }
  };

  const tokenizeJsLine = (line: string): CodeToken[] => {
    const tokens: CodeToken[] = [];
    let index = 0;

    const push = (value: string, type: CodeTokenType) => {
      if (value.length > 0) tokens.push({ value, type });
    };

    while (index < line.length) {
      const current = line[index];
      const next = line[index + 1];

      if (current === '/' && next === '/') {
        push(line.slice(index), 'comment');
        break;
      }

      if (current === '"' || current === '\'' || current === '`') {
        const quote = current;
        let end = index + 1;
        while (end < line.length) {
          if (line[end] === '\\') {
            end += 2;
            continue;
          }
          if (line[end] === quote) {
            end += 1;
            break;
          }
          end += 1;
        }
        push(line.slice(index, end), 'string');
        index = end;
        continue;
      }

      if (/\d/.test(current)) {
        let end = index + 1;
        while (end < line.length && /[\d_.]/.test(line[end])) end += 1;
        push(line.slice(index, end), 'number');
        index = end;
        continue;
      }

      if (/[A-Za-z_$]/.test(current)) {
        let end = index + 1;
        while (end < line.length && /[A-Za-z0-9_$]/.test(line[end])) end += 1;
        const word = line.slice(index, end);
        if (jsKeywords.has(word)) {
          push(word, 'keyword');
        } else if (jsBooleans.has(word)) {
          push(word, 'boolean');
        } else {
          push(word, 'plain');
        }
        index = end;
        continue;
      }

      if (/[=+\-*/%<>!&|?:.]/.test(current)) {
        let end = index + 1;
        while (end < line.length && /[=+\-*/%<>!&|?:.]/.test(line[end])) end += 1;
        push(line.slice(index, end), 'operator');
        index = end;
        continue;
      }

      push(current, 'plain');
      index += 1;
    }

    return tokens;
  };

  const renderHighlightedCode = (code: string, language: string = 'code') => {
    const lang = (language || 'code').toLowerCase();
    const shouldHighlight = ['js', 'javascript', 'ts', 'typescript', 'jsx', 'tsx'].includes(lang);

    if (!shouldHighlight) {
      return <Text style={styles.codeText}>{code}</Text>;
    }

    const lines = code.split('\n');

    return (
      <Text style={styles.codeText}>
        {lines.map((line, lineIndex) => (
          <Text key={`line-${lineIndex}`}>
            {tokenizeJsLine(line).map((token, tokenIndex) => (
              <Text key={`token-${lineIndex}-${tokenIndex}`} style={getTokenStyle(token.type)}>
                {token.value}
              </Text>
            ))}
            {lineIndex < lines.length - 1 ? '\n' : ''}
          </Text>
        ))}
      </Text>
    );
  };

  const renderCodeBlock = (key: string, code: string, language: string = 'code') => (
    <View key={key} style={styles.codeBlock}>
      <View style={styles.codeHeader}>
        <Text style={styles.codeLanguage}>{language || 'code'}</Text>
      </View>
      <ScrollView horizontal showsHorizontalScrollIndicator={false} nestedScrollEnabled={true} scrollEnabled={true}>
        {renderHighlightedCode(code, language)}
      </ScrollView>
    </View>
  );

  const parseFencedCode = (raw: string): { language: string; code: string } | null => {
    const normalized = raw
      .replace(/[“”]/g, '"')
      .replace(/[‘’]/g, "'")
      .trim();

    const lines = normalized.split('\n');
    if (lines.length < 2) return null;

    const first = lines[0].trim().replace(/^['"]+/, '').replace(/['"]+$/, '');
    const last = lines[lines.length - 1].trim().replace(/^['"]+/, '').replace(/['"]+$/, '');

    const openMatch = first.match(/^(```|'''|´´´)\s*([a-zA-Z0-9_-]+)?\s*$/);
    if (!openMatch) return null;

    const closeMatch = last.match(/^(```|'''|´´´)\s*$/);
    if (!closeMatch) return null;

    const language = openMatch[2] || 'code';
    const code = lines.slice(1, -1).join('\n');
    return { language, code };
  };

  const renderContent = () => {
    if (!lesson.content) {
      return null;
    }

    let contentData = lesson.content;
    
    // If content looks like JSON, parse it
    if (typeof contentData === 'string' && contentData.trim().startsWith('[')) {
      try {
        contentData = JSON.parse(contentData);
        // If it's an array of objects (tiles), render them
        if (Array.isArray(contentData)) {
          return contentData.map((tile, index) => {
            if (tile.type === 'text' && tile.content) {
              return (
                <Text key={tile.id || index} style={styles.paragraph}>
                  {tile.content}
                </Text>
              );
            } else if (tile.type === 'code' && tile.code) {
              return renderCodeBlock(tile.id || `code-${index}`, tile.code, tile.language || 'js');
            } else if (tile.type === 'heading' && tile.content) {
              return (
                <Text key={tile.id || index} style={styles.heading1}>
                  {tile.content}
                </Text>
              );
            } else if (tile.type === 'image' && (tile.imageUrl || tile.url)) {
              const imageUrl = normalizeRemoteImageUrl(tile.imageUrl || tile.url, apiBaseUrl);
              console.log('🖼️ Rendering image tile:', imageUrl);
              return (
                <View key={tile.id || index} style={styles.imageContainer}>
                  <Image
                    source={{ uri: imageUrl }}
                    style={styles.lessonImage}
                    contentFit="contain"
                    onError={(error) => {
                      console.log('❌ Image load error:', error);
                      console.log('Failed URL:', imageUrl);
                    }}
                    onLoad={() => console.log('✅ Image loaded successfully')}
                  />
                  {tile.caption && (
                    <Text style={styles.imageCaption}>{tile.caption}</Text>
                  )}
                </View>
              );
            } else if (tile.type === 'video' && tile.videoUrl) {
              return (
                <View key={tile.id || index} style={styles.videoPlaceholder}>
                  <Ionicons name="play-circle" size={64} color={theme.colors.primary} />
                  <Text style={styles.videoText}>{t('lessonVideo')}</Text>
                </View>
              );
            }
            return null;
          });
        }
      } catch (e) {
        // Not JSON, treat as plain text
      }
    }

    // Parse markdown-like content into sections
    const sections = contentData.split('\n\n');
    
    return sections.map((section: string, index: number) => {
      const trimmed = section.trim();
      if (!trimmed) return null;

      const fenced = parseFencedCode(trimmed);
      if (fenced) {
        return renderCodeBlock(`fenced-${index}`, fenced.code, fenced.language);
      }

      if (isCodeLikeSection(trimmed)) {
        return renderCodeBlock(`auto-${index}`, trimmed, 'js');
      }

      // Check for image markdown syntax: ![alt](url)
      const imageMatch = trimmed.match(/!\[(.*?)\]\((.*?)\)/);
      if (imageMatch) {
        const alt = imageMatch[1];
        const url = normalizeRemoteImageUrl(imageMatch[2], apiBaseUrl);
        console.log('🖼️ Found image:', url);
        return (
          <View key={index} style={styles.imageContainer}>
            <Image
              source={{ uri: url }}
              style={styles.lessonImage}
              contentFit="contain"
              onError={(error) => console.log('❌ Image load error:', error)}
              onLoad={() => console.log('✅ Image loaded:', url)}
            />
            {alt && <Text style={styles.imageCaption}>{alt}</Text>}
          </View>
        );
      }
      
      if (trimmed.startsWith('# ')) {
        return (
          <Text key={index} style={styles.heading1}>
            {trimmed.replace('# ', '')}
          </Text>
        );
      } else if (trimmed.startsWith('## ')) {
        return (
          <Text key={index} style={styles.heading2}>
            {trimmed.replace('## ', '')}
          </Text>
        );
      } else if (trimmed.startsWith('- ')) {
        const items = trimmed.split('\n');
        return (
          <View key={index} style={styles.list}>
            {items.map((item: string, i: number) => (
              <View key={i} style={styles.listItem}>
                <Text style={styles.bullet}>•</Text>
                <Text style={styles.listText}>{item.replace('- ', '')}</Text>
              </View>
            ))}
          </View>
        );
      } else {
        return (
          <Text key={index} style={styles.paragraph}>
            {trimmed}
          </Text>
        );
      }
    });
  };

  return (
    <SafeAreaView style={styles.container}>
      <ScrollView
        style={styles.scrollView}
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
        onScroll={handleScroll}
        onLayout={(event) => {
          viewportHeightRef.current = event.nativeEvent.layout.height;
          unlockQuizForShortContent();
        }}
        onContentSizeChange={(_width, height) => {
          contentHeightRef.current = height;
          unlockQuizForShortContent();
        }}
        scrollEventThrottle={16}
      >
        {!!inlinePdfUrl && (
          <View style={styles.inlinePdfSection}>
            <NativePdfViewer url={inlinePdfUrl} style={styles.inlinePdfViewer} showPageBadge={false} />
          </View>
        )}

        {lesson.duration && (
          <View style={styles.durationBadge}>
            <Ionicons name="time-outline" size={16} color={theme.colors.textSecondary} />
            <Text style={styles.durationText}>{lesson.duration}</Text>
          </View>
        )}

        {lesson.videoUrl && (
          <View style={styles.videoPlaceholder}>
            <Ionicons name="play-circle" size={64} color={theme.colors.primary} />
            <Text style={styles.videoText}>{t('lessonVideo')}</Text>
            <Text style={styles.videoSubtext}>{t('lessonTapToPlay')}</Text>
          </View>
        )}

        {hasCourseMaterials && (
          <View style={styles.contentCard}>
            {renderContent()}
          </View>
        )}

        {lesson.codeBlocks && lesson.codeBlocks.length > 0 && (
          <View style={styles.codeSection}>
            <Text style={styles.codeSectionTitle}>{t('lessonCodeExample')}</Text>
            {lesson.codeBlocks.map((block: any) => (
              <View key={block.id} style={styles.codeBlock}>
                <View style={styles.codeHeader}>
                  <Text style={styles.codeLanguage}>{block.language}</Text>
                </View>
                <ScrollView horizontal showsHorizontalScrollIndicator={false} nestedScrollEnabled={true} scrollEnabled={true}>
                  {renderHighlightedCode(block.code, block.language)}
                </ScrollView>
              </View>
            ))}
          </View>
        )}

        {hasQuiz && (
          <>
            {!quizPassedState ? (
              <TouchableOpacity 
                style={styles.quizButton}
                onPress={handleStartQuiz}
                activeOpacity={0.8}
              >
                <Text style={styles.quizButtonText}>{t('lessonTakeQuiz')}</Text>
              </TouchableOpacity>
            ) : (
              <View style={[styles.completedButton, styles.successButton]}>
                <Ionicons name="checkmark-circle" size={24} color={theme.colors.primary} />
                <Text style={styles.completedButtonText}>{t('lessonCompleted')}</Text>
              </View>
            )}
            
            {!contentViewed && <Text style={styles.scrollHint}>{t('lessonScrollHintLegacy')}</Text>}
          </>
        )}
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: theme.colors.background,
  },
  centerContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: theme.colors.background,
  },
  scrollView: {
    flex: 1,
  },
  scrollContent: {
    padding: theme.spacing.lg,
  },
  emptyIcon: {
    fontSize: 64,
    marginBottom: theme.spacing.md,
  },
  emptyText: {
    fontSize: theme.typography.h3.fontSize,
    color: theme.colors.textSecondary,
  },
  durationBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    alignSelf: 'flex-start',
    backgroundColor: theme.colors.surface,
    paddingHorizontal: theme.spacing.md,
    paddingVertical: theme.spacing.sm,
    borderRadius: theme.borderRadius.round,
    marginBottom: theme.spacing.lg,
    gap: theme.spacing.xs,
  },
  durationText: {
    fontSize: theme.typography.caption.fontSize,
    color: theme.colors.textSecondary,
  },
  videoPlaceholder: {
    backgroundColor: theme.colors.surface,
    borderRadius: theme.borderRadius.lg,
    padding: theme.spacing.xl * 2,
    alignItems: 'center',
    marginBottom: theme.spacing.lg,
    ...theme.shadows.md,
  },
  videoText: {
    fontSize: theme.typography.body.fontSize,
    fontWeight: '600',
    color: theme.colors.textPrimary,
    marginTop: theme.spacing.md,
  },
  videoSubtext: {
    fontSize: theme.typography.caption.fontSize,
    color: theme.colors.textSecondary,
    marginTop: theme.spacing.xs,
  },
  contentCard: {
    backgroundColor: theme.colors.surface,
    borderRadius: theme.borderRadius.lg,
    padding: theme.spacing.lg,
    marginBottom: theme.spacing.lg,
    ...theme.shadows.sm,
  },
  heading1: {
    fontSize: 24,
    fontWeight: '700',
    color: theme.colors.textPrimary,
    marginBottom: theme.spacing.md,
    marginTop: theme.spacing.lg,
  },
  heading2: {
    fontSize: 20,
    fontWeight: '600',
    color: theme.colors.textPrimary,
    marginBottom: theme.spacing.md,
    marginTop: theme.spacing.md,
  },
  paragraph: {
    fontSize: theme.typography.body.fontSize,
    color: theme.colors.textPrimary,
    lineHeight: 24,
    marginBottom: theme.spacing.md,
  },
  list: {
    marginBottom: theme.spacing.md,
  },
  listItem: {
    flexDirection: 'row',
    marginBottom: theme.spacing.sm,
  },
  bullet: {
    fontSize: theme.typography.body.fontSize,
    color: theme.colors.primary,
    marginRight: theme.spacing.sm,
    width: 20,
  },
  listText: {
    flex: 1,
    fontSize: theme.typography.body.fontSize,
    color: theme.colors.textPrimary,
    lineHeight: 24,
  },
  codeSection: {
    marginBottom: theme.spacing.lg,
  },
  codeSectionTitle: {
    fontSize: theme.typography.h3.fontSize,
    fontWeight: '600',
    color: theme.colors.textPrimary,
    marginBottom: theme.spacing.md,
  },
  codeBlock: {
    backgroundColor: '#1a1a1a',
    borderRadius: theme.borderRadius.md,
    overflow: 'hidden',
    marginBottom: theme.spacing.md,
  },
  codeHeader: {
    backgroundColor: '#2a2a2a',
    padding: theme.spacing.sm,
    borderBottomWidth: 1,
    borderBottomColor: '#3a3a3a',
  },
  codeLanguage: {
    fontSize: theme.typography.caption.fontSize,
    color: '#888',
    textTransform: 'uppercase',
  },
  codeText: {
    fontFamily: 'monospace',
    fontSize: 14,
    color: '#e0e0e0',
    padding: theme.spacing.md,
    lineHeight: 20,
  },
  codePlain: {
    color: '#e0e0e0',
  },
  codeKeyword: {
    color: theme.colors.primary,
    fontWeight: '600',
  },
  codeString: {
    color: theme.colors.textSecondary,
  },
  codeNumber: {
    color: theme.colors.warning,
  },
  codeComment: {
    color: theme.colors.textTertiary,
    fontStyle: 'italic',
  },
  codeBoolean: {
    color: theme.colors.primaryLight,
  },
  codeOperator: {
    color: theme.colors.textPrimary,
  },
  quizButton: {
    backgroundColor: theme.colors.primary,
    borderRadius: theme.borderRadius.md,
    padding: theme.spacing.lg,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: theme.spacing.md,
    gap: theme.spacing.sm,
    ...theme.shadows.md,
  },
  disabledButton: {
    backgroundColor: theme.colors.border,
    opacity: 0.5,
  },
  quizButtonText: {
    fontSize: theme.typography.body.fontSize,
    fontWeight: '600',
    color: theme.colors.background,
  },
  scrollHint: {
    fontSize: theme.typography.caption.fontSize,
    color: theme.colors.textSecondary,
    textAlign: 'center',
    marginBottom: theme.spacing.lg,
    fontStyle: 'italic',
  },
  completeButton: {
    backgroundColor: theme.colors.primary,
    borderRadius: theme.borderRadius.md,
    padding: theme.spacing.lg,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: theme.spacing.xl,
    gap: theme.spacing.sm,
    ...theme.shadows.md,
  },
  completedButton: {
    backgroundColor: 'transparent',
    borderWidth: 2,
    borderColor: theme.colors.primary,
  },
  successButton: {
    backgroundColor: `${theme.colors.primary}15`,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: theme.spacing.xl,
    padding: theme.spacing.lg,
  },
  completeButtonText: {
    fontSize: theme.typography.body.fontSize,
    fontWeight: '600',
    color: theme.colors.background,
  },
  completedButtonText: {
    color: theme.colors.primary,
  },
  completionBadge: {
    paddingRight: theme.spacing.lg,
  },
  imageContainer: {
    marginVertical: theme.spacing.lg,
    alignItems: 'center',
  },
  lessonImage: {
    width: '100%',
    height: 300,
    borderRadius: theme.borderRadius.lg,
    backgroundColor: theme.colors.surface,
  },
  imageCaption: {
    fontSize: theme.typography.caption.fontSize,
    color: theme.colors.textSecondary,
    marginTop: theme.spacing.sm,
    fontStyle: 'italic',
    textAlign: 'center',
  },
  inlinePdfSection: {
    height: 520,
    borderRadius: theme.borderRadius.lg,
    overflow: 'hidden',
    backgroundColor: theme.colors.surface,
    marginBottom: theme.spacing.lg,
    ...theme.shadows.sm,
  },
  inlinePdfViewer: {
    flex: 1,
    backgroundColor: theme.colors.surface,
  },
  inlinePdfLoader: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: theme.spacing.sm,
    backgroundColor: theme.colors.surface,
  },
  inlinePdfLoaderText: {
    fontSize: theme.typography.caption.fontSize,
    color: theme.colors.textSecondary,
  },
  pdfModalContainer: {
    flex: 1,
    backgroundColor: theme.colors.background,
    position: 'relative',
  },
  pdfWebviewCard: {
    flex: 1,
    backgroundColor: theme.colors.background,
  },
  pdfCloseFooter: {
    position: 'absolute',
    left: theme.spacing.lg,
    right: theme.spacing.lg,
    bottom: theme.spacing.lg,
    zIndex: 10,
    elevation: 10,
  },
  pdfCloseFooterButton: {
    height: 48,
    borderRadius: theme.borderRadius.md,
    alignItems: 'center',
    justifyContent: 'center',
    flexDirection: 'row',
    gap: theme.spacing.sm,
    backgroundColor: theme.colors.primary,
    ...theme.shadows.sm,
  },
  pdfCloseFooterText: {
    fontSize: theme.typography.body.fontSize,
    fontWeight: '600',
    color: theme.colors.background,
  },
  pdfLoader: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    gap: theme.spacing.md,
    backgroundColor: theme.colors.surface,
  },
  pdfLoaderText: {
    fontSize: theme.typography.body.fontSize,
    color: theme.colors.textSecondary,
  },
});
