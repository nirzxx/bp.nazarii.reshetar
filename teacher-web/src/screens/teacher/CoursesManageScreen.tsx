import React from 'react';
import { View, FlatList, Text, TouchableOpacity, StyleSheet } from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import { Ionicons } from '@expo/vector-icons';
import { listCourses } from 'src/store/courses';
import { CourseItem } from 'src/components/CourseItem';
import { theme } from 'src/styles/theme';
import { useResponsive, getResponsiveContainerStyle } from 'src/styles/responsive';

export default function TeacherCoursesManageScreen({ navigation }: any) {
  const [courses, setCourses] = React.useState<any[]>([]);
  const responsive = useResponsive();
  const load = React.useCallback(async () => {
    setCourses(await listCourses());
  }, []);

  useFocusEffect(
    React.useCallback(() => {
      load();
      return () => {};
    }, [load])
  );

  return (
    <View style={styles.screen}>
      <FlatList
        data={courses}
        keyExtractor={item => item.id}
        contentContainerStyle={[styles.listContent, getResponsiveContainerStyle(responsive) as any]}
        renderItem={({ item }) => (
          <CourseItem course={item} onPress={() => navigation.navigate('EditCourse', { id: item.id })} />
        )}
        ListHeaderComponent={(
          <View style={styles.headerCard}>
            <View style={styles.headerText}>
              <Text style={styles.title}>Courses</Text>
              <Text style={styles.subtitle}>Create and organize learning content</Text>
            </View>
            <TouchableOpacity style={styles.addButton} onPress={() => navigation.navigate('EditCourse')}>
              <Text style={styles.addButtonIcon}>+</Text>
              <Text style={styles.addButtonText}>New Course</Text>
            </TouchableOpacity>
          </View>
        )}
        ListEmptyComponent={(
          <View style={styles.emptyState}>
            <Ionicons name="library-outline" size={34} color={theme.colors.textSecondary} style={styles.emptyIcon} />
            <Text style={styles.emptyTitle}>No courses</Text>
            <Text style={styles.emptySubtitle}>Create your first course to get started</Text>
          </View>
        )}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: theme.colors.background,
  },
  listContent: {
    paddingVertical: theme.spacing.lg,
    gap: theme.spacing.lg,
  },
  headerCard: {
    backgroundColor: theme.colors.surface,
    borderRadius: theme.borderRadius.lg,
    padding: theme.spacing.xl,
    marginHorizontal: theme.spacing.lg,
    marginBottom: theme.spacing.lg,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: theme.spacing.lg,
    flexWrap: 'wrap',
    ...theme.shadows.md,
    borderWidth: 1,
    borderColor: theme.colors.border,
  },
  headerText: {
    flex: 1,
    gap: theme.spacing.xs,
  },
  title: {
    ...theme.typography.h2,
    color: theme.colors.text,
  },
  subtitle: {
    ...theme.typography.body,
    color: theme.colors.textSecondary,
  },
  addButton: {
    backgroundColor: theme.colors.primary,
    paddingVertical: theme.spacing.md,
    paddingHorizontal: theme.spacing.lg,
    borderRadius: theme.borderRadius.md,
    flexDirection: 'row',
    alignItems: 'center',
    gap: theme.spacing.sm,
    ...theme.shadows.sm,
  },
  addButtonIcon: {
    color: '#fff',
    fontSize: 18,
    fontWeight: '700',
  },
  addButtonText: {
    ...theme.typography.button,
    color: '#fff',
    fontSize: 15,
  },
  emptyState: {
    backgroundColor: theme.colors.surface,
    borderRadius: theme.borderRadius.lg,
    padding: theme.spacing.xl,
    marginHorizontal: theme.spacing.lg,
    alignItems: 'center',
    gap: theme.spacing.sm,
    ...theme.shadows.sm,
    borderWidth: 1,
    borderColor: theme.colors.border,
  },
  emptyIcon: {
    marginBottom: theme.spacing.xs,
  },
  emptyTitle: {
    ...theme.typography.h4,
    color: theme.colors.text,
  },
  emptySubtitle: {
    ...theme.typography.bodySmall,
    color: theme.colors.textSecondary,
    textAlign: 'center',
  },
});
