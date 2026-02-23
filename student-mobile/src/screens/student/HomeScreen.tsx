import React, { useCallback, useMemo } from 'react';
import {
  View,
  Text,
  StyleSheet,
  FlatList,
  SafeAreaView,
  ScrollView,
  Dimensions,
  TouchableOpacity,
} from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import { theme } from 'src/styles/theme';
import { ScreenContainer } from 'src/components/ScreenContainer';
import { ContinueLearningCard } from 'src/components/ContinueLearningCard';
import { CourseColumn, CourseColumnItem } from 'src/components/CourseColumn';
import { getEnrolledCourses } from 'src/services/api';
import { useAuth } from 'src/store/AuthContext';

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

export default function HomeScreen({ navigation }: any) {
  const { fullName, username } = useAuth();
  const [courses, setCourses] = React.useState<Course[]>([]);
  const [stats, setStats] = React.useState({
    totalEnrolled: 0,
    inProgress: 0,
    completed: 0,
  });

  useFocusEffect(
    useCallback(() => {
      loadCourses();
    }, [username])
  );

  const loadCourses = async () => {
    try {
      if (!username) {
        setCourses([]);
        setStats({ totalEnrolled: 0, inProgress: 0, completed: 0 });
        return;
      }
      const data = await getEnrolledCourses(username);
      const formattedCourses: Course[] = data.map((c: any) => ({
        id: String(c.id),
        title: c.title,
        description: c.description,
        progress: 0,
        teacher: 'Teacher',
        lessonsCount: c.lessons?.length || 0,
      }));
      setCourses(formattedCourses);
      
      // Calculate stats
      setStats({
        totalEnrolled: formattedCourses.length,
        inProgress: formattedCourses.filter(c => c.progress > 0 && c.progress < 1).length,
        completed: formattedCourses.filter(c => c.progress === 1).length,
      });
    } catch (error) {
      console.error('Error loading courses:', error);
    }
  };

  const getStatus = (progress: number): CourseColumnItem['status'] => {
    if (progress === 1) return 'completed';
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
    () => courses.filter(c => c.progress === 1),
    [courses]
  );

  const sections = [
    { id: 'continue', title: 'Continue learning', data: continueCourses },
    { id: 'in-progress', title: 'In progress', data: inProgressCourses },
    { id: 'not-started', title: 'Not started', data: notStartedCourses },
    { id: 'completed', title: 'Completed', data: completedCourses },
  ];

  const handleContinue = () => {
    if (continueCourses.length === 0) return;
    navigation.navigate('CourseDetails', { courseId: continueCourses[0].id });
  };

  const handleCoursePress = (courseId: string) => {
    navigation.navigate('CourseDetails', { courseId });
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
            <Text style={styles.greeting}>Hi, {fullName || username}! 👋</Text>
            <Text style={styles.subtitle}>Keep learning and growing</Text>
          </View>

          {/* Stats Cards */}
          <View style={styles.statsContainer}>
            <StatCard
              icon="📚"
              label="Enrolled"
              value={stats.totalEnrolled}
              color="#4F46E5"
            />
            <StatCard
              icon="🔥"
              label="In Progress"
              value={stats.inProgress}
              color="#F59E0B"
            />
            <StatCard
              icon="✅"
              label="Completed"
              value={stats.completed}
              color="#10B981"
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
  icon,
  label,
  value,
  color,
}: {
  icon: string;
  label: string;
  value: number;
  color: string;
}) => {
  return (
    <View style={[styles.statCard, { borderLeftColor: color }]}>
      <Text style={styles.statIcon}>{icon}</Text>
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
