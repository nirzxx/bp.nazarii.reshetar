import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { Quiz } from 'src/types/Quiz';
import { theme } from 'src/styles/theme';

type Props = {
  quiz: Quiz;
  onEdit: (quiz: Quiz) => void;
  onDelete: (quiz: Quiz) => void;
};

const QuizItem: React.FC<Props> = ({ quiz, onEdit, onDelete }) => {
  return (
    <View style={styles.row}>
      <Text style={styles.title} numberOfLines={1}>{quiz.title || 'Quiz'}</Text>
      <View style={styles.actions}>
        <Pressable style={styles.iconAction} onPress={() => onEdit(quiz)}>
          <Ionicons name="construct-outline" size={16} color={theme.colors.textSecondary} />
        </Pressable>
        <Pressable style={[styles.action, styles.delete]} onPress={() => onDelete(quiz)}>
          <Ionicons name="trash-outline" size={16} color={theme.colors.error} />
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
