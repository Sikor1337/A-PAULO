import { useQuery } from '@tanstack/react-query';
import { useCrudResource } from './useCrudResource';
import { beneficiaryService } from '@/services/beneficiaryService';
import type { Beneficiary, BeneficiaryInput } from '@/types';

/** Full CRUD resource for beneficiaries (list + save + delete). */
export function useBeneficiaries(options?: { onSaved?: () => void }) {
  return useCrudResource<Beneficiary, BeneficiaryInput>('beneficiaries', beneficiaryService, {
    onSaved: options?.onSaved,
    // History views cache their own queries; refresh them so the new entry shows up at once.
    invalidateKeys: ['groups', 'group-detail', 'audit-history', 'info-history'],
  });
}

/** Read-only beneficiary list, for screens that only need lookup data (e.g. Groups). */
export function useBeneficiaryList() {
  return useQuery({ queryKey: ['beneficiaries'], queryFn: beneficiaryService.getAll });
}
