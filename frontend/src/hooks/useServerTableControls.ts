import { useState } from 'react';
import { useDebouncedValue } from './useDebouncedValue';

export type ServerSortDir = 'asc' | 'desc';

const SEARCH_DEBOUNCE_MS = 300;

/** Table state (page offset, search, sort) for lists that are filtered and sorted by the server. */
export function useServerTableControls(options: { initialSort: string; pageSize: number }) {
  const [skip, setSkip] = useState(0);
  const [search, setSearchValue] = useState('');
  const [sortBy, setSortBy] = useState(options.initialSort);
  const [sortDir, setSortDir] = useState<ServerSortDir>('asc');
  const debouncedSearch = useDebouncedValue(search, SEARCH_DEBOUNCE_MS);

  const resetPage = () => setSkip(0);

  const setSearch = (value: string) => {
    setSearchValue(value);
    resetPage();
  };

  const toggleSort = (key: string) => {
    if (sortBy === key) setSortDir((prev) => (prev === 'asc' ? 'desc' : 'asc'));
    else {
      setSortBy(key);
      setSortDir('asc');
    }
    resetPage();
  };

  const sortIcon = (key: string): string =>
    sortBy !== key ? ' ↕' : sortDir === 'asc' ? ' ↑' : ' ↓';

  return {
    skip,
    pageSize: options.pageSize,
    search,
    debouncedSearch,
    sortBy,
    sortDir,
    setSearch,
    toggleSort,
    sortIcon,
    setSkip,
    resetPage,
  };
}
