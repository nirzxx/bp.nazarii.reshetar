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
  Image,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { theme } from 'src/styles/theme';
import { getLesson } from 'src/services/api';
import {
  LessonScreenNavigationProp,
  LessonScreenRouteProp,
} from 'src/types/navigation';

type Props = {
  navigation: LessonScreenNavigationProp;
  route: LessonScreenRouteProp;
};

export default function LessonScreen({ navigation, route }: Props) {
  const { courseId, moduleId, lessonId } = route.params;
  const quizPassed = (route.params as any).quizPassed;
  const [loading, setLoading] = React.useState(true);
  const [contentViewed, setContentViewed] = React.useState(false);
  const [scrollProgress, setScrollProgress] = React.useState(0);
  const [lesson, setLesson] = React.useState<any>(null);
  const [error, setError] = React.useState<string | null>(null);

  React.useEffect(() => {
    const loadLesson = async () => {
      try {
        setLoading(true);
        const data = await getLesson(lessonId);
        console.log('📖 Lesson loaded:', data);
        console.log('🎯 Lesson quizId:', data?.quizId);
        setLesson(data);
      } catch (err) {
        console.error('Error loading lesson:', err);
        setError('Failed to load lesson');
      } finally {
        setLoading(false);
      }
    };
    loadLesson();
  }, [lessonId]);

  React.useLayoutEffect(() => {
    if (lesson) {
      navigation.setOptions({
        title: lesson.title,
        headerRight: () =>
          quizPassed && (
            <View style={styles.completionBadge}>
              <Ionicons name="checkmark-circle" size={24} color={theme.colors.primary} />
            </View>
          ),
      });
    }
  }, [navigation, lesson, quizPassed]);

  const handleScroll = (event: NativeSyntheticEvent<NativeScrollEvent>) => {
    const { layoutMeasurement, contentOffset, contentSize } = event.nativeEvent;
    const progress = (contentOffset.y + layoutMeasurement.height) / contentSize.height;
    setScrollProgress(progress);

    // Consider content viewed if scrolled 80% or more
    if (progress >= 0.8) {
      setContentViewed(true);
    }
  };

  // If the content is short (<500 chars), allow the quiz immediately
  React.useEffect(() => {
    if (lesson && lesson.content) {
      const contentLength = lesson.content.length;
      if (contentLength < 500) {
        setContentViewed(true);
      }
    }
  }, [lesson]);

  const handleStartQuiz = () => {
    if (lesson && lesson.quizId) {
      navigation.navigate('Quiz', {
        quizId: lesson.quizId,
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
        <Text style={styles.emptyText}>{error || 'Lesson not found'}</Text>
      </View>
    );
  }

  const renderContent = () => {
    if (!lesson.content) {
      return <Text style={styles.paragraph}>No content available</Text>;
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
            } else if (tile.type === 'heading' && tile.content) {
              return (
                <Text key={tile.id || index} style={styles.heading1}>
                  {tile.content}
                </Text>
              );
            } else if (tile.type === 'image' && (tile.imageUrl || tile.url)) {
              const imageUrl = tile.imageUrl || tile.url;
              console.log('🖼️ Rendering image tile:', imageUrl);
              return (
                <View key={tile.id || index} style={styles.imageContainer}>
                  <Image
                    source={{ uri: imageUrl }}
                    style={styles.lessonImage}
                    resizeMode="contain"
                    onError={(error) => {
                      console.log('❌ Image load error:', error.nativeEvent.error);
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
                  <Text style={styles.videoText}>Video lesson</Text>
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
    
    return sections.map((section, index) => {
      // Check for image markdown syntax: ![alt](url)
      const imageMatch = section.match(/!\[(.*?)\]\((.*?)\)/);
      if (imageMatch) {
        const alt = imageMatch[1];
        const url = imageMatch[2];
        console.log('🖼️ Found image:', url);
        return (
          <View key={index} style={styles.imageContainer}>
            <Image
              source={{ uri: url }}
              style={styles.lessonImage}
              resizeMode="contain"
              onError={(error) => console.log('❌ Image load error:', error.nativeEvent.error)}
              onLoad={() => console.log('✅ Image loaded:', url)}
            />
            {alt && <Text style={styles.imageCaption}>{alt}</Text>}
          </View>
        );
      }
      
      if (section.startsWith('# ')) {
        return (
          <Text key={index} style={styles.heading1}>
            {section.replace('# ', '')}
          </Text>
        );
      } else if (section.startsWith('## ')) {
        return (
          <Text key={index} style={styles.heading2}>
            {section.replace('## ', '')}
          </Text>
        );
      } else if (section.startsWith('- ')) {
        const items = section.split('\n');
        return (
          <View key={index} style={styles.list}>
            {items.map((item, i) => (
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
            {section}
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
        scrollEventThrottle={16}
      >
        {lesson.duration && (
          <View style={styles.durationBadge}>
            <Ionicons name="time-outline" size={16} color={theme.colors.textSecondary} />
            <Text style={styles.durationText}>{lesson.duration}</Text>
          </View>
        )}

        {lesson.videoUrl && (
          <View style={styles.videoPlaceholder}>
            <Ionicons name="play-circle" size={64} color={theme.colors.primary} />
            <Text style={styles.videoText}>Lesson video</Text>
            <Text style={styles.videoSubtext}>Tap to play</Text>
          </View>
        )}

        <View style={styles.contentCard}>
          {renderContent()}
        </View>

        {lesson.codeBlocks && lesson.codeBlocks.length > 0 && (
          <View style={styles.codeSection}>
            <Text style={styles.codeSectionTitle}>Code example</Text>
            {lesson.codeBlocks.map((block) => (
              <View key={block.id} style={styles.codeBlock}>
                <View style={styles.codeHeader}>
                  <Text style={styles.codeLanguage}>{block.language}</Text>
                </View>
                <ScrollView horizontal showsHorizontalScrollIndicator={false} nestedScrollEnabled={true} scrollEnabled={true}>
                  <Text style={styles.codeText}>{block.code}</Text>
                </ScrollView>
              </View>
            ))}
          </View>
        )}

        {lesson.quizId && (
          <>
            {!quizPassed ? (
              <TouchableOpacity 
                style={[styles.quizButton, !contentViewed && styles.disabledButton]}
                onPress={handleStartQuiz}
                activeOpacity={contentViewed ? 0.8 : 0.5}
                disabled={!contentViewed}
              >
                <Text style={styles.quizButtonText}>Take quiz</Text>
              </TouchableOpacity>
            ) : (
              <View style={[styles.completedButton, styles.successButton]}>
                <Ionicons name="checkmark-circle" size={24} color={theme.colors.primary} />
                <Text style={styles.completedButtonText}>✓ Lesson completed</Text>
              </View>
            )}
            
            {!contentViewed && (
              <Text style={styles.scrollHint}>Scroll to the bottom to unlock the quiz</Text>
            )}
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
    color: theme.colors.textSecondary,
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
    color: theme.colors.textSecondary,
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
});
