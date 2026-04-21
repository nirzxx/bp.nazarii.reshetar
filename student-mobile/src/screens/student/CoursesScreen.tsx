import { useCallback, useMemo, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  FlatList,
  SafeAreaView,
  ScrollView,
  useWindowDimensions,
} from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import { theme } from 'src/styles/theme';
import { ScreenContainer } from 'src/components/ScreenContainer';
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

export default function CoursesScreen({ navigation }: any) {
  const { userId } = useAuth();
  const { t } = useLanguage();
  const { width } = useWindowDimensions();
  const columnWidth = width - theme.spacing.lg * 2;
  const columnSnapInterval = columnWidth + theme.spacing.lg;
  const [filterStatus] = useState<'all' | 'in-progress' | 'completed'>('all');
  const [enrolledCourses, setEnrolledCourses] = useState<Course[]>([]);

  useFocusEffect(
    useCallback(() => {
      loadCourses();
    }, [userId])
  );

  const loadCourses = async () => {
    try {
      if (!userId) {
        setEnrolledCourses([]);
        return;
      }
      const data = await getEnrolledCourses(userId);
      const formattedCourses: Course[] = data.map((c: any) => ({
        id: String(c.id),
        title: c.title,
        description: c.description,
        progress: Number(c.progress ?? 0),
        teacher: c.teacher || t('teacherDefault'),
        lessonsCount: Number(c.lessons_count ?? c.lessons?.length ?? 0),
      }));
      setEnrolledCourses(formattedCourses);
    } catch (error) {
      console.error('Error loading courses:', error);
    }
  };

  const filteredCourses = useMemo(() => {
    return enrolledCourses;
  }, [enrolledCourses]);

  const getStatus = (progress: number): 'not-started' | 'in-progress' | 'completed' => {
    if (progress === 1) return 'completed';
    if (progress > 0) return 'in-progress';
    return 'not-started';
  };

  const buildTeacherColumns = useCallback((courseList: Course[]): TeacherColumn[] => {
    const groups = new Map<string, Course[]>();
    courseList.forEach(course => {
      const key = course.teacher || t('teacherDefault');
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
  }, [t]);

  const inProgressCourses = useMemo(
    () => filteredCourses.filter((c) => c.progress > 0 && c.progress < 1),
    [filteredCourses]
  );

  const notStartedCourses = useMemo(
    () => filteredCourses.filter((c) => c.progress === 0),
    [filteredCourses]
  );

  const completedCourses = useMemo(
    () => filteredCourses.filter((c) => c.progress === 1),
    [filteredCourses]
  );

  const sections = [
    { id: 'continue', title: t('coursesSectionContinue'), data: inProgressCourses },
    { id: 'in-progress', title: t('coursesSectionInProgress'), data: inProgressCourses },
    { id: 'not-started', title: t('coursesSectionNotStarted'), data: notStartedCourses },
    { id: 'completed', title: t('coursesSectionCompleted'), data: completedCourses },
  ];

  const visibleSections = useMemo(() => {
    if (filterStatus === 'all') return sections;
    if (filterStatus === 'in-progress') return sections.filter(s => s.id === 'continue' || s.id === 'in-progress');
    if (filterStatus === 'completed') return sections.filter(s => s.id === 'completed');
    return sections;
  }, [sections, filterStatus]);

  const handleCoursePress = (courseId: string) => {
    navigation.navigate(ROUTES.COURSE_DETAILS, { courseId });
  };

  return (
    <SafeAreaView style={styles.safeArea}>
      <ScreenContainer>
        <ScrollView
          style={styles.scrollView}
          showsVerticalScrollIndicator={false}
        >
          {/* Title */}
          <View style={styles.titleSection}>
            <Text style={styles.title}>{t('coursesMyTitle')}</Text>
          </View>

          {visibleSections.map(section => {
            const teacherColumns = buildTeacherColumns(section.data);
            if (teacherColumns.length === 0) return null;
            return (
              <View key={section.id} style={styles.sectionBlock}>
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
                  scrollEnabled={true}
                  showsHorizontalScrollIndicator={false}
                  contentContainerStyle={styles.coursesList}
                  snapToInterval={columnSnapInterval}
                  decelerationRate="fast"
                />
              </View>
            );
          })}

          {visibleSections.every(section => section.data.length === 0) && (
            <View style={styles.emptyState}>
              <Text style={styles.emptyIcon}>🔍</Text>
                    <Text style={styles.emptyText}>{t('coursesEmptyTitle')}</Text>
            </View>
          )}

          {/* Bottom Spacing */}
          <View style={styles.bottomSpacer} />
        </ScrollView>
      </ScreenContainer>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: theme.colors.background,
  },
  scrollView: {
    flex: 1,
  },
  titleSection: {
    paddingHorizontal: theme.spacing.lg,
    paddingTop: theme.spacing.lg,
    marginBottom: theme.spacing.md,
  },
  searchSection: {
    marginBottom: theme.spacing.lg,
  },
  searchLabel: {
    fontSize: theme.typography.h3.fontSize,
    fontWeight: '600',
    color: theme.colors.textPrimary,
    marginBottom: theme.spacing.md,
    paddingHorizontal: theme.spacing.lg,
  },
  title: {
    fontSize: theme.typography.h2.fontSize,
    fontWeight: '700' as '700',
    color: theme.colors.textPrimary,
  },
  sectionBlock: {
    marginTop: theme.spacing.xl,
  },
  sectionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: theme.spacing.lg,
    marginBottom: theme.spacing.md,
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
  },
  filterScroll: {
    marginVertical: theme.spacing.md,
  },
  filterContent: {
    paddingHorizontal: theme.spacing.lg,
    gap: theme.spacing.sm,
  },
  coursesList: {
    paddingLeft: theme.spacing.lg,
    paddingRight: theme.spacing.lg,
  },
  searchResultsContainer: {
    paddingHorizontal: theme.spacing.lg,
    paddingVertical: theme.spacing.md,
  },
  searchResultsTitle: {
    fontSize: theme.typography.body.fontSize,
    color: theme.colors.textSecondary,
    marginBottom: theme.spacing.md,
  },
  searchResultItem: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: theme.colors.surface,
    borderRadius: theme.borderRadius.md,
    paddingHorizontal: theme.spacing.lg,
    paddingVertical: theme.spacing.md,
    marginBottom: theme.spacing.sm,
    ...theme.shadows.sm,
  },
  resultContent: {
    flex: 1,
  },
  resultTitle: {
    fontSize: theme.typography.body.fontSize,
    fontWeight: '600',
    color: theme.colors.textPrimary,
    marginBottom: 4,
  },
  resultTeacher: {
    fontSize: theme.typography.caption.fontSize,
    color: theme.colors.textSecondary,
  },
  resultArrow: {
    fontSize: 20,
    color: theme.colors.primary,
    marginLeft: theme.spacing.md,
  },
  noResults: {
    fontSize: theme.typography.body.fontSize,
    color: theme.colors.textSecondary,
    textAlign: 'center',
    paddingVertical: theme.spacing.xl,
  },
  emptyState: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 100,
    paddingHorizontal: theme.spacing.lg,
  },
  emptyIcon: {
    fontSize: 64,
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
