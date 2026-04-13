import React from 'react';
import { Modal, View, Text, TouchableOpacity, TextInput, StyleSheet, Platform, ActivityIndicator } from 'react-native';
import { theme } from 'src/styles/theme';

type Props = {
  value: string;
  onSave: (nextValue: string) => Promise<void> | void;
  title?: string;
  placeholder?: string;
  buttonLabel?: string;
  disabled?: boolean;
};

/**
 * Full-screen text editor without inline preview.
 * Tap the button to open a modal, edit text, Save or Cancel.
 */
export function FullScreenTextEditor({
  value,
  onSave,
  title = 'Upraviť text',
  placeholder = 'Zadajte text...\n',
  buttonLabel = 'Upraviť text',
  disabled,
}: Props) {
  const [visible, setVisible] = React.useState(false);
  const [draft, setDraft] = React.useState(value);
  const [saving, setSaving] = React.useState(false);

  React.useEffect(() => {
    if (!visible) setDraft(value);
  }, [value, visible]);

  const close = () => {
    setVisible(false);
    setDraft(value);
  };

  const handleSave = async () => {
    if (saving) return;
    try {
      setSaving(true);
      await onSave(draft);
      setVisible(false);
    } finally {
      setSaving(false);
    }
  };

  return (
    <>
      <TouchableOpacity
        style={[styles.triggerBtn, disabled && styles.triggerDisabled]}
        onPress={() => setVisible(true)}
        disabled={disabled}
        activeOpacity={0.85}
      >
        <Text style={styles.triggerText}>{buttonLabel}</Text>
      </TouchableOpacity>

      <Modal
        visible={visible}
        animationType="none"
        presentationStyle="fullScreen"
        onRequestClose={close}
      >
        <View style={styles.modalRoot}>
          <View style={styles.header}>
            <Text style={styles.headerTitle}>{title}</Text>
            <View style={styles.headerActions}>
              <TouchableOpacity style={[styles.headerBtn, styles.ghostBtn]} onPress={close} disabled={saving}>
                <Text style={[styles.headerBtnText, styles.ghostBtnText]}>Zrušiť</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={[styles.headerBtn, styles.primaryBtn, saving && styles.headerBtnDisabled]}
                onPress={handleSave}
                disabled={saving}
              >
                {saving ? <ActivityIndicator size="small" color="#fff" /> : <Text style={styles.primaryBtnText}>Uložiť</Text>}
              </TouchableOpacity>
            </View>
          </View>

          <View style={styles.body}>
            <TextInput
              style={styles.textInput}
              value={draft}
              onChangeText={setDraft}
              placeholder={placeholder}
              placeholderTextColor={theme.colors.textTertiary}
              multiline
              autoFocus
              textAlignVertical="top"
            />
          </View>
        </View>
      </Modal>
    </>
  );
}

const styles = StyleSheet.create({
  triggerBtn: {
    backgroundColor: theme.colors.primary,
    borderRadius: theme.borderRadius.md,
    paddingVertical: theme.spacing.md,
    paddingHorizontal: theme.spacing.lg,
    alignItems: 'center',
    justifyContent: 'center',
    ...theme.shadows.sm,
  },
  triggerText: {
    ...theme.typography.button,
    color: '#fff',
  },
  triggerDisabled: {
    opacity: 0.6,
  },
  modalRoot: {
    flex: 1,
    backgroundColor: theme.colors.background,
  },
  header: {
    paddingHorizontal: theme.spacing.xl,
    paddingVertical: theme.spacing.lg,
    backgroundColor: theme.colors.surface,
    borderBottomWidth: 1,
    borderBottomColor: theme.colors.border,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  headerTitle: {
    ...theme.typography.h3,
    color: theme.colors.text,
    flex: 1,
  },
  headerActions: {
    flexDirection: 'row',
    gap: theme.spacing.sm,
    marginLeft: theme.spacing.md,
  },
  headerBtn: {
    paddingVertical: theme.spacing.sm,
    paddingHorizontal: theme.spacing.lg,
    borderRadius: theme.borderRadius.md,
    minWidth: 96,
    alignItems: 'center',
  },
  headerBtnDisabled: {
    opacity: 0.6,
  },
  ghostBtn: {
    borderWidth: 1,
    borderColor: theme.colors.border,
    backgroundColor: theme.colors.surface,
  },
  ghostBtnText: {
    color: theme.colors.text,
    fontWeight: '600',
  },
  primaryBtn: {
    backgroundColor: theme.colors.primary,
  },
  primaryBtnText: {
    color: '#fff',
    fontWeight: '700',
  },
  headerBtnText: {
    ...theme.typography.button,
  },
  body: {
    flex: 1,
    paddingHorizontal: theme.spacing.xl,
    paddingVertical: theme.spacing.lg,
  },
  textInput: {
    ...theme.typography.body,
    color: theme.colors.text,
    backgroundColor: theme.colors.surface,
    borderRadius: theme.borderRadius.lg,
    borderWidth: 1,
    borderColor: theme.colors.border,
    padding: theme.spacing.lg,
    minHeight: 320,
    flex: 1,
  },
});
