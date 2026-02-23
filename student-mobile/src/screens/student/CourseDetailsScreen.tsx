import React from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  SafeAreaView,
  TouchableOpacity,
  ActivityIndicator,
} from 'react-native';
import { theme } from 'src/styles/theme';
import { CourseHeader } from 'src/components/CourseHeader';
import { LessonItem } from 'src/components/LessonItem';
import { getCourse } from 'src/services/api';
import {
  CourseDetailsScreenNavigationProp,
  CourseDetailsScreenRouteProp,
} from 'src/types/navigation';

type Props = {
  navigation: CourseDetailsScreenNavigationProp;
  route: CourseDetailsScreenRouteProp;
};

export default function CourseDetailsScreen({ navigation, route }: Props) {
  const { courseId } = route.params;
  const [loading, setLoading] = React.useState(true);
  const [course, setCourse] = React.useState<any>(null);
  const [error, setError] = React.useState<string | null>(null);

  React.useEffect(() => {
    const loadCourse = async () => {
      try {
        setLoading(true);
        const data = await getCourse(courseId);
        console.log('📚 Course loaded:', data);
        console.log('📝 Lessons count:', data?.lessons?.length || 0);
        console.log('📋 Lessons:', data?.lessons);
        setCourse(data);
      } catch (err) {
        console.error('Error loading course:', err);
        setError('Failed to load course');
      } finally {
        setLoading(false);
      }
    };
    loadCourse();
  }, [courseId]);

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
        <Text style={styles.emptyIcon}>📚</Text>
        <Text style={styles.emptyText}>{error || 'Course not found'}</Text>
      </View>
    );
  }

  // API returns lessons directly, not grouped in modules
  const lessons = course.lessons || [];
  const totalLessons = lessons.length;

  return (
    <SafeAreaView style={styles.container}>
      <ScrollView
        style={styles.scrollView}
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        <CourseHeader
          title={course.title}
          teacher={course.teacher}
          progress={course.progress}
        />

        <View style={styles.descriptionCard}>
          <Text style={styles.descriptionTitle}>About the course</Text>
          <Text style={styles.description}>{course.description}</Text>
        </View>

        <View style={styles.statsCard}>
          <View style={styles.statItem}>
            <Text style={styles.statValue}>{totalLessons}</Text>
            <Text style={styles.statLabel}>Lessons in course</Text>
          </View>
        </View>

        <TouchableOpacity style={styles.startButton} activeOpacity={0.8}>
          <Text style={styles.startButtonText}>
            {course.progress && course.progress > 0
              ? 'Continue learning'
              : 'Start course'}
          </Text>
        </TouchableOpacity>

        <View style={styles.modulesSection}>
          <Text style={styles.sectionTitle}>Course lessons</Text>
          <Text style={{ color: '#fff', marginBottom: 10 }}>DEBUG: Lessons count: {lessons.length}</Text>
          {lessons.length === 0 ? (
            <Text style={styles.emptyLessonsText}>No lessons yet</Text>
          ) : (
            lessons.map((lesson: any, index: number) => {
              console.log('🎯 Rendering lesson:', index, lesson);
              return (
                <LessonItem
                  key={lesson.id}
                  title={`${index + 1}. ${lesson.title}`}
                  duration={lesson.duration}
                  completed={lesson.completed || false}
                  onPress={() =>
                    navigation.navigate('Lesson', {
                      courseId: course.id,
                      moduleId: 'main',
                      lessonId: lesson.id,
                    })
                  }
                />
              );
            })
          )}
        </View>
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
  descriptionCard: {
    backgroundColor: theme.colors.surface,
    borderRadius: theme.borderRadius.lg,
    padding: theme.spacing.lg,
    marginBottom: theme.spacing.lg,
    ...theme.shadows.sm,
  },
  descriptionTitle: {
    fontSize: theme.typography.h3.fontSize,
    fontWeight: '600',
    color: theme.colors.textPrimary,
    marginBottom: theme.spacing.md,
  },
  description: {
    fontSize: theme.typography.body.fontSize,
    color: theme.colors.textSecondary,
    lineHeight: 24,
  },
  statsCard: {
    backgroundColor: theme.colors.surface,
    borderRadius: theme.borderRadius.lg,
    padding: theme.spacing.lg,
    marginBottom: theme.spacing.lg,
    flexDirection: 'row',
    justifyContent: 'space-around',
    alignItems: 'center',
    ...theme.shadows.sm,
  },
  statItem: {
    alignItems: 'center',
    flex: 1,
  },
  statValue: {
    fontSize: 28,
    fontWeight: '700',
    color: theme.colors.primary,
    marginBottom: theme.spacing.xs,
  },
  statLabel: {
    fontSize: theme.typography.caption.fontSize,
    color: theme.colors.textSecondary,
  },
  statDivider: {
    width: 1,
    height: 40,
    backgroundColor: theme.colors.border,
  },
  startButton: {
    backgroundColor: theme.colors.primary,
    borderRadius: theme.borderRadius.md,
    padding: theme.spacing.lg,
    alignItems: 'center',
    marginBottom: theme.spacing.xl,
    ...theme.shadows.md,
  },
  startButtonText: {
    fontSize: theme.typography.body.fontSize,
    fontWeight: '600',
    color: theme.colors.background,
  },
  modulesSection: {
    marginBottom: theme.spacing.xl,
  },
  sectionTitle: {
    fontSize: theme.typography.h3.fontSize,
    fontWeight: '600',
    color: theme.colors.textPrimary,
    marginBottom: theme.spacing.lg,
  },
  emptyLessonsText: {
    fontSize: theme.typography.body.fontSize,
    color: theme.colors.textSecondary,
    textAlign: 'center',
    marginTop: theme.spacing.lg,
  },
});
