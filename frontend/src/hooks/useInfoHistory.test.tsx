import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { renderHook, waitFor } from '@testing-library/react';
import type { ReactNode } from 'react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { useInfoHistory } from './useInfoHistory';
import { auditService } from '@/services/auditService';

vi.mock('@/services/auditService', () => ({
  auditService: { listHistory: vi.fn(), listInfoHistory: vi.fn() },
}));

const entries = [
  { id: 2, field: 'current_info', previous_value: 'b', created_at: '2026-02-01T10:00:00Z', author_display_name: 'a@x.pl' },
  { id: 1, field: 'current_info', previous_value: 'a', created_at: '2026-01-01T10:00:00Z', author_display_name: 'a@x.pl' },
];

describe('useInfoHistory', () => {
  let queryClient: QueryClient;

  beforeEach(() => {
    vi.clearAllMocks();
    queryClient = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  });

  const wrapper = ({ children }: { children: ReactNode }) => (
    <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>
  );

  it('useInfoHistory fetches entries through auditService', async () => {
    vi.mocked(auditService.listInfoHistory).mockResolvedValue(entries);

    const { result } = renderHook(() => useInfoHistory('v1/beneficiaries/1/info-history', true), { wrapper });

    await waitFor(() => expect(result.current.data).toEqual(entries));
    expect(auditService.listInfoHistory).toHaveBeenCalledWith('v1/beneficiaries/1/info-history');
  });

  it('does not query when disabled or without a path', () => {
    renderHook(() => useInfoHistory('v1/beneficiaries/1/info-history', false), { wrapper });
    renderHook(() => useInfoHistory(undefined, true), { wrapper });

    expect(auditService.listInfoHistory).not.toHaveBeenCalled();
  });

  it('exposes an error state when the request fails', async () => {
    vi.mocked(auditService.listInfoHistory).mockRejectedValue(new Error('403'));

    const { result } = renderHook(() => useInfoHistory('v1/assignments/info-history', true), { wrapper });

    await waitFor(() => expect(result.current.isError).toBe(true));
  });
});
