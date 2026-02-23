import React from 'react';
import { View, Text, StyleSheet, TouchableOpacity } from 'react-native';
import { theme } from 'src/styles/theme';

type ContinueLearningCardProps = {
  courseTitle: string;
  progress: number;
  onPress: () => void;
};

export const ContinueLearningCard: React.FC<ContinueLearningCardProps> = ({
  courseTitle,
  progress,
  onPress,
}) => {
  return (
    <View style={styles.container}>
      <View style={styles.content}>
        <Text style={styles.label}>Continue learning</Text>
        <Text style={styles.courseTitle} numberOfLines={2}>
          {courseTitle}
        </Text>

        <View style={styles.progressContainer}>
          <View
            style={[
              styles.progressBar,
              {
                width: `${progress * 100}%`,
              },
            ]}
          />
        </View>
        <Text style={styles.progressText}>{Math.round(progress * 100)}% completed</Text>
      </View>

      <TouchableOpacity style={styles.button} onPress={onPress} activeOpacity={0.8}>
        <Text style={styles.buttonText}>Continue</Text>
      </TouchableOpacity>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    backgroundColor: theme.colors.surface,
    borderRadius: theme.borderRadius.lg,
    padding: theme.spacing.lg,
    marginHorizontal: theme.spacing.lg,
    marginVertical: theme.spacing.lg,
    ...theme.shadows.md,
  },
  content: {
    flex: 1,
    marginBottom: theme.spacing.lg,
  },
  label: {
    fontSize: theme.typography.caption.fontSize,
    color: theme.colors.textTertiary,
    marginBottom: theme.spacing.sm,
    fontWeight: '500' as '500',
  },
  courseTitle: {
    fontSize: theme.typography.h3.fontSize,
    fontWeight: '700' as '700',
    color: theme.colors.textPrimary,
    marginBottom: theme.spacing.lg,
  },
  progressContainer: {
    height: 6,
    backgroundColor: theme.colors.surfaceSecondary,
    borderRadius: theme.borderRadius.sm,
    overflow: 'hidden',
    marginBottom: theme.spacing.md,
  },
  progressBar: {
    height: '100%',
    backgroundColor: theme.colors.primary,
    borderRadius: theme.borderRadius.sm,
  },
  progressText: {
    fontSize: theme.typography.caption.fontSize,
    color: theme.colors.textSecondary,
    marginBottom: theme.spacing.lg,
  },
  button: {
    backgroundColor: theme.colors.primary,
    borderRadius: theme.borderRadius.md,
    paddingVertical: theme.spacing.md,
    paddingHorizontal: theme.spacing.lg,
    alignItems: 'center',
  },
  buttonText: {
    fontSize: theme.typography.button.fontSize,
    fontWeight: '600' as '600',
    color: '#000',
  },
});
