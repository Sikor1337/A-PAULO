import apiClient from '@/lib/api';
import { createCrudService } from './crudService';
import type { Volunteer, VolunteerInput, VolunteerSelfInput } from '@/types';

export const VOLUNTEER_PHOTO_ACCEPT = '.jpg,.jpeg,.png,.webp,image/jpeg,image/png,image/webp';
export const VOLUNTEER_PHOTO_MAX_BYTES = 5 * 1024 * 1024;

const PHOTO_TYPES = ['image/jpeg', 'image/png', 'image/webp'];
const PHOTO_EXTENSION = /\.(jpe?g|png|webp)$/i;

/** Quick client-side check; the backend validation is authoritative. Returns a Polish message or null. */
export function validateVolunteerPhoto(file: File): string | null {
  const typeOk = file.type === '' || PHOTO_TYPES.includes(file.type);
  if (!typeOk || !PHOTO_EXTENSION.test(file.name)) return 'Dozwolone formaty zdjęcia: JPG, PNG, WEBP';
  if (file.size === 0) return 'Plik zdjęcia jest pusty';
  if (file.size > VOLUNTEER_PHOTO_MAX_BYTES) return 'Zdjęcie jest zbyt duże (maksymalnie 5 MB)';
  return null;
}

const crud = createCrudService<Volunteer, VolunteerInput>('v1/volunteers');

export const volunteerService = {
  ...crud,

  /** Volunteer profile matching the signed-in account's e-mail, or null when none exists. */
  getMine: async (): Promise<Volunteer | null> => {
    const response = await apiClient.get<Volunteer | null>('v1/volunteers/me');
    return response.data;
  },

  /** Creates the signed-in account's own profile; the e-mail is taken from the account. */
  createMine: async (data: VolunteerSelfInput): Promise<Volunteer> => {
    const response = await apiClient.post<Volunteer>('v1/volunteers/me', data);
    return response.data;
  },

  uploadPhoto: async (id: number, file: File): Promise<Volunteer> => {
    const form = new FormData();
    form.append('file', file);
    const response = await apiClient.put<Volunteer>(`v1/volunteers/${id}/photo`, form);
    return response.data;
  },

  /** The photo is served by the backend behind auth, so it is fetched as a Blob (no plain <img src>). */
  fetchPhoto: async (id: number): Promise<Blob> => {
    const response = await apiClient.get<Blob>(`v1/volunteers/${id}/photo`, { responseType: 'blob' });
    return response.data;
  },

  deletePhoto: async (id: number): Promise<Volunteer> => {
    const response = await apiClient.delete<Volunteer>(`v1/volunteers/${id}/photo`);
    return response.data;
  },
};
