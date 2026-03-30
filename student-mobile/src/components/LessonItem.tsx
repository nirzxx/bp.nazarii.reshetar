import React from 'react';
import { View, Text, StyleSheet, TouchableOpacity } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { theme } from 'src/styles/theme';

const LESSON_ACCENT = theme.colors.primary;

type LessonItemProps = {
  title: string;
  duration?: string;
  completed?: boolean;
  onPress: () => void;
};

export const LessonItem: React.FC<LessonItemProps> = ({
  title,
  duration,
  completed = false,
  onPress,
}) => {
  return (
    <TouchableOpacity
      style={[styles.container, completed && styles.completedContainer]}
      onPress={onPress}
      activeOpacity={0.7}
    >
      <View style={styles.iconContainer}>
        {completed ? (
          <Ionicons name="checkmark-circle" size={24} color={LESSON_ACCENT} />
        ) : (
          <Ionicons name="play-circle-outline" size={24} color={theme.colors.textSecondary} />
        )}
      </View>
      <View style={styles.content}>
        <Text style={[styles.title, completed && styles.completedTitle]}>
          {title}
        </Text>
        {duration && (
          <Text style={styles.duration}>{duration}</Text>
        )}
      </View>
      <Ionicons
        name="chevron-forward"
        size={20}
        color={theme.colors.textTertiary}
      />
    </TouchableOpacity>
  );
};

const styles = StyleSheet.create({
  container: {
    backgroundColor: theme.colors.surface,
    borderRadius: theme.borderRadius.md,
    padding: theme.spacing.md,
    marginBottom: theme.spacing.sm,
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: theme.colors.border,
  },
  completedContainer: {
    backgroundColor: theme.colors.surface,
    borderColor: theme.colors.border,
  },
  iconContainer: {
    marginRight: theme.spacing.md,
  },
  content: {
    flex: 1,
  },
  title: {
    fontSize: theme.typography.body.fontSize,
    fontWeight: '500',
    color: theme.colors.textPrimary,
    marginBottom: theme.spacing.xs,
  },
  completedTitle: {
    color: theme.colors.textSecondary,
  },
  duration: {
    fontSize: theme.typography.caption.fontSize,
    color: theme.colors.textSecondary,
  },
});
