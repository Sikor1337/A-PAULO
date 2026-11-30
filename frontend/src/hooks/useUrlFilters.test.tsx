import { act, renderHook } from '@testing-library/react';
import type { ReactNode } from 'react';
import { MemoryRouter, useLocation } from 'react-router-dom';
import { describe, expect, it } from 'vitest';
import { useUrlFilters } from './useUrlFilters';

const DEFAULTS = { group: '', bo: '', view: 'month' };

const setup = (url: string, options?: Parameters<typeof useUrlFilters<typeof DEFAULTS>>[1]) => {
  const wrapper = ({ children }: { children: ReactNode }) => (
    <MemoryRouter initialEntries={[url]}>{children}</MemoryRouter>
  );
  return renderHook(
    () => ({ filters: useUrlFilters(DEFAULTS, options), location: useLocation() }),
    { wrapper },
  );
};

describe('useUrlFilters', () => {
  it('test_use_url_filters_reads_initial_values_from_query', () => {
    const { result } = setup('/x?group=3&bo=yes');
    expect(result.current.filters.values.group).toBe('3');
    expect(result.current.filters.values.bo).toBe('yes');
    expect(result.current.filters.activeCount).toBe(2);
  });

  it('uses defaults without params', () => {
    const { result } = setup('/x');
    expect(result.current.filters.values).toEqual(DEFAULTS);
    expect(result.current.filters.activeCount).toBe(0);
  });

  it('test_use_url_filters_writes_and_clears_query', () => {
    const { result } = setup('/x?other=1');
    act(() => result.current.filters.setValue('group', '5'));
    expect(result.current.location.search).toContain('group=5');
    expect(result.current.location.search).toContain('other=1');
    act(() => result.current.filters.setValue('group', ''));
    expect(result.current.location.search).not.toContain('group');
    act(() => result.current.filters.setValue('bo', 'no'));
    act(() => result.current.filters.clear());
    expect(result.current.location.search).toBe('?other=1');
  });

  it('test_use_url_filters_falls_back_for_values_outside_allowed_list', () => {
    const { result } = setup('/x?view=bogus&bo=maybe', {
      allowed: { view: ['month', 'list', 'google'], bo: ['yes', 'no'] },
    });
    expect(result.current.filters.values.view).toBe('month');
    expect(result.current.filters.values.bo).toBe('');
    expect(result.current.filters.activeCount).toBe(0);
  });

  it('keeps allowed values and applies custom validators', () => {
    const allowed = setup('/x?view=list', { allowed: { view: ['month', 'list'] } });
    expect(allowed.result.current.filters.values.view).toBe('list');
    const invalid = setup('/x?group=abc', { validate: { group: (v) => /^\d+$/.test(v) } });
    expect(invalid.result.current.filters.values.group).toBe('');
  });

  it('setValues updates several keys in one URL change', () => {
    const { result } = setup('/x?group=3&bo=yes&view=list');
    act(() => result.current.filters.setValues({ group: '', bo: '' }));
    expect(result.current.location.search).toBe('?view=list');
  });
});
