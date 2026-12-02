import { QueryClient } from '@tanstack/react-query';

/** Data stays fresh for a minute; mutations refresh it through `invalidateQueries`. */
export const DEFAULT_STALE_TIME_MS = 60_000;

export const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      refetchOnWindowFocus: false,
      retry: 1,
      staleTime: DEFAULT_STALE_TIME_MS,
    },
  },
});
