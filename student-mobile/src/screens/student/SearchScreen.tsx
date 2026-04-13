import { useCallback, useMemo, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  FlatList,
  Dimensions,
  ActivityIndicator,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useFocusEffect } from '@react-navigation/native';
import { Ionicons } from '@expo/vector-icons';
import { theme } from 'src/styles/theme';
import { ScreenContainer } from 'src/components/ScreenContainer';
import { SearchInput } from 'src/components/SearchInput';
import { CourseColumn, CourseColumnItem } from 'src/components/CourseColumn';
import { getEnrolledCourses, listCourses } from 'src/services/api';
import { useAuth } from 'src/store/AuthContext';
import { useLanguage } from 'src/store/LanguageContext';
import { ROUTES } from 'src/types/navigation';
import { logFail, logSuccess } from 'src/utils/actionLogger';

type Course = {
  id: string;
  title: string;
  description?: string;
  teacher: string;
  lessonsCount: number;
  lessonSearchText?: string;
  isPasswordProtected?: boolean;
};

const { width } = Dimensions.get('window');

export default function SearchScreen({ navigation }: any) {
  const { userId } = useAuth();
  const { t } = useLanguage();
  const [allCourses, setAllCourses] = useState<Course[]>([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [loading, setLoading] = useState(false);

  const loadAllCourses = useCallback(async () => {
    try {
      setLoading(true);
      // Exclude courses already enrolled by current student from search.
      const [coursesData, enrolledData] = await Promise.all([
        listCourses(),
        userId ? getEnrolledCourses(userId) : Promise.resolve([] as any[]),
      ]);
      const enrolledCourseIds = new Set(
        enrolledData.map((course: any) => String(course.id))
      );

      const formatted: Course[] = coursesData
        .map((c: any) => {
          const lessons = Array.isArray(c.lessons) ? c.lessons : [];
          const lessonsCountFromApi = Number(c.lessons_count_with_material ?? c.lessons_count ?? 0);
          const lessonHasMaterial = (lesson: any) => {
            const content = String(lesson?.content ?? '').trim();
            const attachment = String(lesson?.attachment_url ?? lesson?.attachmentUrl ?? '').trim();
            const hasQuiz = lesson?.quiz_id != null || lesson?.quizId != null;
            return Boolean(content || attachment || hasQuiz);
          };
          const inferredLessonsCount = lessons.filter((lesson: any) => {
            return lessonHasMaterial(lesson);
          }).length;
          const lessonSearchText = lessons
            .map((lesson: any) => {
              if (!lessonHasMaterial(lesson)) {
                return '';
              }
              const title = String(lesson?.title ?? '').trim();
              const content = String(lesson?.content ?? '').trim();
              const attachment = String(lesson?.attachment_url ?? lesson?.attachmentUrl ?? '').trim();
              return [title, content, attachment].filter(Boolean).join(' ');
            })
            .filter(Boolean)
            .join(' ')
            .toLowerCase();

          const lessonsCount = lessons.length > 0 ? inferredLessonsCount : lessonsCountFromApi;

          return {
            id: String(c.id),
            title: c.title,
            description: c.description || '',
            teacher: c.teacher || t('teacherDefault'),
            lessonsCount,
            lessonSearchText,
            isPasswordProtected: Boolean(String(c.password ?? '').trim()),
          };
        })
        .filter((course) => course.lessonsCount > 0)
        .filter((course) => !enrolledCourseIds.has(course.id));

      setAllCourses(formatted);
      logSuccess('LOAD_ALL_COURSES');
    } catch (error) {
      logFail('LOAD_ALL_COURSES');
    } finally {
      setLoading(false);
    }
  }, [t, userId]);

  useFocusEffect(
    useCallback(() => {
      loadAllCourses();
    }, [loadAllCourses])
  );

  const filteredCourses = useMemo(() => {
    if (!searchQuery.trim()) return allCourses;
    const query = searchQuery.toLowerCase();
    return allCourses.filter((course) =>
      course.title.toLowerCase().includes(query) ||
      (course.description?.toLowerCase().includes(query) ?? false) ||
      (course.lessonSearchText?.includes(query) ?? false)
    );
  }, [allCourses, searchQuery]);

  const buildTeacherColumns = useCallback((courseList: Course[]) => {
    const groups = new Map<string, Course[]>();
    courseList.forEach(course => {
      const key = course.teacher || t('teacherDefault');
      if (!groups.has(key)) groups.set(key, []);
      groups.get(key)!.push(course);
    });

    const columns: { id: string; teacherName: string; courses: CourseColumnItem[] }[] = [];
    groups.forEach((teacherCourses, teacherName) => {
      for (let i = 0; i < teacherCourses.length; i += 4) {
        const slice = teacherCourses.slice(i, i + 4);
        columns.push({
          id: `${teacherName}-${i}`,
          teacherName,
          courses: slice.map((c) => ({
            id: c.id,
            title: c.title,
            progress: 0,
            lessonsCount: c.lessonsCount,
            author: teacherName,
            isPasswordProtected: c.isPasswordProtected,
            status: 'not-started' as const,
          })),
        });
      }
    });

    return columns;
  }, []);

  const teacherColumns = useMemo(
    () => buildTeacherColumns(filteredCourses),
    [filteredCourses, buildTeacherColumns]
  );

  const handleCoursePress = (courseId: string) => {
    navigation.navigate(ROUTES.COURSE_DETAILS, { courseId });
  };

  return (
    <SafeAreaView style={styles.safeArea} edges={['top', 'left', 'right']}>
      <ScreenContainer style={styles.container}>
        <View style={styles.header}>
          <Text style={styles.title}>{t('searchTitle')}</Text>
          <Text style={styles.subtitle}>{t('searchSubtitle')}</Text>
        </View>

        <SearchInput
          placeholder={t('searchPlaceholder')}
          value={searchQuery}
          onChangeText={setSearchQuery}
          style={styles.searchInput}
        />

        {loading && !allCourses.length ? (
          <View style={styles.centerContainer}>
            <ActivityIndicator size="large" color={theme.colors.primary} />
          </View>
        ) : filteredCourses.length === 0 ? (
          <View style={styles.centerContainer}>
            <Ionicons name="library-outline" size={48} color={theme.colors.textSecondary} style={styles.emptyIcon} />
            <Text style={styles.emptyTitle}>{t('searchEmptyTitle')}</Text>
            {searchQuery && (
              <Text style={styles.emptySubtitle}>{t('searchEmptySubtitle')}</Text>
            )}
          </View>
        ) : (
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
            contentContainerStyle={styles.listContent}
            snapToInterval={width * 0.85 + theme.spacing.lg}
            decelerationRate="fast"
            nestedScrollEnabled={true}
            scrollEnabled={true}
          />
        )}
      </ScreenContainer>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: theme.colors.background,
  },
  container: {
    flex: 1,
    backgroundColor: theme.colors.background,
  },
  header: {
    paddingHorizontal: theme.spacing.lg,
    paddingTop: theme.spacing.lg,
    paddingBottom: theme.spacing.md,
  },
  title: {
    fontSize: 28,
    fontWeight: 'bold',
    color: theme.colors.text,
    marginBottom: theme.spacing.sm,
  },
  subtitle: {
    fontSize: 14,
    color: theme.colors.textSecondary,
  },
  searchInput: {
    marginHorizontal: theme.spacing.lg,
    marginBottom: theme.spacing.md,
  },
  centerContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  emptyIcon: {
    marginBottom: theme.spacing.md,
  },
  emptyTitle: {
    fontSize: 18,
    fontWeight: '600',
    color: theme.colors.text,
    marginBottom: theme.spacing.sm,
  },
  emptySubtitle: {
    fontSize: 14,
    color: theme.colors.textSecondary,
  },
  listContent: {
    paddingLeft: theme.spacing.lg,
    paddingRight: theme.spacing.lg,
    paddingBottom: theme.spacing.lg,
  },
});
