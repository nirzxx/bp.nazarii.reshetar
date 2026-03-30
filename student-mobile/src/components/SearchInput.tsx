import React, { useRef, useState } from 'react';
import { View, Text, StyleSheet, TextInput, TouchableOpacity, StyleProp, ViewStyle } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { theme } from 'src/styles/theme';

type SearchInputProps = {
  placeholder?: string;
  value: string;
  onChangeText: (text: string) => void;
  onFilterPress?: () => void;
  allowClear?: boolean;
  style?: StyleProp<ViewStyle>;
};

export const SearchInput: React.FC<SearchInputProps> = ({
  placeholder = 'Search courses, teachers, topics',
  value,
  onChangeText,
  onFilterPress,
  allowClear = true,
  style,
}) => {
  const [focused, setFocused] = useState(false);
  const inputRef = useRef<TextInput | null>(null);

  return (
    <View style={[styles.container, style]}>
      <View style={[styles.inputWrapper, focused && styles.inputWrapperFocused]}>
        <Ionicons 
          name="search" 
          size={20} 
          color={theme.colors.textSecondary}
          style={styles.searchIcon}
        />
        <TextInput
          ref={inputRef}
          style={[styles.input, focused && styles.inputFocused]}
          placeholder={placeholder}
          placeholderTextColor={theme.colors.textTertiary}
          value={value}
          onChangeText={onChangeText}
          onFocus={() => setFocused(true)}
          onBlur={() => setFocused(false)}
          autoCapitalize="none"
          underlineColorAndroid="transparent"
        />
        {allowClear && !!value && (
          <TouchableOpacity
            style={styles.clearButton}
            onPress={() => {
              onChangeText('');
              inputRef.current?.focus();
            }}
            hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
          >
            <Text style={styles.clearText}>✕</Text>
          </TouchableOpacity>
        )}
      </View>
      {onFilterPress && (
        <TouchableOpacity style={styles.filterButton} onPress={onFilterPress}>
          <Text style={styles.filterIcon}>⚙️</Text>
        </TouchableOpacity>
      )}
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    alignItems: 'center',
    marginHorizontal: theme.spacing.lg,
    marginTop: theme.spacing.lg,
    marginBottom: theme.spacing.md,
  },
  inputWrapper: {
    flex: 1,
    position: 'relative',
    height: 50,
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: theme.colors.surface,
    borderRadius: theme.borderRadius.round,
    paddingHorizontal: theme.spacing.lg,
    ...theme.shadows.md,
  },
  inputWrapperFocused: {
    backgroundColor: theme.colors.surface,
  },
  searchIcon: {
    marginRight: theme.spacing.md,
  },
  input: {
    flex: 1,
    color: theme.colors.textPrimary,
    fontSize: theme.typography.body.fontSize,
    padding: 0,
    borderWidth: 0,
    outlineWidth: 0,
  },
  inputFocused: {
    color: theme.colors.textPrimary,
  },
  clearButton: {
    marginLeft: theme.spacing.sm,
  },
  clearText: {
    color: theme.colors.textSecondary,
    fontSize: 18,
    fontWeight: '600',
  },
  filterButton: {
    marginLeft: theme.spacing.md,
    backgroundColor: theme.colors.surface,
    borderRadius: theme.borderRadius.round,
    padding: theme.spacing.md,
    borderWidth: 1,
    borderColor: theme.colors.border,
  },
  filterIcon: {
    fontSize: 20,
  },
});
