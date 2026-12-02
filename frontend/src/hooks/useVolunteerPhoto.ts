import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { volunteerService } from '@/services/volunteerService';
import { useObjectUrl } from './useObjectUrl';
import type { Volunteer } from '@/types';

type PhotoSubject = Pick<Volunteer, 'id' | 'has_photo' | 'photo_updated_at'>;

/**
 * Volunteer profile photo: fetched as a Blob with the Bearer token and exposed as an object URL.
 * The query key carries `photo_updated_at`, so a changed photo is refetched. A failed fetch
 * (e.g. 403 without CAN_VIEW_VOLUNTEERS) leaves `url` null, so callers show initials.
 */
export function useVolunteerPhoto(volunteer: PhotoSubject | null) {
  const queryClient = useQueryClient();
  const id = volunteer?.id ?? null;

  const query = useQuery({
    queryKey: ['volunteer-photo', id, volunteer?.photo_updated_at ?? null],
    queryFn: () => volunteerService.fetchPhoto(id as number),
    enabled: id !== null && Boolean(volunteer?.has_photo),
    retry: false,
    staleTime: Infinity,
  });
  const url = useObjectUrl(query.data);

  const invalidate = () => {
    void queryClient.invalidateQueries({ queryKey: ['volunteers'] });
    // The key is versioned by `photo_updated_at`, so the new version is fetched on its own;
    // refetching the current (old) version would hit a 404 after a removal. Drop only stale ones.
    queryClient.removeQueries({ queryKey: ['volunteer-photo', id], type: 'inactive' });
  };

  const upload = useMutation({
    mutationFn: (file: File) => volunteerService.uploadPhoto(id as number, file),
    onSuccess: invalidate,
  });
  const remove = useMutation({
    mutationFn: () => volunteerService.deletePhoto(id as number),
    onSuccess: invalidate,
  });

  return { url, isLoading: query.isLoading, upload, remove };
}
