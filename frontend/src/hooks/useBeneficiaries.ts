import { keepPreviousData, useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useCrudResource } from './useCrudResource';
import { appDialog } from '@/lib/appDialog';
import { parseApiError } from '@/lib/errors';
import { beneficiaryService } from '@/services/beneficiaryService';
import type { Beneficiary, BeneficiaryInput, BeneficiaryPageParams } from '@/types';

/** Full CRUD resource for beneficiaries (list + save + delete). */
export function useBeneficiaries(options?: { onSaved?: () => void; enabled?: boolean }) {
  return useCrudResource<Beneficiary, BeneficiaryInput>('beneficiaries', beneficiaryService, {
    onSaved: options?.onSaved,
    enabled: options?.enabled,
    // History views cache their own queries; refresh them so the new entry shows up at once.
    invalidateKeys: ['groups', 'group-detail', 'volunteers', 'audit-history', 'info-history'],
  });
}

/** Read-only beneficiary list, for screens that only need lookup data (e.g. Groups). */
export function useBeneficiaryList() {
  return useQuery({ queryKey: ['beneficiaries'], queryFn: beneficiaryService.getAll });
}

/** One server-side page of beneficiaries; the previous page stays visible while the next loads. */
export function useBeneficiaryPage(params: BeneficiaryPageParams) {
  return useQuery({
    queryKey: ['beneficiaries', 'page', params],
    queryFn: () => beneficiaryService.getPage(params),
    placeholderData: keepPreviousData,
  });
}

/** Total number of beneficiaries without downloading them. */
export function useBeneficiaryCount() {
  return useQuery({
    queryKey: ['beneficiaries', 'page', 'count'],
    queryFn: async () => (await beneficiaryService.getPage({ skip: 0, limit: 1 })).total,
  });
}

/** Renames a beneficiary without closing any open details view (unlike `useBeneficiaries().save`). */
export function useRenameBeneficiary() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ id, fullName }: { id: number; fullName: string }) =>
      beneficiaryService.update(id, { full_name: fullName }),
    onSuccess: () =>
      ['beneficiaries', 'groups', 'group-detail', 'volunteers', 'audit-history'].forEach((key) =>
        queryClient.invalidateQueries({ queryKey: [key] }),
      ),
    onError: (error) => appDialog.error(parseApiError(error)),
  });
}
