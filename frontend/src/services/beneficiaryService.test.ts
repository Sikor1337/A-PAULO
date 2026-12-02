import { beforeEach, describe, expect, it, vi } from 'vitest';
import apiClient from '@/lib/api';
import { beneficiaryService } from './beneficiaryService';

vi.mock('@/lib/api', () => ({ default: { get: vi.fn() } }));

const get = vi.mocked(apiClient.get);

const item = (id: number) => ({ id, full_name: `Osoba ${id}` });

describe('beneficiaryService', () => {
  beforeEach(() => {
    get.mockReset();
  });

  it('test_service_get_page_builds_params', async () => {
    get.mockResolvedValue({ data: { items: [], total: 0, skip: 0, limit: 50 } });
    await beneficiaryService.getPage({
      skip: 0,
      limit: 50,
      search: '100%',
      group: undefined,
      sort_by: 'status',
      sort_dir: 'asc',
    });
    expect(get).toHaveBeenCalledWith('v1/beneficiaries/page', {
      params: { skip: 0, limit: 50, search: '100%', sort_by: 'status', sort_dir: 'asc' },
    });
  });

  it('test_service_get_all_pages_iterates_to_total', async () => {
    get.mockImplementation(async (_url, config) => {
      const skip = Number(config?.params.skip);
      const count = Math.min(500, 1200 - skip);
      return { data: { items: Array.from({ length: count }, (_, i) => item(skip + i)), total: 1200 } };
    });
    const all = await beneficiaryService.getAllPages({ search: 'x', sort_by: 'full_name', sort_dir: 'desc' });
    expect(all).toHaveLength(1200);
    expect(get).toHaveBeenCalledTimes(3);
    expect(get.mock.calls.map(([, config]) => config?.params.skip)).toEqual([0, 500, 1000]);
    for (const [, config] of get.mock.calls) {
      expect(config?.params).toMatchObject({ search: 'x', sort_by: 'full_name', sort_dir: 'desc' });
    }
  });

  it('stops after one request when nothing matches', async () => {
    get.mockResolvedValue({ data: { items: [], total: 0 } });
    expect(await beneficiaryService.getAllPages({})).toEqual([]);
    expect(get).toHaveBeenCalledTimes(1);
  });

  it('test_service_get_all_still_returns_array', async () => {
    get.mockResolvedValue({ data: [item(1)] });
    expect(await beneficiaryService.getAll()).toEqual([item(1)]);
    expect(get).toHaveBeenCalledWith('v1/beneficiaries', { params: { limit: 1000 } });
  });
});
