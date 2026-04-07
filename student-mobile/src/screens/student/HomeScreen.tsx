import React, { useCallback, useMemo } from 'react';
import {
  View,
  Text,
  StyleSheet,
  FlatList,
  SafeAreaView,
  ScrollView,
  Dimensions,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useFocusEffect } from '@react-navigation/native';
import { theme } from 'src/styles/theme';
import { ScreenContainer } from 'src/components/ScreenContainer';
import { ContinueLearningCard } from 'src/components/ContinueLearningCard';
import { CourseColumn, CourseColumnItem } from 'src/components/CourseColumn';
import { getEnrolledCourses } from 'src/services/api';
import { useAuth } from 'src/store/AuthContext';
import { useLanguage } from 'src/store/LanguageContext';
import { ROUTES } from 'src/types/navigation';

type Course = {
  id: string;
  title: string;
  description?: string;
  progress: number;
  teacher: string;
  lessonsCount?: number;
};

type TeacherColumn = {
  id: string;
  teacherName: string;
  courses: CourseColumnItem[];
};

const { width } = Dimensions.get('window');
const columnSnapInterval = width * 0.85 + theme.spacing.lg;

const toTitleCase = (value: string) =>
  value
    .split(' ')
    .filter(Boolean)
    .map((part) => part.charAt(0).toUpperCase() + part.slice(1).toLowerCase())
    .join(' ');

const buildNameFromEmail = (email: string | null | undefined) => {
  const normalizedEmail = String(email || '').trim().toLowerCase();
  if (!normalizedEmail.includes('@')) return null;

  const localPart = normalizedEmail.split('@')[0];
  const tokens = localPart
    .split(/[._-]+/)
    .map((part) => part.trim())
    .filter((part) => /^[a-zA-Z]+$/.test(part));

  if (tokens.length < 2) return null;
  return toTitleCase(tokens.join(' '));
};

const resolveDisplayName = (fullName: string | null | undefined, email: string | null | undefined) => {
  const normalizedName = String(fullName || '').trim().replace(/\s+/g, ' ');
  if (!normalizedName) {
    return buildNameFromEmail(email) || email || 'Student';
  }

  const nameTokens = normalizedName.split(' ').filter(Boolean);
  if (nameTokens.length >= 2) {
    return normalizedName;
  }

  const derivedFromEmail = buildNameFromEmail(email);
  if (derivedFromEmail) {
    const derivedTokens = derivedFromEmail.toLowerCase().split(' ');
    if (derivedTokens.includes(normalizedName.toLowerCase())) {
      return derivedFromEmail;
    }
  }

  return normalizedName;
};

const resolveTeacherName = (course: any, fallback: string) => {
  const candidates = [
    course?.teacher,
    course?.teacherName,
    course?.teacher_name,
    course?.author,
    course?.full_name,
    course?.teacherFullName,
    course?.teacher_full_name,
    course?.email,
    course?.teacherEmail,
    course?.teacher_email,
  ];

  for (const candidate of candidates) {
    const value = String(candidate ?? '').trim();
    if (value) {
      return value;
    }
  }

  return fallback;
};

