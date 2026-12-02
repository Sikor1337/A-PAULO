import { act, renderHook } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { useServerTableControls } from './useServerTableControls';

describe('useServerTableControls', () => {
  beforeEach(() => {
    vi.useFakeTimers();
  });
  afterEach(() => {
    vi.useRealTimers();
  });

  const setup = () => renderHook(() => useServerTableControls({ initialSort: 'status', pageSize: 50 }));

  it('test_server_table_controls_reset_page_on_change', () => {
    const { result } = setup();
    act(() => result.current.setSkip(100));
    act(() => result.current.setSearch('kowal'));
    expect(result.current.skip).toBe(0);

    act(() => result.current.setSkip(100));
    act(() => result.current.toggleSort('full_name'));
    expect(result.current.skip).toBe(0);

    act(() => result.current.setSkip(100));
    act(() => result.current.resetPage());
    expect(result.current.skip).toBe(0);
  });

  it('toggles direction for the same key and resets it for a new one', () => {
    const { result } = setup();
    act(() => result.current.toggleSort('status'));
    expect(result.current.sortDir).toBe('desc');
    expect(result.current.sortIcon('status')).toBe(' ↓');
    act(() => result.current.toggleSort('address'));
    expect(result.current.sortBy).toBe('address');
    expect(result.current.sortDir).toBe('asc');
    expect(result.current.sortIcon('status')).toBe(' ↕');
  });

  it('delays the debounced search behind the typed value', () => {
    const { result } = setup();
    act(() => result.current.setSearch('abc'));
    expect(result.current.search).toBe('abc');
    expect(result.current.debouncedSearch).toBe('');
    act(() => {
      vi.advanceTimersByTime(300);
    });
    expect(result.current.debouncedSearch).toBe('abc');
  });
});
