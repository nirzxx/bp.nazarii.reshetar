import React from 'react';
import { Pressable, StyleSheet, Text, TextInput, View } from 'react-native';
import { theme } from 'src/styles/theme';

export type CoursePayload = {
  title: string;
  description: string;
};

type Props = {
  initial?: CoursePayload;
  onSubmit: (payload: CoursePayload) => Promise<void> | void;
  submitting?: boolean;
  submitLabel?: string;
};

export const CourseForm: React.FC<Props> = ({ initial, onSubmit, submitting, submitLabel }) => {
  const [title, setTitle] = React.useState(initial?.title || '');
  const [description, setDescription] = React.useState(initial?.description || '');

  React.useEffect(() => {
    setTitle(initial?.title || '');
    setDescription(initial?.description || '');
  }, [initial]);

  const handleSubmit = async () => {
    await onSubmit({ title, description });
  };

  return (
    <View style={styles.form}>
      <Text style={styles.heading}>{submitLabel || 'Create Course'}</Text>
      <TextInput
        value={title}
        onChangeText={setTitle}
        placeholder="Title"
        style={styles.input}
        placeholderTextColor={theme.colors.textTertiary}
      />
      <TextInput
        value={description}
        onChangeText={setDescription}
        placeholder="Description"
        style={[styles.input, styles.multiline]}
        placeholderTextColor={theme.colors.textTertiary}
        multiline
      />
      <Pressable style={[styles.button, submitting && styles.buttonDisabled]} onPress={handleSubmit} disabled={submitting}>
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
  input: {
    borderWidth: 1,
    borderColor: theme.colors.border,
    borderRadius: theme.borderRadius.md,
    padding: theme.spacing.md,
    color: theme.colors.text,
    backgroundColor: theme.colors.backgroundSecondary,
  },
  multiline: {
    minHeight: 80,
    textAlignVertical: 'top',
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

export default CourseForm;
