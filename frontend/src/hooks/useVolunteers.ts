import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useCrudResource } from './useCrudResource';
import { volunteerService } from '@/services/volunteerService';
import type { Volunteer, VolunteerInput, VolunteerSelfInput } from '@/types';

/** Full CRUD resource for volunteers (list + save + delete). */
export function useVolunteers(options?: { onSaved?: () => void }) {
  return useCrudResource<Volunteer, VolunteerInput>('volunteers', volunteerService, {
    onSaved: options?.onSaved,
    invalidateKeys: ['groups', 'group-detail'],
  });
}

/** Read-only volunteer list, for screens that only need lookup data (e.g. Groups). */
export function useVolunteerList() {
  return useQuery({ queryKey: ['volunteers'], queryFn: volunteerService.getAll });
}

const OWN_PROFILE_KEY = ['volunteers', 'me'];

/** The signed-in account's own volunteer profile (null when it has none) and its creation. */
export function useOwnVolunteerProfile(enabled: boolean) {
  const queryClient = useQueryClient();
  const profile = useQuery({
    queryKey: OWN_PROFILE_KEY,
    queryFn: volunteerService.getMine,
    enabled,
    staleTime: 5 * 60 * 1000,
  });
  const create = useMutation({
    mutationFn: (data: VolunteerSelfInput) => volunteerService.createMine(data),
    onSuccess: (volunteer) => {
      queryClient.setQueryData(OWN_PROFILE_KEY, volunteer);
      queryClient.invalidateQueries({ queryKey: ['volunteers'] });
      queryClient.invalidateQueries({ queryKey: ['departments'] });
    },
  });
  return { profile, create };
}