export default function HomeScreen({ navigation }: any) {
  const { fullName, email, userId } = useAuth();
  const { t } = useLanguage();
  const displayName = useMemo(() => resolveDisplayName(fullName, email), [fullName, email]);
  const [courses, setCourses] = React.useState<Course[]>([]);
  const [stats, setStats] = React.useState({
    totalEnrolled: 0,
    inProgress: 0,
    completed: 0,
  });

  useFocusEffect(
    useCallback(() => {
      loadCourses();
    }, [userId])
  );

  const loadCourses = async () => {
    try {
      if (!userId) {
        setCourses([]);
        setStats({ totalEnrolled: 0, inProgress: 0, completed: 0 });
        return;
      }
      const data = await getEnrolledCourses(userId);

      const formattedCourses: Course[] = data.map((c: any) => ({
        id: String(c.id),
        title: c.title,
        description: c.description,
        progress: Number(c.progress ?? 0),
        teacher: resolveTeacherName(c, t('teacherDefault')),
        lessonsCount: Number(c.lessons_count ?? c.lessons?.length ?? 0),
      }));

      setCourses(formattedCourses);
      
      // Calculate stats
      setStats({
        totalEnrolled: formattedCourses.length,
        inProgress: formattedCourses.filter(c => c.progress > 0 && c.progress < 1).length,
        completed: formattedCourses.filter(c => c.progress >= 1).length,
      });
    } catch (error) {
      console.error('Error loading courses:', error);
    }
  };

  const getStatus = (progress: number): CourseColumnItem['status'] => {
    if (progress >= 1) return 'completed';
    if (progress > 0) return 'in-progress';
    return 'not-started';
  };

  const buildTeacherColumns = useCallback((courseList: Course[]): TeacherColumn[] => {
    const groups = new Map<string, Course[]>();
    courseList.forEach(course => {
      const key = course.teacher || 'Teacher';
      if (!groups.has(key)) groups.set(key, []);
      groups.get(key)!.push(course);
    });

    const columns: TeacherColumn[] = [];
    groups.forEach((teacherCourses, teacherName) => {
      for (let i = 0; i < teacherCourses.length; i += 4) {
        const slice = teacherCourses.slice(i, i + 4);
        columns.push({
          id: `${teacherName}-${i}`,
          teacherName,
          courses: slice.map((c) => ({
            id: c.id,
            title: c.title,
            progress: c.progress,
            lessonsCount: c.lessonsCount,
            author: teacherName,
            status: getStatus(c.progress),
          })),
        });
      }
    });

    return columns;
  }, []);

  const continueCourses = useMemo(
    () => courses.filter(c => c.progress > 0 && c.progress < 1),
    [courses]
  );

  const inProgressCourses = useMemo(
    () => courses.filter(c => c.progress > 0 && c.progress < 1),
    [courses]
  );

  const notStartedCourses = useMemo(
    () => courses.filter(c => c.progress === 0),
    [courses]
  );

  const completedCourses = useMemo(
    () => courses.filter(c => c.progress >= 1),
    [courses]
  );

  const sections = [
    { id: 'continue', title: t('sectionContinue'), data: continueCourses },
    { id: 'in-progress', title: t('sectionInProgress'), data: inProgressCourses },
    { id: 'not-started', title: t('sectionNotStarted'), data: notStartedCourses },
    { id: 'completed', title: t('sectionCompleted'), data: completedCourses },
  ];

  const handleContinue = () => {
    if (continueCourses.length === 0) return;
    navigation.navigate(ROUTES.COURSE_DETAILS, { courseId: continueCourses[0].id });
  };

  const handleCoursePress = (courseId: string) => {
    navigation.navigate(ROUTES.COURSE_DETAILS, { courseId });
  };

  return (
    <SafeAreaView style={styles.safeArea}>
      <ScreenContainer>
        <ScrollView
          style={styles.scrollView}
          showsVerticalScrollIndicator={false}
          bounces={true}
        >
          {/* Header */}
          <View style={styles.header}>
            <Text style={styles.greeting}>{t('homeGreeting')}, {displayName}!</Text>
            <Text style={styles.subtitle}>{t('homeSubtitle')}</Text>
          </View>

          {/* Stats Cards */}
          <View style={styles.statsContainer}>
            <StatCard
              iconName="library-outline"
              label={t('statEnrolled')}
              value={stats.totalEnrolled}
              color="#4F46E5"
            />
            <StatCard
              iconName="flame-outline"
              label={t('statInProgress')}
              value={stats.inProgress}
              color="#F59E0B"
            />
            <StatCard
              iconName="checkmark-circle-outline"
              label={t('statCompleted')}
              value={stats.completed}
              color="#22C55E"
            />
          </View>

          {/* Continue Learning Card */}
          {continueCourses.length > 0 && (
            <ContinueLearningCard
              courseTitle={continueCourses[0].title}
              progress={continueCourses[0].progress}
              onPress={handleContinue}
            />
          )}

          {sections.map(section => {
            const teacherColumns = buildTeacherColumns(section.data);
            if (teacherColumns.length === 0) return null;
            return (
              <View key={section.id} style={styles.sectionContainer}>
                <View style={styles.sectionHeader}>
                  <Text style={styles.sectionTitle}>{section.title}</Text>
                  <Text style={styles.coursesCount}>{section.data.length}</Text>
                </View>

                <FlatList
                  data={teacherColumns}
                  keyExtractor={(item) => item.id}
                  renderItem={({ item }) => (
                    <CourseColumn
                      teacherName={item.teacherName}
                      courses={item.courses}
                      onCoursePress={handleCoursePress}
                    />
                  )}
                  horizontal={true}
                  showsHorizontalScrollIndicator={false}
                  contentContainerStyle={styles.coursesList}
                  snapToInterval={columnSnapInterval}
                  decelerationRate="fast"
                  nestedScrollEnabled={true}
                  scrollEnabled={true}
                />
              </View>
            );
          })}

          {/* Bottom Spacing */}
          <View style={styles.bottomSpacer} />
        </ScrollView>
      </ScreenContainer>
    </SafeAreaView>
  );
}

