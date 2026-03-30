import React from 'react';
import { View, TextInput, Text, Pressable, StyleSheet } from 'react-native';

export type LessonFormValues = {
  title: string;
  content: string;
  attachment_url?: string | null;
};

type Props = {
  initial?: LessonFormValues;
  submitLabel?: string;
  loading?: boolean;
  onSubmit: (values: LessonFormValues) => void;
  onCancel?: () => void;
};

export const LessonForm: React.FC<Props> = ({
  initial,
  submitLabel = 'Save Lesson',
  loading,
  onSubmit,
  onCancel,
}) => {
  const [values, setValues] = React.useState<LessonFormValues>({
    title: initial?.title || '',
    content: initial?.content || '',
    attachment_url: initial?.attachment_url || null,
  });

  const handleChange = (field: keyof LessonFormValues) => (value: string) => {
    setValues((prev) => ({ ...prev, [field]: value }));
  };

  const handleSubmit = () => {
    if (!values.title.trim()) {
      alert('Please enter lesson title');
      return;
    }
    onSubmit({ ...values, title: values.title.trim() });
  };

  return (
    <View style={styles.container}>
      <Text style={styles.label}>Lesson Title</Text>
      <TextInput
        value={values.title}
        onChangeText={handleChange('title')}
        maxLength={160}
        style={styles.input}
      />

      <Text style={styles.label}>Content</Text>
      <TextInput
        value={values.content || ''}
        onChangeText={handleChange('content')}
        multiline
        style={[styles.input, styles.multiline]}
      />

      <Text style={styles.label}>Attachment URL (optional)</Text>
      <TextInput
        value={values.attachment_url || ''}
        onChangeText={handleChange('attachment_url')}
        placeholder="https://example.com/file.pdf"
        style={styles.input}
      />

      <View style={styles.actions}>
        <Pressable style={[styles.button, loading && styles.buttonDisabled]} onPress={handleSubmit} disabled={loading}>
          <Text style={styles.buttonText}>{loading ? 'Saving...' : submitLabel}</Text>
        </Pressable>
        {onCancel && (
          <Pressable style={[styles.button, styles.secondaryButton]} onPress={onCancel}>
            <Text style={styles.secondaryButtonText}>Cancel</Text>
          </Pressable>
        )}
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    gap: 8,
  },
  label: {
    fontSize: 13,
    fontWeight: '600',
  },
  input: {
    borderWidth: 1,
    borderColor: '#ddd',
    borderRadius: 8,
    padding: 10,
    fontSize: 14,
  },
  multiline: {
    minHeight: 120,
    textAlignVertical: 'top',
  },
  actions: {
    flexDirection: 'row',
    gap: 8,
    marginTop: 8,
  },
  button: {
    backgroundColor: '#007AFF',
    borderRadius: 8,
    paddingHorizontal: 12,
    paddingVertical: 10,
  },
  buttonDisabled: {
    opacity: 0.6,
  },
  buttonText: {
    color: '#fff',
    fontWeight: '600',
  },
  secondaryButton: {
    backgroundColor: '#EEF2FF',
  },
  secondaryButtonText: {
    color: '#1f2937',
    fontWeight: '600',
  },
});

export default LessonForm;
