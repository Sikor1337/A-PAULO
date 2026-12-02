import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { act, renderHook, waitFor } from '@testing-library/react';
import type { ReactNode } from 'react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { useVolunteerPhoto } from './useVolunteerPhoto';
import { volunteerService } from '@/services/volunteerService';
import type { Volunteer } from '@/types';

vi.mock('@/services/volunteerService', () => ({
  volunteerService: { fetchPhoto: vi.fn(), uploadPhoto: vi.fn(), deletePhoto: vi.fn() },
}));

const fetchPhoto = vi.mocked(volunteerService.fetchPhoto);
const uploadPhoto = vi.mocked(volunteerService.uploadPhoto);

const withPhoto = { id: 3, has_photo: true, photo_updated_at: '2026-01-01T10:00:00Z' };

function setup(initial: Parameters<typeof useVolunteerPhoto>[0]) {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  const wrapper = ({ children }: { children: ReactNode }) => (
    <QueryClientProvider client={client}>{children}</QueryClientProvider>
  );
  const view = renderHook(({ volunteer }) => useVolunteerPhoto(volunteer), {
    wrapper,
    initialProps: { volunteer: initial },
  });
  return { client, ...view };
}

describe('useVolunteerPhoto', () => {
  let counter = 0;
  const createObjectURL = vi.fn(() => `blob:photo-${++counter}`);
  const revokeObjectURL = vi.fn();

  beforeEach(() => {
    counter = 0;
    createObjectURL.mockClear();
    revokeObjectURL.mockClear();
    URL.createObjectURL = createObjectURL;
    URL.revokeObjectURL = revokeObjectURL;
  });

  it('test_useVolunteerPhoto_fetches_blob_and_revokes on change and unmount', async () => {
    fetchPhoto.mockResolvedValue(new Blob(['a'], { type: 'image/png' }));
    const { result, rerender, unmount } = setup(withPhoto);

    await waitFor(() => expect(result.current.url).toBe('blob:photo-1'));
    expect(fetchPhoto).toHaveBeenCalledWith(3);

    fetchPhoto.mockResolvedValue(new Blob(['b'], { type: 'image/png' }));
    rerender({ volunteer: { ...withPhoto, photo_updated_at: '2026-02-01T10:00:00Z' } });
    await waitFor(() => expect(result.current.url).toBe('blob:photo-2'));
    expect(fetchPhoto).toHaveBeenCalledTimes(2);
    expect(revokeObjectURL).toHaveBeenCalledWith('blob:photo-1');

    unmount();
    expect(revokeObjectURL).toHaveBeenCalledWith('blob:photo-2');
  });

  it('does not request anything without a photo or volunteer', () => {
    const { result, rerender } = setup({ ...withPhoto, has_photo: false, photo_updated_at: null });
    expect(result.current.url).toBeNull();
    rerender({ volunteer: null });
    expect(result.current.url).toBeNull();
    expect(fetchPhoto).not.toHaveBeenCalled();
  });

  it('leaves url null when the photo cannot be fetched (e.g. 403)', async () => {
    fetchPhoto.mockRejectedValue(new Error('403'));
    const { result } = setup(withPhoto);
    await waitFor(() => expect(result.current.isLoading).toBe(false));
    expect(result.current.url).toBeNull();
  });

  it('invalidates the volunteers list after an upload', async () => {
    fetchPhoto.mockResolvedValue(new Blob(['a']));
    uploadPhoto.mockResolvedValue({ ...withPhoto } as unknown as Volunteer);
    const { result, client } = setup(withPhoto);
    const invalidate = vi.spyOn(client, 'invalidateQueries');
    const file = new File(['x'], 'a.png', { type: 'image/png' });

    await act(async () => {
      await result.current.upload.mutateAsync(file);
    });

    expect(uploadPhoto).toHaveBeenCalledWith(3, file);
    expect(invalidate).toHaveBeenCalledWith({ queryKey: ['volunteers'] });
  });
});
