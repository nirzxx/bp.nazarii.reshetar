import React from 'react';
import { View, Text, StyleSheet, TouchableOpacity } from 'react-native';
import { theme } from 'src/styles/theme';
import { useLanguage } from 'src/store/LanguageContext';

type HorizontalCourseCardProps = {
  title: string;
  progress?: number;
  author?: string;
  lessonsCount?: number;
  isPasswordProtected?: boolean;
  status?: 'not-started' | 'in-progress' | 'completed';
  onPress: () => void;
  showSubscribe?: boolean;
  onSubscribe?: () => void;
};

export const HorizontalCourseCard: React.FC<HorizontalCourseCardProps> = ({
  title,
  progress = 0,
  author,
  lessonsCount,
  isPasswordProtected = false,
  status = 'not-started',
  onPress,
  showSubscribe = false,
  onSubscribe,
}) => {
  const { t } = useLanguage();

  const getStatusColor = () => {
    if (status === 'completed') return theme.colors.primary;
    if (status === 'in-progress') return theme.colors.primary;
    return theme.colors.border;
  };

  return (
    <TouchableOpacity
      onPress={onPress}
      style={[styles.container, { borderColor: getStatusColor() }]}
      activeOpacity={0.7}
    >
      {/* Header */}
      <View style={styles.header}>
        {status === 'completed' && <Text style={styles.badge}>✓</Text>}
        <Text style={styles.title} numberOfLines={2}>
          {title}
        </Text>
      </View>

      {/* Metadata */}
      <View style={styles.metadata}>
        {author && <Text style={styles.author} numberOfLines={1}>{author}</Text>}
        <Text style={styles.protectionLabel}>
          {isPasswordProtected ? 'Password required' : 'Open enrollment'}
        </Text>
        {lessonsCount !== undefined && (
          <Text style={styles.lessonsCount}>{lessonsCount} {t('courseLessonsSuffix')}</Text>
        )}
      </View>

      {/* Progress Section */}
      {progress > 0 && !showSubscribe && (
        <>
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
          <Text style={styles.progressText}>{Math.round(progress * 100)}%</Text>
        </>
      )}

      {/* Subscribe Button */}
      {showSubscribe && (
        <TouchableOpacity
          style={styles.subscribeButton}
          onPress={onSubscribe || (() => {})}
          activeOpacity={0.8}
        >
          <Text style={styles.subscribeButtonText}>{t('courseSubscribe')}</Text>
        </TouchableOpacity>
      )}
    </TouchableOpacity>
  );
};

const styles = StyleSheet.create({
  container: {
    width: '100%',
    backgroundColor: theme.colors.surface,
    borderRadius: theme.borderRadius.lg,
    padding: theme.spacing.lg,
    borderWidth: 1,
    borderColor: theme.colors.border,
    ...theme.shadows.md,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    marginBottom: theme.spacing.md,
  },
  badge: {
    fontSize: 16,
    color: theme.colors.primary,
    fontWeight: '700' as '700',
    marginRight: theme.spacing.sm,
  },
  title: {
    flex: 1,
    fontSize: theme.typography.h4.fontSize,
    fontWeight: '700' as '700',
    color: theme.colors.textPrimary,
    lineHeight: 22,
  },
  metadata: {
    marginBottom: theme.spacing.md,
    gap: theme.spacing.xs,
  },
  author: {
    fontSize: theme.typography.bodySmall.fontSize,
    color: theme.colors.textSecondary,
  },
  protectionLabel: {
    fontSize: theme.typography.caption.fontSize,
    color: theme.colors.primary,
  },
  lessonsCount: {
    fontSize: theme.typography.caption.fontSize,
    color: theme.colors.textTertiary,
  },
  progressContainer: {
    height: 5,
    backgroundColor: theme.colors.surfaceSecondary,
    borderRadius: theme.borderRadius.sm,
    overflow: 'hidden',
    marginBottom: theme.spacing.md,
  },
  progressBar: {
    height: '100%',
    borderRadius: theme.borderRadius.sm,
  },
  progressText: {
    fontSize: theme.typography.caption.fontSize,
    color: theme.colors.textTertiary,
  },
  subscribeButton: {
    backgroundColor: theme.colors.primary,
    borderRadius: theme.borderRadius.md,
    paddingVertical: theme.spacing.md,
    alignItems: 'center',
    marginTop: theme.spacing.md,
  },
  subscribeButtonText: {
    fontSize: theme.typography.button.fontSize,
    fontWeight: '600' as '600',
    color: '#000',
  },
});
