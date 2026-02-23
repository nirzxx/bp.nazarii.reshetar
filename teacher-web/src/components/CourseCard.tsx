import React from 'react';
import { View, Text, StyleSheet, TouchableOpacity, ViewStyle } from 'react-native';
import { theme } from 'src/styles/theme';

type CourseCardProps = {
  title: string;
  progress?: number;
  author?: string;
  lessonsCount?: number;
  status?: 'not-started' | 'in-progress' | 'completed';
  onPress: () => void;
  style?: ViewStyle;
};

export const CourseCard: React.FC<CourseCardProps> = ({
  title,
  progress = 0,
  author,
  lessonsCount,
  status = 'not-started',
  onPress,
  style,
}) => {
  const getStatusColor = () => {
    if (status === 'completed') return theme.colors.primary;
    if (status === 'in-progress') return theme.colors.primary;
    return theme.colors.border;
  };

  return (
    <TouchableOpacity
      onPress={onPress}
      style={[styles.container, { borderColor: getStatusColor() }, style]}
      activeOpacity={0.7}
    >
      <View style={styles.content}>
        <Text style={styles.title} numberOfLines={2}>
          {title}
        </Text>
        
        {author && <Text style={styles.author}>{author}</Text>}
        
        {lessonsCount !== undefined && (
          <Text style={styles.lessonsCount}>{lessonsCount} lessons</Text>
        )}

        {progress > 0 && (
          <View style={styles.progressContainer}>
            <View
              style={[
                styles.progressBar,
                {
                  width: `${progress * 100}%`,
                  backgroundColor: theme.colors.primary,
                },
              ]}
            />
          </View>
        )}

        {progress > 0 && (
          <Text style={styles.progressText}>{Math.round(progress * 100)}%</Text>
        )}
      </View>

      {status === 'completed' && <Text style={styles.badge}>✓</Text>}
    </TouchableOpacity>
  );
};

const styles = StyleSheet.create({
  container: {
    backgroundColor: theme.colors.surface,
    borderRadius: theme.borderRadius.md,
    padding: theme.spacing.lg,
    marginVertical: theme.spacing.sm,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: theme.colors.border,
    ...theme.shadows.sm,
  },
  content: {
    flex: 1,
    marginRight: theme.spacing.md,
  },
  title: {
    fontSize: theme.typography.body.fontSize,
    fontWeight: '600' as '600',
    color: theme.colors.textPrimary,
    marginBottom: theme.spacing.sm,
  },
  author: {
    fontSize: theme.typography.bodySmall.fontSize,
    color: theme.colors.textSecondary,
    marginBottom: theme.spacing.xs,
  },
  lessonsCount: {
    fontSize: theme.typography.caption.fontSize,
    color: theme.colors.textTertiary,
    marginBottom: theme.spacing.sm,
  },
  progressContainer: {
    height: 4,
    backgroundColor: theme.colors.surfaceSecondary,
    borderRadius: theme.borderRadius.sm,
    overflow: 'hidden',
    marginBottom: theme.spacing.sm,
  },
  progressBar: {
    height: '100%',
    borderRadius: theme.borderRadius.sm,
  },
  progressText: {
    fontSize: theme.typography.caption.fontSize,
    color: theme.colors.textTertiary,
  },
  badge: {
    fontSize: 20,
    color: theme.colors.primary,
    fontWeight: '700' as '700',
  },
});
