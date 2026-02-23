import React from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { Course } from 'src/types/Course';
import { Quiz } from 'src/types/Quiz';
import { theme } from 'src/styles/theme';
import LessonItem, { LessonItemData } from './LessonItem';

export type CourseEditorPanelProps = {
  course: Course | null;
  lessons: LessonItemData[];
  quizzesByLesson: Record<string | number, Quiz[]>;
  loadingLessons?: boolean;
  onEditCourse: () => void;
  onDeleteCourse: () => void;
  onAddLesson: () => void;
  onEditLesson: (lesson: LessonItemData) => void;
  onDeleteLesson: (lesson: LessonItemData) => void;
  onAddQuiz: (lesson: LessonItemData) => void;
  onEditQuiz: (quiz: Quiz, lesson: LessonItemData) => void;
  onDeleteQuiz: (quiz: Quiz, lesson: LessonItemData) => void;
};

const CourseEditorPanel: React.FC<CourseEditorPanelProps> = ({ course, lessons, quizzesByLesson, loadingLessons, onEditCourse, onDeleteCourse, onAddLesson, onEditLesson, onDeleteLesson, onAddQuiz, onEditQuiz, onDeleteQuiz }) => {
  if (!course) {
    return (
      <View style={styles.placeholder}>
        <Text style={styles.placeholderText}>Select a course to edit</Text>
      </View>
    );
  }

  return (
    <ScrollView style={styles.wrapper} contentContainerStyle={styles.content}>
      <View style={styles.headerRow}>
        <View style={styles.info}>
          <Text style={styles.title}>{course.title}</Text>
          <Text style={styles.subtitle}>{course.description}</Text>
        </View>
        <View style={styles.headerActions}>
          <Pressable style={styles.iconBtn} onPress={onEditCourse}>
            <Ionicons name="construct-outline" size={18} color={theme.colors.textSecondary} />
          </Pressable>
          <Pressable style={styles.iconBtn} onPress={onDeleteCourse}>
            <Ionicons name="trash-outline" size={18} color={theme.colors.error} />
          </Pressable>
        </View>
      </View>

      <View style={styles.sectionHeader}>
        <Text style={styles.sectionTitle}>Lessons</Text>
        <Pressable style={styles.addBtn} onPress={onAddLesson}>
          <Ionicons name="add" size={18} color={theme.colors.primary} />
        </Pressable>
      </View>

      {loadingLessons ? (
        <Text style={styles.loading}>Loading lessons...</Text>
      ) : lessons.length === 0 ? (
        <Text style={styles.empty}>No lessons yet.</Text>
      ) : (
        lessons.map((lesson) => (
          <LessonItem
            key={lesson.id}
            lesson={lesson}
            quizzes={quizzesByLesson[lesson.id] || []}
            onAddQuiz={onAddQuiz}
            onEditLesson={onEditLesson}
            onDeleteLesson={onDeleteLesson}
            onEditQuiz={onEditQuiz}
            onDeleteQuiz={onDeleteQuiz}
          />
        ))
      )}
    </ScrollView>
  );
};

const styles = StyleSheet.create({
  wrapper: {
    flex: 1,
  },
  content: {
    gap: theme.spacing.lg,
    paddingBottom: theme.spacing.xl,
  },
  placeholder: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  placeholderText: {
    ...theme.typography.h3,
    color: theme.colors.textSecondary,
  },
  headerRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: theme.spacing.md,
  },
  info: {
    flex: 1,
    gap: theme.spacing.xs,
  },
  title: {
    ...theme.typography.h2,
    color: theme.colors.textPrimary,
  },
  subtitle: {
    ...theme.typography.body,
    color: theme.colors.textSecondary,
  },
  headerActions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: theme.spacing.sm,
  },
  iconBtn: {
    width: 36,
    height: 36,
    alignItems: 'center',
    justifyContent: 'center',
  },
  sectionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'flex-start',
    gap: theme.spacing.md,
  },
  sectionTitle: {
    ...theme.typography.h4,
    color: theme.colors.textPrimary,
  },
  addBtn: {
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 2,
  },
  loading: {
    ...theme.typography.body,
    color: theme.colors.textSecondary,
  },
  empty: {
    ...theme.typography.caption,
    color: theme.colors.textSecondary,
  },
});

export default CourseEditorPanel;
