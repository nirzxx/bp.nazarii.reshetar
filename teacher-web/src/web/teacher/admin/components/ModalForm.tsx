import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { theme } from 'src/styles/theme';

export type ModalFormProps = {
  visible: boolean;
  title: string;
  children: React.ReactNode;
  submitting?: boolean;
  submitLabel?: string;
  onSubmit: () => void;
  onClose: () => void;
};

const ModalForm: React.FC<ModalFormProps> = ({ visible, title, children, submitting, submitLabel, onSubmit, onClose }) => {
  if (!visible) return null;

  return (
    <View style={styles.overlay}>
      <View style={styles.card}>
        <Text style={styles.title}>{title}</Text>
        <View style={styles.body}>{children}</View>
        <View style={styles.actions}>
          <Pressable style={[styles.button, styles.ghost]} onPress={onClose}>
            <Text style={styles.ghostText}>Zrušiť</Text>
          </Pressable>
          <Pressable style={[styles.button, submitting && styles.disabled]} onPress={onSubmit} disabled={submitting}>
            <Text style={styles.buttonText}>{submitting ? 'Ukladá sa...' : submitLabel || 'Uložiť'}</Text>
          </Pressable>
        </View>
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  overlay: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: theme.colors.overlay,
    alignItems: 'center',
    justifyContent: 'center',
    padding: theme.spacing.xl,
    zIndex: 50,
  },
  card: {
    width: 520,
    maxWidth: '100%',
    backgroundColor: theme.colors.surface,
    borderRadius: theme.borderRadius.lg,
    borderWidth: 1,
    borderColor: theme.colors.border,
    padding: theme.spacing.xl,
    gap: theme.spacing.lg,
  },
  title: {
    ...theme.typography.h3,
    color: theme.colors.textPrimary,
  },
  body: {
    gap: theme.spacing.md,
  },
  actions: {
    flexDirection: 'row',
    justifyContent: 'flex-end',
    gap: theme.spacing.md,
  },
  button: {
    paddingHorizontal: theme.spacing.lg,
    paddingVertical: theme.spacing.md,
    borderRadius: theme.borderRadius.md,
    backgroundColor: theme.colors.primary,
  },
  disabled: {
    opacity: 0.7,
  },
  buttonText: {
    ...theme.typography.button,
    color: '#000',
  },
  ghost: {
    backgroundColor: 'transparent',
    borderWidth: 1,
    borderColor: theme.colors.border,
  },
  ghostText: {
    ...theme.typography.button,
    color: theme.colors.text,
  },
});

export default ModalForm;
