import React from 'react';
import { View, Text, StyleSheet, Pressable } from 'react-native';
import { theme } from 'src/styles/theme';

export type Column<T> = {
  key: keyof T | string;
  label: string;
  render?: (item: T) => React.ReactNode;
  flex?: number;
};

type Props<T> = {
  data: T[];
  columns: Column<T>[];
  loading?: boolean;
  emptyText?: string;
  onEdit?: (item: T) => void;
  onDelete?: (item: T) => void;
};

export function DataTable<T>({ data, columns, loading, emptyText, onEdit, onDelete }: Props<T>) {
  return (
    <View style={styles.table}>
      <View style={styles.headRow}>
        {columns.map(col => (
          <Text key={col.key as string} style={[styles.headCell, { flex: col.flex || 1 }]}>{col.label}</Text>
        ))}
        {(onEdit || onDelete) && <Text style={[styles.headCell, styles.actionsHead]}>Actions</Text>}
      </View>

      {loading && (
        <Text style={styles.loading}>Loading...</Text>
      )}

      {!loading && data.map((item, idx) => (
        <View key={(item as any).id || idx} style={styles.row}>
          {columns.map(col => (
            <View key={col.key as string} style={{ flex: col.flex || 1 }}>
              {col.render ? col.render(item) : (
                <Text style={styles.cellText}>{String((item as any)[col.key])}</Text>
              )}
            </View>
          ))}
          {(onEdit || onDelete) && (
            <View style={styles.actions}>
              {onEdit && (
                <Pressable style={styles.actionBtn} onPress={() => onEdit(item)}>
                  <Text style={styles.actionText}>Edit</Text>
                </Pressable>
              )}
              {onDelete && (
                <Pressable style={[styles.actionBtn, styles.deleteBtn]} onPress={() => onDelete(item)}>
                  <Text style={[styles.actionText, styles.deleteText]}>Delete</Text>
                </Pressable>
              )}
            </View>
          )}
        </View>
      ))}

      {!loading && data.length === 0 && (
        <Text style={styles.empty}>{emptyText || 'No records found.'}</Text>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  table: {
    borderWidth: 1,
    borderColor: theme.colors.border,
    borderRadius: theme.borderRadius.lg,
    overflow: 'hidden',
    backgroundColor: theme.colors.surface,
  },
  headRow: {
    flexDirection: 'row',
    backgroundColor: theme.colors.backgroundSecondary,
    paddingVertical: theme.spacing.md,
    paddingHorizontal: theme.spacing.lg,
  },
  headCell: {
    ...theme.typography.label,
    color: theme.colors.textSecondary,
  },
  actionsHead: {
    width: 160,
    textAlign: 'right',
  },
  row: {
    flexDirection: 'row',
    paddingVertical: theme.spacing.md,
    paddingHorizontal: theme.spacing.lg,
    borderTopWidth: 1,
    borderTopColor: theme.colors.border,
    alignItems: 'center',
    gap: theme.spacing.md,
  },
  cellText: {
    ...theme.typography.body,
    color: theme.colors.text,
  },
  actions: {
    flexDirection: 'row',
    gap: theme.spacing.sm,
    marginLeft: 'auto',
  },
  actionBtn: {
    paddingVertical: theme.spacing.sm,
    paddingHorizontal: theme.spacing.md,
    borderRadius: theme.borderRadius.md,
    backgroundColor: theme.colors.backgroundSecondary,
    borderWidth: 1,
    borderColor: theme.colors.border,
  },
  deleteBtn: {
    backgroundColor: theme.colors.errorLight,
    borderColor: theme.colors.error,
  },
  actionText: {
    ...theme.typography.caption,
    color: theme.colors.text,
  },
  deleteText: {
    color: theme.colors.error,
  },
  loading: {
    padding: theme.spacing.lg,
    color: theme.colors.text,
  },
  empty: {
    padding: theme.spacing.lg,
    color: theme.colors.textSecondary,
  },
});

export default DataTable;
