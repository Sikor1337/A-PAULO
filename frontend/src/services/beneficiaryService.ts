import apiClient from '@/lib/api';
import { createCrudService } from './crudService';
import type { Beneficiary, BeneficiaryInput, BeneficiaryPage, BeneficiaryPageParams } from '@/types';

const crud = createCrudService<Beneficiary, BeneficiaryInput>('v1/beneficiaries');

/** The list is sorted client-side, so it must contain every record (backend caps a page at 1000). */
const LIST_LIMIT = 1000;

/** Rows requested per call when every page is fetched (e.g. CSV export). */
const EXPORT_PAGE_SIZE = 500;

const definedParams = (params: BeneficiaryPageParams) =>
  Object.fromEntries(Object.entries(params).filter(([, value]) => value !== undefined && value !== ''));

export const beneficiaryService = {
  ...crud,
  getAll: async (): Promise<Beneficiary[]> => {
    const response = await apiClient.get<Beneficiary[]>('v1/beneficiaries', { params: { limit: LIST_LIMIT } });
    return response.data;
  },

  getPage: async (params: BeneficiaryPageParams): Promise<BeneficiaryPage> => {
    const response = await apiClient.get<BeneficiaryPage>('v1/beneficiaries/page', {
      params: definedParams(params),
    });
    return response.data;
  },
  /** Walks every page with the same filters and sort; used to export the whole filtered set. */
  getAllPages: async (
    params: Omit<BeneficiaryPageParams, 'skip' | 'limit'>,
  ): Promise<Beneficiary[]> => {
    const items: Beneficiary[] = [];
    for (let skip = 0; ; skip += EXPORT_PAGE_SIZE) {
      const response = await apiClient.get<BeneficiaryPage>('v1/beneficiaries/page', {
        params: definedParams({ ...params, skip, limit: EXPORT_PAGE_SIZE }),
      });
      items.push(...response.data.items);
      if (items.length >= response.data.total || response.data.items.length === 0) return items;
    }
  },
};
