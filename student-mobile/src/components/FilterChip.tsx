import React from 'react';
import { TouchableOpacity, Text, StyleSheet, GestureResponderEvent } from 'react-native';
import { theme } from 'src/styles/theme';

type FilterChipProps = {
  label: string;
  active?: boolean;
  onPress: (event: GestureResponderEvent) => void;
};

export const FilterChip: React.FC<FilterChipProps> = ({ label, active = false, onPress }) => {
  return (
    <TouchableOpacity
      onPress={onPress}
      activeOpacity={0.85}
      style={[styles.chip, active && styles.chipActive]}
    >
      <Text style={[styles.chipText, active && styles.chipTextActive]}>{label}</Text>
    </TouchableOpacity>
  );
};

const styles = StyleSheet.create({
  chip: {
    borderWidth: 1,
    borderColor: theme.colors.border,
    borderRadius: theme.borderRadius.round,
    paddingHorizontal: theme.spacing.lg,
    paddingVertical: theme.spacing.sm,
    backgroundColor: theme.colors.surface,
  },
  chipActive: {
    backgroundColor: theme.colors.primary,
    borderColor: theme.colors.primary,
    ...theme.shadows.sm,
  },
  chipText: {
    fontSize: theme.typography.caption.fontSize,
    fontWeight: '600' as '600',
    color: theme.colors.textSecondary,
  },
  chipTextActive: {
    color: '#000',
  },
});
