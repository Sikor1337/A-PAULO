import apiClient from '@/lib/api';
import { createCrudService } from './crudService';
import type { Beneficiary, BeneficiaryInput } from '@/types';

const crud = createCrudService<Beneficiary, BeneficiaryInput>('v1/beneficiaries');

/** The list is sorted client-side, so it must contain every record (backend caps a page at 1000). */
const LIST_LIMIT = 1000;

export const beneficiaryService = {
  ...crud,
  getAll: async (): Promise<Beneficiary[]> => {
    const response = await apiClient.get<Beneficiary[]>('v1/beneficiaries', { params: { limit: LIST_LIMIT } });
    return response.data;
  },
};
