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
  const [isAddButtonHovered, setIsAddButtonHovered] = React.useState(false);

  if (!course) {
    return (
      <View style={styles.placeholder}>
        <Text style={styles.placeholderText}>Vyberte kurz na úpravu</Text>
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
            <Ionicons name="settings-outline" size={18} color={theme.colors.textSecondary} />
          </Pressable>
          <Pressable style={styles.iconBtn} onPress={onDeleteCourse}>
            <Ionicons name="trash-outline" size={18} color={theme.colors.error} />
          </Pressable>
        </View>
      </View>

      <View style={styles.sectionHeader}>
        <Text style={styles.sectionTitle}>Lekcie</Text>
        <Pressable
          style={({ pressed }) => [
            styles.addBtn,
            isAddButtonHovered && styles.addBtnHover,
            pressed && styles.addBtnPressed,
          ]}
          onPress={onAddLesson}
          onHoverIn={() => setIsAddButtonHovered(true)}
          onHoverOut={() => setIsAddButtonHovered(false)}
        >
          <Ionicons name="add" size={16} color={theme.colors.textSecondary} />
          <Text style={styles.addBtnText}>Pridať lekciu</Text>
        </Pressable>
      </View>

      {loadingLessons ? (
        <Text style={styles.loading}>Načítavajú sa lekcie...</Text>
      ) : lessons.length === 0 ? (
        <Text style={styles.empty}>Zatiaľ nie sú žiadne lekcie.</Text>
      ) : (
        <View style={styles.lessonsList}>
          {lessons.map((lesson, index) => (
            <LessonItem
              key={lesson.id}
              lesson={lesson}
              index={index + 1}
              isLast={index === lessons.length - 1}
              onEditLesson={onEditLesson}
              onDeleteLesson={onDeleteLesson}
            />
          ))}
        </View>
      )}
    </ScrollView>
  );
};

const styles = StyleSheet.create({
  wrapper: {
    flex: 1,
  },
  content: {
    width: '100%',
    maxWidth: 1080,
    alignSelf: 'flex-start',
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
    justifyContent: 'space-between',
    gap: theme.spacing.md,
  },
  sectionTitle: {
    ...theme.typography.h4,
    color: theme.colors.textPrimary,
  },
  addBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: theme.spacing.xs,
    minHeight: 32,
    paddingHorizontal: theme.spacing.md,
    paddingVertical: theme.spacing.xs,
    borderRadius: theme.borderRadius.md,
    backgroundColor: theme.colors.surface,
    borderWidth: 1,
    borderColor: theme.colors.border,
  },
  addBtnHover: {
    backgroundColor: theme.colors.surfaceSecondary,
  },
  addBtnPressed: {
    opacity: 0.85,
  },
  addBtnText: {
    ...theme.typography.bodySmall,
    color: theme.colors.textPrimary,
    fontWeight: '600',
  },
  loading: {
    ...theme.typography.body,
    color: theme.colors.textSecondary,
  },
  empty: {
    ...theme.typography.caption,
    color: theme.colors.textSecondary,
  },
  lessonsList: {
    gap: 0,
    borderTopWidth: 1,
    borderTopColor: theme.colors.border,
  },
});

export default CourseEditorPanel;
