import React, { useCallback, useMemo, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  FlatList,
  SafeAreaView,
  ScrollView,
  Dimensions,
  TouchableOpacity,
  ActivityIndicator,
} from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import { Ionicons } from '@expo/vector-icons';
import { theme } from 'src/styles/theme';
import { ScreenContainer } from 'src/components/ScreenContainer';
import { SearchInput } from 'src/components/SearchInput';
import { CourseColumn, CourseColumnItem } from 'src/components/CourseColumn';

const API_URL = 'http://localhost:4000';

type Course = {
  id: string;
  title: string;
  description?: string;
  teacher: string;
};

const { width } = Dimensions.get('window');

export default function SearchScreen({ navigation }: any) {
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
      const res = await fetch(`${API_URL}/courses`);
      const data = await res.json();
      const formatted: Course[] = data.map((c: any) => ({
        id: String(c.id),
        title: c.title,
        description: c.description || '',
        teacher: c.teacher || 'Teacher',
      }));
      setAllCourses(formatted);
    } catch (error) {
      console.error('Error loading courses:', error);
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
      const key = course.teacher || 'Teacher';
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
    navigation.navigate('CourseDetail', { id: courseId });
  };

  return (
    <ScreenContainer style={styles.container}>
      <View style={styles.header}>
        <Text style={styles.title}>Пошук</Text>
        <Text style={styles.subtitle}>Знайти та приєднатися до курсів</Text>
      </View>

      <SearchInput
        placeholder="Пошук курсів..."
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
          <Text style={styles.emptyTitle}>Курсів не знайдено</Text>
          {searchQuery && (
            <Text style={styles.emptySubtitle}>Спробуйте інший пошуковий запит</Text>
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
  );
}

const styles = StyleSheet.create({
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
