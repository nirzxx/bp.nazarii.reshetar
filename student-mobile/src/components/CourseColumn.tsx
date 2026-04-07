import React from 'react';
import { View, StyleSheet, Text, useWindowDimensions } from 'react-native';
import { theme } from 'src/styles/theme';
import { HorizontalCourseCard } from 'src/components/HorizontalCourseCard';

export type CourseColumnItem = {
  id: string;
  title: string;
  progress?: number;
  author?: string;
  lessonsCount?: number;
  isPasswordProtected?: boolean;
  status?: 'not-started' | 'in-progress' | 'completed';
  showSubscribe?: boolean;
};

type CourseColumnProps = {
  teacherName: string;
  courses: CourseColumnItem[];
  onCoursePress: (courseId: string) => void;
  onSubscribe?: (courseId: string) => void;
};

export const CourseColumn: React.FC<CourseColumnProps> = ({
  teacherName,
  courses,
  onCoursePress,
  onSubscribe,
}) => {
  const { width } = useWindowDimensions();
  const columnWidth = width - theme.spacing.lg * 2;

  return (
    <View style={[styles.column, { width: columnWidth }]}>
      <View style={styles.teacherHeader}>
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
            isPasswordProtected={course.isPasswordProtected}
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

const styles = StyleSheet.create({
  column: {
    marginRight: theme.spacing.lg,
  },
  teacherHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: theme.spacing.md,
    paddingHorizontal: theme.spacing.md,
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
