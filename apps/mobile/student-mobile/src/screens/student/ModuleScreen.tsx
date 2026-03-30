import React from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  SafeAreaView,
  ActivityIndicator,
} from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import { theme } from 'src/styles/theme';
import { LessonItem } from 'src/components/LessonItem';
import { getCourse } from 'src/services/api';
import { useAuth } from 'src/store/AuthContext';
import { useLanguage } from 'src/store/LanguageContext';
import {
  ModuleScreenNavigationProp,
  ModuleScreenRouteProp,
  ROUTES,
} from 'src/types/navigation';

type Props = {
  navigation: ModuleScreenNavigationProp;
  route: ModuleScreenRouteProp;
};

export default function ModuleScreen({ navigation, route }: Props) {
  const { courseId, moduleId } = route.params;
  const { userId } = useAuth();
  const { t } = useLanguage();
  const [loading, setLoading] = React.useState(true);
  const [course, setCourse] = React.useState<any>(null);
  const [error, setError] = React.useState<string | null>(null);

  const loadCourse = React.useCallback(async () => {
    try {
      setLoading(true);
      const data = await getCourse(courseId, userId || undefined);
      setCourse(data);
      setError(null);
    } catch (err) {
      console.error('Error loading course:', err);
      setError(t('moduleFailedLoad'));
    } finally {
      setLoading(false);
    }
  }, [courseId, t, userId]);

  useFocusEffect(
    React.useCallback(() => {
      loadCourse();
    }, [loadCourse])
  );

  React.useLayoutEffect(() => {
    if (course) {
      navigation.setOptions({
        title: course.title,
      });
    }
  }, [navigation, course]);

  if (loading) {
    return (
      <View style={styles.centerContainer}>
        <ActivityIndicator size="large" color={theme.colors.primary} />
      </View>
    );
  }

  if (error || !course) {
    return (
      <View style={styles.centerContainer}>
        <Text style={styles.emptyIcon}>📖</Text>
        <Text style={styles.emptyText}>{error || t('moduleNotFound')}</Text>
      </View>
    );
  }

  const lessons = course.lessons || [];
  const completedLessons = lessons
    .filter((lesson: any) => lesson.completed)
    .map((lesson: any) => lesson.id);
  const progress = completedLessons.length / (lessons.length || 1);

  return (
    <SafeAreaView style={styles.container}>
      <ScrollView
        style={styles.scrollView}
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        <View style={styles.headerCard}>
          <Text style={styles.moduleTitle}>{course.title}</Text>
          {course.description && (
            <Text style={styles.moduleDescription}>{course.description}</Text>
          )}

          <View style={styles.progressContainer}>
            <View style={styles.progressBarBackground}>
              <View
                style={[
                  styles.progressBarFill,
                  { width: `${progress * 100}%` },
                ]}
              />
            </View>
            <Text style={styles.progressText}>
              {t('moduleProgressTemplate')
                .replace('{completed}', String(completedLessons.length))
                .replace('{total}', String(lessons.length || 0))}
            </Text>
          </View>
        </View>

        {lessons.length > 0 && (
          <View style={styles.lessonsSection}>
            <Text style={styles.sectionTitle}>{t('moduleLessonsTitle')}</Text>
            {lessons.map((lesson: any, index: number) => (
              <LessonItem
                key={lesson.id}
                title={`${index + 1}. ${lesson.title}`}
                duration={lesson.duration}
                completed={lesson.completed}
                onPress={() =>
                  navigation.navigate(ROUTES.LESSON, {
                    courseId,
                    moduleId,
                    lessonId: lesson.id,
                  })
                }
              />
            ))}
          </View>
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
  headerCard: {
    backgroundColor: theme.colors.surface,
    borderRadius: theme.borderRadius.lg,
    padding: theme.spacing.lg,
    marginBottom: theme.spacing.xl,
    ...theme.shadows.md,
  },
  moduleTitle: {
    fontSize: theme.typography.h2.fontSize,
    fontWeight: '700',
    color: theme.colors.textPrimary,
    marginBottom: theme.spacing.md,
  },
  moduleDescription: {
    fontSize: theme.typography.body.fontSize,
    color: theme.colors.textSecondary,
    lineHeight: 24,
    marginBottom: theme.spacing.lg,
  },
  progressContainer: {
    marginTop: theme.spacing.md,
  },
  progressBarBackground: {
    height: 8,
    backgroundColor: theme.colors.border,
    borderRadius: theme.borderRadius.round,
    overflow: 'hidden',
    marginBottom: theme.spacing.sm,
  },
  progressBarFill: {
    height: '100%',
    backgroundColor: theme.colors.primary,
    borderRadius: theme.borderRadius.round,
  },
  progressText: {
    fontSize: theme.typography.caption.fontSize,
    color: theme.colors.textSecondary,
  },
  lessonsSection: {
    marginBottom: theme.spacing.xl,
  },
  sectionTitle: {
    fontSize: theme.typography.h3.fontSize,
    fontWeight: '600',
    color: theme.colors.textPrimary,
    marginBottom: theme.spacing.md,
  },
});
