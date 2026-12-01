import { useCallback, useState } from 'react';
import type { Column } from '@/components/ui/DataTable';

export interface ColumnOption {
  id: string;
  label: string;
  visible: boolean;
  /** Locked columns cannot be hidden (e.g. the name). */
  locked: boolean;
}

const read = (storageKey: string): string[] => {
  try {
    const raw = window.localStorage.getItem(storageKey);
    const parsed: unknown = raw ? JSON.parse(raw) : [];
    return Array.isArray(parsed) ? parsed.filter((id): id is string => typeof id === 'string') : [];
  } catch {
    return [];
  }
};

/**
 * Per-table column visibility remembered in localStorage.
 * `lockedIds` and the actions column are always shown; the first column is locked by default.
 */
export function useColumnVisibility<T>(storageKey: string, columns: Column<T>[], lockedIds: string[] = []) {
  const [hidden, setHidden] = useState<string[]>(() => read(`columns:${storageKey}`));
  const locked = new Set([columns[0]?.id, 'actions', ...lockedIds]);

  const toggle = useCallback(
    (id: string) => {
      setHidden((prev) => {
        const next = prev.includes(id) ? prev.filter((value) => value !== id) : [...prev, id];
        try {
          window.localStorage.setItem(`columns:${storageKey}`, JSON.stringify(next));
        } catch {
          /* storage unavailable: visibility lasts for this session only */
        }
        return next;
      });
    },
    [storageKey],
  );

  const visibleColumns = columns.filter((column) => locked.has(column.id) || !hidden.includes(column.id));

  const options: ColumnOption[] = columns
    .filter((column) => column.id !== 'actions')
    .map((column) => ({
      id: column.id,
      label: column.mobileLabel ?? (typeof column.header === 'string' ? column.header : column.id),
      visible: locked.has(column.id) || !hidden.includes(column.id),
      locked: locked.has(column.id),
    }));

  return { visibleColumns, options, toggle };
}
