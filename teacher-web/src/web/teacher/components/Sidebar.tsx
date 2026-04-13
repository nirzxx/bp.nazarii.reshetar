import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { theme } from 'src/styles/theme';

const navItems = [
  { key: 'courses', label: 'Kurzy', screen: 'TeacherWebCourses' },
  { key: 'quizzes', label: 'Kvízy', screen: 'TeacherWebQuizzes' },
  { key: 'lessons', label: 'Lekcie', screen: 'TeacherWebLessons' },
];

type Props = {
  active: 'courses' | 'quizzes' | 'lessons';
  onNavigate: (screen: string) => void;
};

export const Sidebar: React.FC<Props> = ({ active, onNavigate }) => {
  return (
    <View style={styles.sidebar}>
      <Text style={styles.brand}>Učiteľská administrácia</Text>
      {navItems.map(item => {
        const isActive = item.key === active;
        return (
          <Pressable key={item.key} onPress={() => onNavigate(item.screen)} style={[styles.item, isActive && styles.itemActive]}>
            <Text style={[styles.itemText, isActive && styles.itemTextActive]}>{item.label}</Text>
          </Pressable>
        );
      })}
    </View>
  );
};

const styles = StyleSheet.create({
  sidebar: {
    width: 240,
    backgroundColor: theme.colors.surface,
    paddingVertical: theme.spacing.xl,
    paddingHorizontal: theme.spacing.lg,
    borderRightWidth: 1,
    borderRightColor: theme.colors.border,
    gap: theme.spacing.md,
  },
  brand: {
    ...theme.typography.h3,
    color: theme.colors.textPrimary,
    marginBottom: theme.spacing.xl,
  },
  item: {
    paddingVertical: theme.spacing.md,
    paddingHorizontal: theme.spacing.md,
    borderRadius: theme.borderRadius.md,
  },
  itemActive: {
    backgroundColor: theme.colors.primaryLight,
  },
  itemText: {
    ...theme.typography.body,
    color: theme.colors.text,
  },
  itemTextActive: {
    color: theme.colors.primary,
    fontWeight: '700',
  },
});

export default Sidebar;
