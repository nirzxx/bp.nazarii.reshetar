import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { theme } from 'src/styles/theme';
import { useThemeMode } from 'src/styles/ThemeProvider';
import { useAuth } from 'src/store/AuthContext';

type Props = {
  title?: string;
  onLogout: () => void;
};

export const TopBar: React.FC<Props> = ({ title, onLogout }) => {
  const { mode, setMode } = useThemeMode();
  const { fullName, email } = useAuth();
  const isDark = mode === 'dark';

  return (
    <View style={styles.bar}>
      <Text style={styles.title}>{title || 'Teacher Panel'}</Text>
      <View style={styles.actions}>
        <Text style={styles.user}>{fullName || email || 'Teacher'}</Text>
        <Pressable style={styles.toggle} onPress={() => setMode(isDark ? 'light' : 'dark')}>
          <Text style={styles.toggleText}>{isDark ? 'Light' : 'Dark'}</Text>
        </Pressable>
        <Pressable style={styles.logout} onPress={onLogout}>
          <Text style={styles.logoutText}>Logout</Text>
        </Pressable>
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  bar: {
    height: 64,
    paddingHorizontal: theme.spacing.xl,
    borderBottomWidth: 1,
    borderBottomColor: theme.colors.border,
    backgroundColor: theme.colors.surface,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  title: {
    ...theme.typography.h3,
    color: theme.colors.textPrimary,
  },
  actions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: theme.spacing.md,
  },
  user: {
    ...theme.typography.body,
    color: theme.colors.textSecondary,
  },
  toggle: {
    paddingHorizontal: theme.spacing.md,
    paddingVertical: theme.spacing.sm,
    borderRadius: theme.borderRadius.md,
    backgroundColor: theme.colors.backgroundSecondary,
    borderWidth: 1,
    borderColor: theme.colors.border,
  },
  toggleText: {
    ...theme.typography.label,
    color: theme.colors.text,
  },
  logout: {
    paddingHorizontal: theme.spacing.md,
    paddingVertical: theme.spacing.sm,
    borderRadius: theme.borderRadius.md,
    backgroundColor: theme.colors.primary,
  },
  logoutText: {
    ...theme.typography.label,
    color: '#000',
  },
});

export default TopBar;
