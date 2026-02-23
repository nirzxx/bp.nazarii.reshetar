import React from 'react';
import { View, TextInput, Text, StyleSheet } from 'react-native';
import { Course } from 'src/types/Course';
import { theme } from 'src/styles/theme';

export function CourseForm({
  initial,
  onSubmit,
}: {
  initial?: Partial<Course>;
  onSubmit: (data: Omit<Course, 'id'>, title: string, description: string) => void;
}) {
  const [title, setTitle] = React.useState('');
  const [description, setDescription] = React.useState('');
  const [focusedField, setFocusedField] = React.useState<string | null>(null);

  React.useEffect(() => {
    if (initial) {
      setTitle(initial.title ?? '');
      setDescription(initial.description ?? '');
    }
  }, [initial]);

  React.useEffect(() => {
    // Only notify parent, don't cause re-render loops
    if (onSubmit) {
      onSubmit({ title, description, lessons: initial?.lessons ?? [] }, title, description);
    }
  }, [title, description, onSubmit, initial?.lessons]);

  return (
    <View style={styles.container}>
      <View style={styles.fieldGroup}>
        <Text style={styles.label}>Title</Text>
        <TextInput 
          value={title} 
          onChangeText={setTitle} 
          style={[styles.input, focusedField === 'title' && styles.inputFocused]} 
          placeholder="Enter course title"
          placeholderTextColor={theme.colors.textTertiary}
          onFocus={() => setFocusedField('title')}
          onBlur={() => setFocusedField(null)}
        />
      </View>
      <View style={styles.fieldGroup}>
        <Text style={styles.label}>Description</Text>
        <TextInput
          value={description}
          onChangeText={setDescription}
          style={[styles.input, styles.inputMultiline, focusedField === 'description' && styles.inputFocused]}
          multiline
          numberOfLines={4}
          placeholder="Enter course description"
          placeholderTextColor={theme.colors.textTertiary}
          textAlignVertical="top"
          onFocus={() => setFocusedField('description')}
          onBlur={() => setFocusedField(null)}
        />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    gap: theme.spacing.xl,
  },
  fieldGroup: {
    gap: theme.spacing.sm,
  },
  label: {
    ...theme.typography.label,
    color: theme.colors.text,
  },
  input: {
    ...theme.typography.body,
    backgroundColor: theme.colors.surface,
    borderWidth: 1,
    borderColor: theme.colors.border,
    borderRadius: theme.borderRadius.md,
    paddingHorizontal: theme.spacing.lg,
    paddingVertical: theme.spacing.md,
    color: theme.colors.text,
    ...theme.shadows.sm,
  },
  inputFocused: {
    borderColor: theme.colors.primary,
    borderWidth: 2,
    ...theme.shadows.md,
  },
  inputMultiline: {
    minHeight: 120,
    paddingTop: theme.spacing.md,
  },
});
