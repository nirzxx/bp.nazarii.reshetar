import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { theme } from 'src/styles/theme';
import QuizItem from './QuizItem';
import { Quiz } from 'src/types/Quiz';

export type LessonItemData = {
  id: string | number;
  title: string;
  content?: string | null;
  attachment_url?: string | null;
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
          <Pressable style={styles.iconAction} onPress={(event) => stopAndRun(event, () => onDeleteLesson(lesson))}>
            <Ionicons name="trash-outline" size={18} color={theme.colors.error} />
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
    borderRadius: 4,
    padding: theme.spacing.lg,
    width: 960,
    alignSelf: 'flex-start',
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
    width: 96,
    height: 32,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: theme.borderRadius.md,
    borderWidth: 1,
    borderColor: theme.colors.border,
    backgroundColor: theme.colors.surface,
  },
  delete: {
    borderWidth: 0,
    backgroundColor: 'transparent',
    width: 32,
    height: 32,
    borderRadius: 0,
  },
  actionText: {
    ...theme.typography.caption,
    color: theme.colors.textSecondary,
    fontWeight: '600',
  },
  iconAction: {
    width: 32,
    height: 32,
    alignItems: 'center',
    justifyContent: 'center',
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
