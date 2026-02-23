import React from 'react';
import { View, StyleSheet, Dimensions, Text } from 'react-native';
import { theme } from 'src/styles/theme';
import { HorizontalCourseCard } from 'src/components/HorizontalCourseCard';

export type CourseColumnItem = {
  id: string;
  title: string;
  progress?: number;
  author?: string;
  lessonsCount?: number;
  status?: 'not-started' | 'in-progress' | 'completed';
  showSubscribe?: boolean;
};

type CourseColumnProps = {
  teacherName: string;
  teacherAvatar?: string;
  courses: CourseColumnItem[];
  onCoursePress: (courseId: string) => void;
  onSubscribe?: (courseId: string) => void;
};

export const CourseColumn: React.FC<CourseColumnProps> = ({
  teacherName,
  teacherAvatar,
  courses,
  onCoursePress,
  onSubscribe,
}) => {
  return (
    <View style={styles.column}>
      <View style={styles.teacherHeader}>
        <View style={styles.avatar}>
          <Text style={styles.avatarText}>
            {teacherAvatar ? teacherAvatar : teacherName.charAt(0)}
          </Text>
        </View>
        <Text style={styles.teacherName} numberOfLines={1}>
          {teacherName}
        </Text>
      </View>

      {courses.map(course => (
        <View key={course.id} style={styles.cardWrapper}>
          <HorizontalCourseCard
            title={course.title}
            progress={course.progress}
            author={course.author}
            lessonsCount={course.lessonsCount}
            status={course.status}
            showSubscribe={course.showSubscribe}
            onPress={() => onCoursePress(course.id)}
            onSubscribe={() => onSubscribe?.(course.id)}
          />
        </View>
      ))}
    </View>
  );
};

const { width } = Dimensions.get('window');
const columnWidth = width * 0.85; // 85% of screen width for column

const styles = StyleSheet.create({
  column: {
    width: columnWidth,
    marginRight: theme.spacing.lg,
  },
  teacherHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: theme.spacing.md,
    paddingHorizontal: theme.spacing.md,
  },
  avatar: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: theme.colors.surface,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: theme.spacing.sm,
    borderWidth: 1,
    borderColor: theme.colors.border,
  },
  avatarText: {
    color: theme.colors.textPrimary,
    fontWeight: '700' as '700',
  },
  teacherName: {
    flex: 1,
    color: theme.colors.textPrimary,
    fontSize: theme.typography.body.fontSize,
    fontWeight: '600' as '600',
  },
  cardWrapper: {
    marginBottom: theme.spacing.lg,
  },
});
