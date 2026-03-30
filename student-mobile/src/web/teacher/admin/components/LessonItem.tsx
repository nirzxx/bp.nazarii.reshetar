import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { theme } from 'src/styles/theme';
import QuizItem from './QuizItem';
import { Quiz } from 'src/types/Quiz';

export type LessonItemData = {
  id: string | number;
  title: string;
  content?: string | null;
  attachment_url?: string | null;
  quizId?: number | null;
};

type Props = {
  lesson: LessonItemData;
  quizzes: Quiz[];
  onEditLesson: (lesson: LessonItemData) => void;
  onDeleteLesson: (lesson: LessonItemData) => void;
  onAddQuiz: (lesson: LessonItemData) => void;
  onEditQuiz: (quiz: Quiz, lesson: LessonItemData) => void;
  onDeleteQuiz: (quiz: Quiz, lesson: LessonItemData) => void;
};

const LessonItem: React.FC<Props> = ({ lesson, quizzes, onEditLesson, onDeleteLesson, onAddQuiz, onEditQuiz, onDeleteQuiz }) => {
  const hasQuiz = quizzes.length > 0;

  const stopAndRun = (event: any, action: () => void) => {
    event?.stopPropagation?.();
    action();
  };
  
  return (
    <Pressable style={styles.card} onPress={() => onEditLesson(lesson)}>
      <View style={styles.header}>
        <Text style={styles.title}>{lesson.title}</Text>
        <View style={styles.actions}>
          {!hasQuiz && (
            <Pressable style={styles.action} onPress={(event) => stopAndRun(event, () => onAddQuiz(lesson))}>
              <Text style={styles.actionText}>Add Quiz</Text>
            </Pressable>
          )}
          <Pressable style={[styles.action, styles.delete]} onPress={(event) => stopAndRun(event, () => onDeleteLesson(lesson))}>
            <Text style={[styles.actionText, styles.deleteText]}>Delete</Text>
          </Pressable>
        </View>
      </View>

      <View style={styles.quizBlock}>
        <Text style={styles.subheading}>Quiz</Text>
        {quizzes.length === 0 ? (
          <Text style={styles.empty}>No quiz</Text>
        ) : (
          <QuizItem
            quiz={quizzes[0]}
            onEdit={(q) => onEditQuiz(q, lesson)}
            onDelete={(q) => onDeleteQuiz(q, lesson)}
          />
        )}
      </View>
    </Pressable>
  );
};

const styles = StyleSheet.create({
  card: {
    backgroundColor: theme.colors.surface,
    borderWidth: 1,
    borderColor: theme.colors.border,
    borderRadius: theme.borderRadius.lg,
    padding: theme.spacing.lg,
    gap: theme.spacing.md,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: theme.spacing.md,
  },
  title: {
    ...theme.typography.h4,
    color: theme.colors.text,
    flex: 1,
  },
  actions: {
    flexDirection: 'row',
    gap: theme.spacing.sm,
  },
  action: {
    paddingHorizontal: theme.spacing.md,
    paddingVertical: theme.spacing.sm,
    borderRadius: theme.borderRadius.md,
    borderWidth: 1,
    borderColor: theme.colors.border,
    backgroundColor: theme.colors.backgroundSecondary,
  },
  delete: {
    borderColor: theme.colors.error,
    backgroundColor: theme.colors.errorLight,
  },
  actionText: {
    ...theme.typography.caption,
    color: theme.colors.text,
  },
  deleteText: {
    color: theme.colors.error,
  },
  quizBlock: {
    gap: theme.spacing.sm,
  },
  subheading: {
    ...theme.typography.label,
    color: theme.colors.textSecondary,
  },
  empty: {
    ...theme.typography.caption,
    color: theme.colors.textSecondary,
  },
});

export default LessonItem;
