import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { Quiz } from 'src/types/Quiz';
import { theme } from 'src/styles/theme';

type Props = {
  quiz: Quiz;
  onEdit: (quiz: Quiz) => void;
  onDelete: (quiz: Quiz) => void;
};

const QuizItem: React.FC<Props> = ({ quiz, onEdit, onDelete }) => {
  void onEdit;

  const stopAndRun = (event: any, action: () => void) => {
    event?.stopPropagation?.();
    action();
  };

  return (
    <View style={styles.row}>
      <Text style={styles.title} numberOfLines={1}>{quiz.title || 'Quiz'}</Text>
      <View style={styles.actions}>
        <Pressable style={[styles.action, styles.delete]} onPress={(event) => stopAndRun(event, () => onDelete(quiz))}>
          <Text style={[styles.actionText, styles.deleteText]}>Delete</Text>
        </Pressable>
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: theme.spacing.sm,
  },
  title: {
    ...theme.typography.body,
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
});

export default QuizItem;
