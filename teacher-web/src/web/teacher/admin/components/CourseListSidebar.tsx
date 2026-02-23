import React from 'react';
import { ActivityIndicator, FlatList, Pressable, StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { Course } from 'src/types/Course';
import { theme } from 'src/styles/theme';

type Props = {
  courses: Course[];
  selectedId: string | number | null;
  loading?: boolean;
  onSelect: (id: string | number) => void;
  onAdd: () => void;
  onRefresh?: () => void;
};

const CourseListSidebar: React.FC<Props> = ({ courses, selectedId, loading, onSelect, onAdd, onRefresh }) => {
  const renderItem = ({ item }: { item: Course }) => {
    const isActive = item.id === selectedId;
    return (
      <Pressable onPress={() => onSelect(item.id)} style={[styles.item, isActive && styles.itemActive]}>
        <Text style={[styles.itemTitle, isActive && styles.itemTitleActive]} numberOfLines={2}>{item.title}</Text>
        <Text style={styles.itemSubtitle} numberOfLines={1}>{item.description}</Text>
      </Pressable>
    );
  };

  return (
    <View style={styles.sidebar}>
      <View style={styles.headerRow}>
        <Text style={styles.heading}>Courses</Text>
        {onRefresh && (
          <Pressable style={styles.iconBtn} onPress={onRefresh}>
            <Ionicons name="reload" size={18} color={theme.colors.textSecondary} />
          </Pressable>
        )}
      </View>
      {loading ? (
        <View style={styles.loading}>
          <ActivityIndicator color={theme.colors.primary} />
        </View>
      ) : (
        <FlatList
          data={courses}
          keyExtractor={(c) => `${c.id}`}
          renderItem={renderItem}
          ItemSeparatorComponent={() => <View style={styles.separator} />}
        />
      )}
      <Pressable style={styles.addBtn} onPress={onAdd}>
        <Text style={styles.addBtnText}>+ Create Course</Text>
      </Pressable>
    </View>
  );
};

const styles = StyleSheet.create({
  sidebar: {
    width: 280,
    backgroundColor: theme.colors.surface,
    borderRightWidth: 1,
    borderRightColor: theme.colors.border,
    padding: theme.spacing.lg,
    gap: theme.spacing.md,
  },
  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  heading: {
    ...theme.typography.h4,
    color: theme.colors.textPrimary,
  },
  iconBtn: {
    width: 28,
    height: 28,
    alignItems: 'center',
    justifyContent: 'center',
  },
  item: {
    paddingVertical: theme.spacing.sm,
    paddingHorizontal: theme.spacing.md,
    borderRadius: 4,
    borderWidth: 1,
    borderColor: theme.colors.border,
    backgroundColor: theme.colors.backgroundSecondary,
    gap: theme.spacing.xs,
  },
  itemActive: {
    borderColor: theme.colors.primary,
    backgroundColor: theme.colors.surface,
  },
  itemTitle: {
    ...theme.typography.body,
    color: theme.colors.text,
    fontWeight: '600',
  },
  itemTitleActive: {
    color: theme.colors.primary,
  },
  itemSubtitle: {
    ...theme.typography.caption,
    color: theme.colors.textSecondary,
  },
  separator: {
    height: theme.spacing.sm,
  },
  addBtn: {
    marginTop: 'auto',
    paddingVertical: theme.spacing.md,
    borderRadius: 4,
    backgroundColor: theme.colors.primary,
    alignItems: 'center',
  },
  addBtnText: {
    ...theme.typography.button,
    color: '#000',
  },
  loading: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
});

export default CourseListSidebar;
