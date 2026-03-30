import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { Quiz } from 'src/types/Quiz';
import { theme } from 'src/styles/theme';

type Props = {
  quiz: Quiz;
  onEdit: (quiz: Quiz) => void;
  onDelete: (quiz: Quiz) => void;
};

const QuizItem: React.FC<Props> = ({ quiz, onEdit, onDelete }) => {
  const displayTitle = String(quiz.title || '').trim() || 'Untitled assessment';

  return (
    <View style={styles.row}>
      <Text style={styles.title} numberOfLines={1}>{displayTitle}</Text>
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
});

export default QuizItem;
