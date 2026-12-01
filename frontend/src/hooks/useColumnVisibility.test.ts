import { act, renderHook } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { Column } from '@/components/ui/DataTable';
import { useColumnVisibility } from './useColumnVisibility';

interface Row {
  id: number;
}

const columns: Column<Row>[] = [
  { id: 'name', header: 'Nazwa', render: () => null },
  { id: 'phone', header: 'Telefon', render: () => null },
  { id: 'status', header: 'Status', render: () => null },
  { id: 'actions', header: '', render: () => null },
];

const STORAGE_KEY = 'columns:test-table';

const visibleIds = (result: { current: { visibleColumns: Column<Row>[] } }) =>
  result.current.visibleColumns.map((column) => column.id);

describe('useColumnVisibility', () => {
  beforeEach(() => {
    window.localStorage.clear();
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('test_column_visibility_first_and_actions_always_visible', () => {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(['name', 'actions']));
    const { result } = renderHook(() => useColumnVisibility('test-table', columns));

    expect(visibleIds(result)).toEqual(['name', 'phone', 'status', 'actions']);
    expect(result.current.options.map((option) => option.id)).toEqual(['name', 'phone', 'status']);
    expect(result.current.options.find((option) => option.id === 'name')?.locked).toBe(true);
    expect(result.current.options.find((option) => option.id === 'phone')?.locked).toBe(false);
  });

  it('locks columns passed in lockedIds and handles an empty column list', () => {
    const { result } = renderHook(() => useColumnVisibility('test-table', columns, ['phone']));
    expect(result.current.options.find((option) => option.id === 'phone')?.locked).toBe(true);

    act(() => result.current.toggle('phone'));
    expect(visibleIds(result)).toContain('phone');

    const empty = renderHook(() => useColumnVisibility<Row>('empty-table', []));
    expect(empty.result.current.visibleColumns).toEqual([]);
    expect(empty.result.current.options).toEqual([]);
  });

  it('test_column_visibility_toggle_persists_to_local_storage', () => {
    const { result, unmount } = renderHook(() => useColumnVisibility('test-table', columns));

    act(() => result.current.toggle('phone'));
    expect(visibleIds(result)).not.toContain('phone');
    expect(result.current.options.find((option) => option.id === 'phone')?.visible).toBe(false);
    expect(JSON.parse(window.localStorage.getItem(STORAGE_KEY) ?? 'null')).toEqual(['phone']);

    unmount();
    const rerendered = renderHook(() => useColumnVisibility('test-table', columns));
    expect(visibleIds(rerendered.result)).not.toContain('phone');

    act(() => rerendered.result.current.toggle('phone'));
    expect(visibleIds(rerendered.result)).toContain('phone');
    expect(JSON.parse(window.localStorage.getItem(STORAGE_KEY) ?? 'null')).toEqual([]);
  });

  it.each([
    ['malformed JSON', '{oops'],
    ['a non-array value', '{"phone":true}'],
    ['an array without strings', '[1,2]'],
    ['an empty string', ''],
  ])('test_column_visibility_corrupt_json_falls_back_to_all_visible (%s)', (_label, stored) => {
    window.localStorage.setItem(STORAGE_KEY, stored);
    const { result } = renderHook(() => useColumnVisibility('test-table', columns));
    expect(visibleIds(result)).toEqual(['name', 'phone', 'status', 'actions']);
  });

  it('hides only the string entries of a mixed stored array', () => {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(['phone', 1]));
    const { result } = renderHook(() => useColumnVisibility('test-table', columns));
    expect(visibleIds(result)).toEqual(['name', 'status', 'actions']);
  });

  it('test_column_visibility_storage_unavailable_does_not_throw', () => {
    vi.spyOn(Storage.prototype, 'getItem').mockImplementation(() => {
      throw new Error('storage blocked');
    });
    vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => {
      throw new Error('storage blocked');
    });

    const { result } = renderHook(() => useColumnVisibility('test-table', columns));
    expect(visibleIds(result)).toEqual(['name', 'phone', 'status', 'actions']);

    act(() => result.current.toggle('status'));
    expect(visibleIds(result)).toEqual(['name', 'phone', 'actions']);
  });
});
