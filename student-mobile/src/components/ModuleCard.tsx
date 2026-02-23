import React from 'react';
import { View, Text, StyleSheet, TouchableOpacity } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { theme } from 'src/styles/theme';

type ModuleCardProps = {
  title: string;
  lessonsCount: number;
  completed?: boolean;
  onPress: () => void;
};

export const ModuleCard: React.FC<ModuleCardProps> = ({
  title,
  lessonsCount,
  completed = false,
  onPress,
}) => {
  return (
    <TouchableOpacity
      style={[styles.container, completed && styles.completedContainer]}
      onPress={onPress}
      activeOpacity={0.7}
    >
      <View style={styles.content}>
        <View style={styles.header}>
          <Text style={styles.title} numberOfLines={2}>
            {title}
          </Text>
          {completed && (
            <View style={styles.completedBadge}>
              <Ionicons name="checkmark-circle" size={20} color={theme.colors.primary} />
            </View>
          )}
        </View>
        <Text style={styles.lessonsCount}>
          {lessonsCount} {lessonsCount === 1 ? 'lesson' : 'lessons'}
        </Text>
      </View>
      <Ionicons
        name="chevron-forward"
        size={24}
        color={theme.colors.textTertiary}
      />
    </TouchableOpacity>
  );
};

const styles = StyleSheet.create({
  container: {
    backgroundColor: theme.colors.surface,
    borderRadius: theme.borderRadius.md,
    padding: theme.spacing.lg,
    marginBottom: theme.spacing.md,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    borderWidth: 1,
    borderColor: theme.colors.border,
    ...theme.shadows.sm,
  },
  completedContainer: {
    borderColor: theme.colors.primary,
    backgroundColor: `${theme.colors.primary}10`,
  },
  content: {
    flex: 1,
    marginRight: theme.spacing.md,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
    marginBottom: theme.spacing.sm,
  },
  title: {
    fontSize: theme.typography.body.fontSize,
    fontWeight: '600',
    color: theme.colors.textPrimary,
    flex: 1,
    marginRight: theme.spacing.sm,
  },
  completedBadge: {
    marginLeft: theme.spacing.xs,
  },
  lessonsCount: {
    fontSize: theme.typography.caption.fontSize,
    color: theme.colors.textSecondary,
  },
});
