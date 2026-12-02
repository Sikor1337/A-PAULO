import { QueryClient } from '@tanstack/react-query';
import { describe, expect, it, vi } from 'vitest';
import { queryClient } from './queryClient';

describe('queryClient', () => {
  it('test_query_client_default_stale_time', () => {
    const options = queryClient.getDefaultOptions().queries;
    expect(options?.staleTime).toBe(60_000);
    expect(options?.refetchOnWindowFocus).toBe(false);
    expect(options?.retry).toBe(1);
  });

  it('does not refetch inside the stale window and honours per-query overrides', async () => {
    const client = new QueryClient({ defaultOptions: queryClient.getDefaultOptions() });
    const fetcher = vi.fn().mockResolvedValue('data');
    await client.fetchQuery({ queryKey: ['list'], queryFn: fetcher });
    await client.fetchQuery({ queryKey: ['list'], queryFn: fetcher });
    expect(fetcher).toHaveBeenCalledTimes(1);

    const fresh = vi.fn().mockResolvedValue('data');
    await client.fetchQuery({ queryKey: ['fresh'], queryFn: fresh, staleTime: 0 });
    await client.fetchQuery({ queryKey: ['fresh'], queryFn: fresh, staleTime: 0 });
    expect(fresh).toHaveBeenCalledTimes(2);
  });

  it('refetches after invalidation', async () => {
    const client = new QueryClient({ defaultOptions: queryClient.getDefaultOptions() });
    const fetcher = vi.fn().mockResolvedValue('data');
    await client.fetchQuery({ queryKey: ['list'], queryFn: fetcher });
    await client.invalidateQueries({ queryKey: ['list'] });
    await client.fetchQuery({ queryKey: ['list'], queryFn: fetcher });
    expect(fetcher).toHaveBeenCalledTimes(2);
  });
});
