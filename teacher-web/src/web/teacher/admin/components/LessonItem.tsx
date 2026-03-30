import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { theme } from 'src/styles/theme';

export type LessonItemData = {
  id: string | number;
  title: string;
  content?: string | null;
  attachment_url?: string | null;
  quizId?: number | null;
};

type Props = {
  lesson: LessonItemData;
  index: number;
  isLast?: boolean;
  onEditLesson: (lesson: LessonItemData) => void;
  onDeleteLesson: (lesson: LessonItemData) => void;
};

const LessonItem: React.FC<Props> = ({ lesson, index, isLast, onEditLesson, onDeleteLesson }) => {
  const [isHovered, setIsHovered] = React.useState(false);

  const stopAndRun = (event: any, action: () => void) => {
    event?.stopPropagation?.();
    action();
  };
  
  return (
    <Pressable
      style={({ pressed }) => [
        styles.row,
        !isLast && styles.rowDivider,
        isHovered && styles.rowHover,
        pressed && styles.rowPressed,
      ]}
      onHoverIn={() => setIsHovered(true)}
      onHoverOut={() => setIsHovered(false)}
      onPress={() => onEditLesson(lesson)}
    >
      <View style={styles.left}>
        <Text style={styles.indexText}>{index}</Text>
        <Text style={styles.title} numberOfLines={1}>{lesson.title}</Text>
      </View>
      <View style={styles.right}>
        <View style={styles.actions}>
          <Pressable style={styles.iconAction} onPress={(event) => stopAndRun(event, () => onDeleteLesson(lesson))}>
            <Ionicons name="trash-outline" size={18} color={theme.colors.error} />
          </Pressable>
        </View>
      </View>
    </Pressable>
  );
};

const styles = StyleSheet.create({
  row: {
    minHeight: 68,
    paddingHorizontal: theme.spacing.lg,
    paddingVertical: theme.spacing.md,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: theme.spacing.md,
    backgroundColor: 'transparent',
  },
  rowHover: {
    backgroundColor: theme.colors.surfaceSecondary,
  },
  rowPressed: {
    opacity: 0.8,
  },
  rowDivider: {
    borderBottomWidth: 1,
    borderBottomColor: theme.colors.border,
  },
  left: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
    gap: theme.spacing.md,
  },
  right: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: theme.spacing.sm,
  },
  indexText: {
    ...theme.typography.bodySmall,
    width: 28,
    color: theme.colors.textSecondary,
    fontWeight: '600',
  },
  title: {
    ...theme.typography.h4,
    color: theme.colors.textPrimary,
    fontWeight: '700',
  },
  actions: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  iconAction: {
    width: 32,
    height: 32,
    alignItems: 'center',
    justifyContent: 'center',
  },
});

export default LessonItem;
