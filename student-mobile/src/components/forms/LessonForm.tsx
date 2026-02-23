import React from 'react';
import { Box, Button, Stack, TextField } from '@mui/material';
import { LessonPayload } from 'src/services/api';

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

  const handleChange = (field: keyof LessonFormValues) => (event: React.ChangeEvent<HTMLInputElement>) => {
    setValues((prev) => ({ ...prev, [field]: event.target.value }));
  };

  const handleSubmit = (event: React.FormEvent) => {
    event.preventDefault();
    if (!values.title.trim()) {
      alert('Please enter lesson title');
      return;
    }
    onSubmit({ ...values, title: values.title.trim() });
  };

  return (
    <Box component="form" onSubmit={handleSubmit} noValidate>
      <Stack spacing={2}>
        <TextField
          label="Lesson Title"
          value={values.title}
          onChange={handleChange('title')}
          required
          inputProps={{ maxLength: 160 }}
          variant="outlined"
        />
        <TextField
          label="Content"
          value={values.content || ''}
          onChange={handleChange('content')}
          multiline
          minRows={4}
          variant="outlined"
        />
        <TextField
          label="Attachment URL (optional)"
          value={values.attachment_url || ''}
          onChange={handleChange('attachment_url')}
          placeholder="https://example.com/file.pdf"
          variant="outlined"
        />
        <Stack direction="row" spacing={1}>
          <Button type="submit" variant="contained" disabled={loading}>
            {loading ? 'Saving...' : submitLabel}
          </Button>
          {onCancel && (
            <Button variant="outlined" onClick={onCancel}>
              Cancel
            </Button>
          )}
        </Stack>
      </Stack>
    </Box>
  );
};
            onChange={handleChange('content')}
            multiline
            minRows={4}
          />
        )}

        {values.type === 'video' && (
          <TextField
            label="Video URL"
            value={values.videoUrl || ''}
            onChange={handleChange('videoUrl')}
            placeholder="https://..."
          />
        )}

        {values.type === 'quiz' && (
          <TextField
            label="Quiz ID"
            value={values.quizId ? String(values.quizId) : ''}
            onChange={handleChange('quizId')}
            placeholder="Numeric quiz id"
          />
        )}

        <Stack direction="row" justifyContent="flex-end" spacing={1}>
          {onCancel && (
            <Button variant="outlined" onClick={onCancel} disabled={loading}>
              Cancel
            </Button>
          )}
          <Button type="submit" variant="contained" disabled={loading || !values.title.trim()}>
            {submitLabel}
          </Button>
        </Stack>
      </Stack>
    </Box>
  );
};

export default LessonForm;
