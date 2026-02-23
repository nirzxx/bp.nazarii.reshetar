import React from 'react';
import { Pressable, StyleSheet, Text, TextInput, View } from 'react-native';
import { theme } from 'src/styles/theme';

type CourseOption = { id: string | number; title: string };

export type QuizPayload = {
  courseId: string | number | null;
  title: string;
};

type Props = {
  courses: CourseOption[];
  initial?: QuizPayload;
  onSubmit: (payload: QuizPayload) => Promise<void> | void;
  submitting?: boolean;
  submitLabel?: string;
};

export const QuizForm: React.FC<Props> = ({ courses, initial, onSubmit, submitting, submitLabel }) => {
  const [courseId, setCourseId] = React.useState<string | number | null>(initial?.courseId || (courses[0]?.id ?? null));
  const [title, setTitle] = React.useState(initial?.title || '');

  React.useEffect(() => {
    setCourseId(initial?.courseId ?? (courses[0]?.id ?? null));
    setTitle(initial?.title || '');
  }, [initial, courses]);

  const handleSubmit = async () => {
    await onSubmit({ courseId, title });
  };

  return (
    <View style={styles.form}>
      <Text style={styles.heading}>{submitLabel || 'Create Quiz'}</Text>
      <Text style={styles.label}>Course</Text>
      <View style={styles.coursePicker}>
        {courses.map(course => {
          const isActive = course.id === courseId;
          return (
            <Pressable key={course.id} onPress={() => setCourseId(course.id)} style={[styles.courseChip, isActive && styles.courseChipActive]}>
              <Text style={[styles.courseChipText, isActive && styles.courseChipTextActive]} numberOfLines={1}>
                {course.title}
              </Text>
            </Pressable>
          );
        })}
        {courses.length === 0 && <Text style={styles.noCourses}>Add a course first.</Text>}
      </View>

      <Text style={styles.label}>Quiz Title</Text>
      <TextInput
        value={title}
        onChangeText={setTitle}
        placeholder="Quiz title"
        style={styles.input}
        placeholderTextColor={theme.colors.textTertiary}
      />

      <Pressable style={[styles.button, submitting && styles.buttonDisabled]} onPress={handleSubmit} disabled={submitting || !courseId}>
        <Text style={styles.buttonText}>{submitting ? 'Saving...' : submitLabel || 'Save'}</Text>
      </Pressable>
    </View>
  );
};

const styles = StyleSheet.create({
  form: {
    backgroundColor: theme.colors.surface,
    borderWidth: 1,
    borderColor: theme.colors.border,
    borderRadius: theme.borderRadius.lg,
    padding: theme.spacing.xl,
    gap: theme.spacing.md,
  },
  heading: {
    ...theme.typography.h4,
    color: theme.colors.textPrimary,
  },
  label: {
    ...theme.typography.label,
    color: theme.colors.textSecondary,
  },
  coursePicker: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: theme.spacing.sm,
  },
  courseChip: {
    paddingHorizontal: theme.spacing.md,
    paddingVertical: theme.spacing.sm,
    borderRadius: theme.borderRadius.round,
    borderWidth: 1,
    borderColor: theme.colors.border,
    backgroundColor: theme.colors.backgroundSecondary,
    maxWidth: '100%',
  },
  courseChipActive: {
    borderColor: theme.colors.primary,
    backgroundColor: theme.colors.primaryLight,
  },
  courseChipText: {
    ...theme.typography.caption,
    color: theme.colors.text,
  },
  courseChipTextActive: {
    color: theme.colors.primary,
    fontWeight: '700',
  },
  noCourses: {
    ...theme.typography.body,
    color: theme.colors.textSecondary,
  },
  input: {
    borderWidth: 1,
    borderColor: theme.colors.border,
    borderRadius: theme.borderRadius.md,
    padding: theme.spacing.md,
    color: theme.colors.text,
    backgroundColor: theme.colors.backgroundSecondary,
  },
  button: {
    backgroundColor: theme.colors.primary,
    paddingVertical: theme.spacing.md,
    borderRadius: theme.borderRadius.md,
    alignItems: 'center',
  },
  buttonDisabled: {
    opacity: 0.7,
  },
  buttonText: {
    ...theme.typography.button,
    color: '#000',
  },
});

export default QuizForm;