const StatCard = ({
  iconName,
  label,
  value,
  color,
}: {
  iconName: React.ComponentProps<typeof Ionicons>['name'];
  label: string;
  value: number;
  color: string;
}) => {
  return (
    <View style={[styles.statCard, { borderLeftColor: color }]}>
      <Ionicons name={iconName} size={24} color={color} style={styles.statIcon} />
      <Text style={styles.statValue}>{value}</Text>
      <Text style={styles.statLabel}>{label}</Text>
    </View>
  );
};

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: theme.colors.background,
  },
  scrollView: {
    flex: 1,
  },
  header: {
    paddingHorizontal: theme.spacing.lg,
    paddingTop: theme.spacing.lg,
    marginBottom: theme.spacing.lg,
  },
  greeting: {
    fontSize: theme.typography.h2.fontSize,
    fontWeight: '700' as '700',
    color: theme.colors.textPrimary,
    marginBottom: theme.spacing.sm,
  },
  subtitle: {
    fontSize: theme.typography.body.fontSize,
    color: theme.colors.textSecondary,
  },
  statsContainer: {
    flexDirection: 'row',
    gap: theme.spacing.md,
    paddingHorizontal: theme.spacing.lg,
    marginBottom: theme.spacing.xl,
  },
  statCard: {
    flex: 1,
    backgroundColor: theme.colors.surface,
    borderRadius: theme.borderRadius.md,
    padding: theme.spacing.md,
    borderLeftWidth: 4,
    ...theme.shadows.sm,
  },
  statIcon: {
    fontSize: 24,
    marginBottom: theme.spacing.sm,
  },
  statValue: {
    fontSize: 24,
    fontWeight: '700' as '700',
    color: theme.colors.textPrimary,
    marginBottom: theme.spacing.xs,
  },
  statLabel: {
    fontSize: theme.typography.caption.fontSize,
    color: theme.colors.textSecondary,
  },
  sectionContainer: {
    marginVertical: theme.spacing.xl,
  },
  sectionHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: theme.spacing.lg,
    marginBottom: theme.spacing.lg,
  },
  sectionTitle: {
    fontSize: theme.typography.h3.fontSize,
    fontWeight: '700' as '700',
    color: theme.colors.textPrimary,
  },
  coursesCount: {
    fontSize: theme.typography.body.fontSize,
    color: theme.colors.textSecondary,
    backgroundColor: theme.colors.surface,
    borderRadius: theme.borderRadius.round,
    paddingHorizontal: theme.spacing.md,
    paddingVertical: theme.spacing.sm,
    overflow: 'hidden',
  },
  coursesList: {
    paddingLeft: theme.spacing.lg,
    paddingRight: theme.spacing.lg,
  },
  emptyState: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 60,
    paddingHorizontal: theme.spacing.lg,
  },
  emptyIcon: {
    fontSize: 56,
    marginBottom: theme.spacing.lg,
  },
  emptyText: {
    fontSize: theme.typography.h4.fontSize,
    fontWeight: '600' as '600',
    color: theme.colors.textPrimary,
    textAlign: 'center',
  },
  bottomSpacer: {
    height: theme.spacing.xxl,
  },
});
