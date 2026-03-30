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
import { theme } from 'src/styles/theme';
import { ScreenContainer } from 'src/components/ScreenContainer';
import { SearchInput } from 'src/components/SearchInput';
import { CourseColumn, CourseColumnItem } from 'src/components/CourseColumn';
import { listCourses } from 'src/services/api';
import { useLanguage } from 'src/store/LanguageContext';
import { ROUTES } from 'src/types/navigation';
import { logFail, logSuccess } from 'src/utils/actionLogger';

type Course = {
  id: string;
  title: string;
  description?: string;
  teacher: string;
  lessonsCount: number;
};

const { width } = Dimensions.get('window');

export default function SearchScreen({ navigation }: any) {
  const { t } = useLanguage();
  const [allCourses, setAllCourses] = useState<Course[]>([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [loading, setLoading] = useState(false);

  useFocusEffect(
    useCallback(() => {
      loadAllCourses();
    }, [])
  );

  const loadAllCourses = async () => {
    try {
      setLoading(true);
      // Load ALL available courses for browsing and searching
      const data = await listCourses();
      const formatted: Course[] = data
        .map((c: any) => ({
          id: String(c.id),
          title: c.title,
          description: c.description || '',
          teacher: c.teacher || t('teacherDefault'),
          lessonsCount: Number(c.lessons_count ?? c.lessons?.length ?? 0),
        }))
        .filter((c: Course) => c.lessonsCount > 0);
      setAllCourses(formatted);
      logSuccess('LOAD_ALL_COURSES');
    } catch (error) {
      logFail('LOAD_ALL_COURSES');
    } finally {
      setLoading(false);
    }
  };

  const filteredCourses = useMemo(() => {
    if (!searchQuery.trim()) return allCourses;
    const query = searchQuery.toLowerCase();
    return allCourses.filter((course) =>
      course.title.toLowerCase().includes(query) ||
      (course.description?.toLowerCase().includes(query) ?? false)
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
            lessonsCount: 0,
            author: teacherName,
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
            <Text style={styles.emptyText}>📚</Text>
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
  emptyText: {
    fontSize: 48,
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
