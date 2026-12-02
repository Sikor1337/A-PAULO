import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { act, renderHook, waitFor } from '@testing-library/react';
import type { ReactNode } from 'react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { useBeneficiaries, useBeneficiaryCount, useBeneficiaryPage } from './useBeneficiaries';
import { beneficiaryService } from '@/services/beneficiaryService';

vi.mock('@/services/beneficiaryService', () => ({
  beneficiaryService: {
    getAll: vi.fn(),
    getPage: vi.fn(),
    create: vi.fn(),
    update: vi.fn(),
    delete: vi.fn(),
  },
}));

const service = vi.mocked(beneficiaryService);
const page = { items: [], total: 7, skip: 0, limit: 50 };

describe('useBeneficiaries', () => {
  let queryClient: QueryClient;
  const wrapper = ({ children }: { children: ReactNode }) => (
    <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>
  );

  beforeEach(() => {
    queryClient = new QueryClient({ defaultOptions: { queries: { retry: false, staleTime: 60_000 } } });
    service.getPage.mockResolvedValue(page);
    service.getAll.mockResolvedValue([]);
    service.update.mockResolvedValue({} as never);
    service.delete.mockResolvedValue();
  });

  it('test_save_invalidates_page_query', async () => {
    const params = { skip: 0, limit: 50 };
    const { result } = renderHook(
      () => ({ page: useBeneficiaryPage(params), crud: useBeneficiaries({ enabled: false }) }),
      { wrapper },
    );
    await waitFor(() => expect(result.current.page.data?.total).toBe(7));
    expect(service.getPage).toHaveBeenCalledTimes(1);
    expect(service.getAll).not.toHaveBeenCalled();

    await act(async () => {
      await result.current.crud.save.mutateAsync({ id: 3, data: {} as never });
    });
    await waitFor(() => expect(service.getPage).toHaveBeenCalledTimes(2));

    await act(async () => {
      await result.current.crud.remove.mutateAsync(3);
    });
    await waitFor(() => expect(service.getPage).toHaveBeenCalledTimes(3));
  });

  it('exposes the total as a count and does not refetch inside the stale window', async () => {
    const { result, rerender } = renderHook(() => useBeneficiaryCount(), { wrapper });
    await waitFor(() => expect(result.current.data).toBe(7));
    expect(service.getPage).toHaveBeenCalledWith({ skip: 0, limit: 1 });
    rerender();
    expect(service.getPage).toHaveBeenCalledTimes(1);
  });
});
