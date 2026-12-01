import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import VolunteerFormPanel from './VolunteerFormPanel';
import type { Volunteer } from '@/types';

// The unsaved-changes guard needs a data router; the panel logic is what is under test here.
vi.mock('@/hooks/useUnsavedChanges', () => ({ useUnsavedChanges: () => () => Promise.resolve(true) }));
vi.mock('@/hooks/useFunctions', () => ({
  useFunctions: () => ({ data: [], save: { mutate: vi.fn(), isPending: false } }),
}));

let mockCanManage = true;
vi.mock('@/hooks/usePermissions', () => ({ useHasPermission: () => ({ hasPermission: mockCanManage }) }));
const uploadPhoto = vi.fn();
const removePhoto = vi.fn();
let mockPhotoUrl: string | null = null;
const photoHookArgs: unknown[] = [];
vi.mock('@/hooks/useVolunteerPhoto', () => ({
  useVolunteerPhoto: (subject: unknown) => {
    photoHookArgs.push(subject);
    return {
      url: mockPhotoUrl,
      isLoading: false,
      upload: { mutateAsync: uploadPhoto, isPending: false },
      remove: { mutateAsync: removePhoto, isPending: false },
    };
  },
}));

const volunteer = {
  id: 1,
  full_name: 'Anna Nowak',
  email: 'anna@example.com',
  phone: '123456789',
  status: 'Nowy',
  readiness: 'BRAK',
  join_date: '2026-01-01',
  function_ids: [],
  has_photo: false,
  photo_updated_at: null,
} as unknown as Volunteer;

const renderPanel = (v: Volunteer | null = volunteer) => {
  const onSave = vi.fn();
  const onClose = vi.fn();
  render(<VolunteerFormPanel volunteer={v} onClose={onClose} onSave={onSave} isPending={false} />);
  return { onSave, onClose };
};

const pngFile = () => new File(['x'], 'zdjecie.png', { type: 'image/png' });
const chooseFile = (file: File) =>
  fireEvent.change(screen.getByLabelText('Wybierz zdjęcie'), { target: { files: [file] } });

describe('VolunteerFormPanel', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mockCanManage = true;
    mockPhotoUrl = null;
    photoHookArgs.length = 0;
    URL.createObjectURL = vi.fn(() => 'blob:preview');
    URL.revokeObjectURL = vi.fn();
  });

  it('defaults a new volunteer to status Nowy and offers the three statuses', () => {
    renderPanel(null);
    expect(screen.getByRole('heading', { name: 'Nowy wolontariusz' })).toBeInTheDocument();
    const status = screen.getByLabelText('Status') as HTMLSelectElement;
    expect(status.value).toBe('Nowy');
    expect(Array.from(status.options).map((option) => option.value)).toEqual(['Nowy', 'Aktywny', 'Były']);
  });

  it('keeps the existing status and shows who is edited', () => {
    renderPanel({ ...volunteer, status: 'Aktywny' });
    expect(screen.getByText('Edytujesz wolontariusza')).toBeInTheDocument();
    expect(screen.getByLabelText('Status')).toHaveValue('Aktywny');
  });

  it('keeps Save disabled until something changes, then submits readiness', async () => {
    const { onSave } = renderPanel();
    const save = screen.getByRole('button', { name: 'Zapisz zmiany' });
    expect(save).toBeDisabled();
    fireEvent.change(screen.getByLabelText('Gotowość na podopiecznego'), { target: { value: 'GOTOWY' } });
    expect(save).toBeEnabled();
    fireEvent.click(save);
    await waitFor(() => expect(onSave).toHaveBeenCalled());
    expect(onSave.mock.calls[0][0].data).toEqual(expect.objectContaining({ readiness: 'GOTOWY' }));
  });

  it('formats a bare 9-digit phone on blur and saves without a join date as null', async () => {
    const { onSave } = renderPanel();
    const phone = screen.getByLabelText('Telefon');
    fireEvent.focus(phone);
    fireEvent.blur(phone);
    fireEvent.change(screen.getByLabelText(/Data przystąpienia/), { target: { value: '' } });
    fireEvent.click(screen.getByRole('button', { name: 'Zapisz zmiany' }));
    await waitFor(() => expect(onSave).toHaveBeenCalled());
    const { data } = onSave.mock.calls[0][0];
    expect(data.join_date).toBeNull();
    expect(data.phone).toBe('123 456 789');
  });

  it('switches to the notes tab without losing edits', async () => {
    const { onSave } = renderPanel();
    fireEvent.change(screen.getByLabelText('Email'), { target: { value: 'nowy@example.com' } });
    fireEvent.click(screen.getByRole('tab', { name: 'Notatki' }));
    expect(screen.getByLabelText('Notatki', { selector: 'textarea' })).toBeVisible();
    expect(screen.getByLabelText('Email')).not.toBeVisible();
    fireEvent.change(screen.getByLabelText('Notatki', { selector: 'textarea' }), { target: { value: 'Wpis' } });
    fireEvent.click(screen.getByRole('button', { name: 'Zapisz zmiany' }));
    await waitFor(() => expect(onSave).toHaveBeenCalled());
    expect(onSave.mock.calls[0][0].data).toMatchObject({ email: 'nowy@example.com', notes: 'Wpis' });
  });

  it('returns to the basic tab when saving from notes with an invalid email', async () => {
    const { onSave } = renderPanel();
    fireEvent.change(screen.getByLabelText('Email'), { target: { value: '' } });
    fireEvent.click(screen.getByRole('tab', { name: 'Notatki' }));
    fireEvent.click(screen.getByRole('button', { name: 'Zapisz zmiany' }));
    await waitFor(() => expect(screen.getByRole('tab', { name: /Dane podstawowe/ })).toHaveAttribute('aria-selected', 'true'));
    expect(onSave).not.toHaveBeenCalled();
  });

  describe('profile photo', () => {
    it('test_form_hides_photo_actions_without_manage', () => {
      mockCanManage = false;
      renderPanel();
      expect(screen.queryByLabelText('Wybierz zdjęcie')).toBeNull();
      expect(screen.queryByRole('button', { name: /zdjęcie/i })).toBeNull();
    });

    it('shows photo actions with manage permission', () => {
      renderPanel();
      expect(screen.getByRole('button', { name: 'Dodaj zdjęcie' })).toBeInTheDocument();
      expect(screen.queryByRole('button', { name: 'Usuń zdjęcie' })).toBeNull();
    });

    it('disables the photo in create mode with a hint', () => {
      renderPanel(null);
      expect(screen.getByText('Zdjęcie dodasz po zapisaniu wolontariusza.')).toBeInTheDocument();
      expect(screen.queryByLabelText('Wybierz zdjęcie')).toBeNull();
    });

    it('test_form_photo_add_replace_remove: choosing a file sends nothing until Save, and enables Save', async () => {
      const { onSave, onClose } = renderPanel();
      uploadPhoto.mockResolvedValue({ id: 1, has_photo: true, photo_updated_at: '2026-02-01T00:00:00Z' });
      chooseFile(pngFile());

      expect(uploadPhoto).not.toHaveBeenCalled();
      expect(screen.getByRole('img', { name: /Zdjęcie/ })).toHaveAttribute('src', 'blob:preview');
      const save = screen.getByRole('button', { name: 'Zapisz zmiany' });
      expect(save).toBeEnabled();

      fireEvent.click(save);
      await waitFor(() => expect(uploadPhoto).toHaveBeenCalledTimes(1));
      // Only the photo changed: no PATCH, the panel just closes.
      await waitFor(() => expect(onClose).toHaveBeenCalled());
      expect(onSave).not.toHaveBeenCalled();
    });

    it('applies the photo before saving changed fields', async () => {
      const { onSave } = renderPanel();
      const order: string[] = [];
      uploadPhoto.mockImplementation(async () => {
        order.push('photo');
        return { id: 1, has_photo: true, photo_updated_at: '2026-02-01T00:00:00Z' };
      });
      onSave.mockImplementation(() => order.push('save'));
      chooseFile(pngFile());
      fireEvent.change(screen.getByLabelText('Gotowość na podopiecznego'), { target: { value: 'GOTOWY' } });

      fireEvent.click(screen.getByRole('button', { name: 'Zapisz zmiany' }));
      await waitFor(() => expect(onSave).toHaveBeenCalled());
      expect(order).toEqual(['photo', 'save']);
    });

    it('removes the stored photo only on Save', async () => {
      mockPhotoUrl = 'blob:stored';
      removePhoto.mockResolvedValue({ id: 1, has_photo: false, photo_updated_at: null });
      const { onClose } = renderPanel({ ...volunteer, has_photo: true, photo_updated_at: '2026-01-01T00:00:00Z' });

      fireEvent.click(screen.getByRole('button', { name: 'Usuń zdjęcie' }));
      expect(removePhoto).not.toHaveBeenCalled();
      expect(screen.queryByRole('img', { name: /Zdjęcie/ })).toBeNull();

      fireEvent.click(screen.getByRole('button', { name: 'Zapisz zmiany' }));
      await waitFor(() => expect(removePhoto).toHaveBeenCalledTimes(1));
      await waitFor(() => expect(onClose).toHaveBeenCalled());
    });

    it('can undo a pending removal', () => {
      mockPhotoUrl = 'blob:stored';
      renderPanel({ ...volunteer, has_photo: true, photo_updated_at: '2026-01-01T00:00:00Z' });
      fireEvent.click(screen.getByRole('button', { name: 'Usuń zdjęcie' }));
      fireEvent.click(screen.getByRole('button', { name: 'Cofnij usunięcie' }));
      expect(screen.getByRole('img', { name: /Zdjęcie/ })).toHaveAttribute('src', 'blob:stored');
      expect(screen.getByRole('button', { name: 'Zapisz zmiany' })).toBeDisabled();
    });

    it('rejects a wrong file type and an oversized file with a Polish message', () => {
      renderPanel();
      chooseFile(new File(['x'], 'plik.pdf', { type: 'application/pdf' }));
      expect(screen.getByRole('alert')).toHaveTextContent('Dozwolone formaty zdjęcia: JPG, PNG, WEBP');
      expect(screen.getByRole('button', { name: 'Zapisz zmiany' })).toBeDisabled();

      const big = new File(['x'], 'duze.png', { type: 'image/png' });
      Object.defineProperty(big, 'size', { value: 5 * 1024 * 1024 + 1 });
      chooseFile(big);
      expect(screen.getByRole('alert')).toHaveTextContent('zbyt duże');
      expect(uploadPhoto).not.toHaveBeenCalled();
    });

    it('keeps the panel open and skips saving fields when the upload fails', async () => {
      const { onSave, onClose } = renderPanel();
      uploadPhoto.mockRejectedValue(new Error('boom'));
      chooseFile(pngFile());
      fireEvent.change(screen.getByLabelText('Gotowość na podopiecznego'), { target: { value: 'GOTOWY' } });

      fireEvent.click(screen.getByRole('button', { name: 'Zapisz zmiany' }));
      await waitFor(() => expect(screen.getByRole('alert')).toHaveTextContent('Nie udało się zapisać zdjęcia.'));
      expect(onSave).not.toHaveBeenCalled();
      expect(onClose).not.toHaveBeenCalled();
    });

    it('test_form_photo_state_follows_responses: hook sees the server state after a save, not the stale prop', async () => {
      renderPanel();
      uploadPhoto.mockResolvedValue({ id: 1, has_photo: true, photo_updated_at: '2026-02-01T00:00:00Z' });
      chooseFile(pngFile());
      fireEvent.click(screen.getByRole('button', { name: 'Zapisz zmiany' }));
      await waitFor(() => expect(uploadPhoto).toHaveBeenCalled());

      await waitFor(() =>
        expect(photoHookArgs.at(-1)).toEqual({ id: 1, has_photo: true, photo_updated_at: '2026-02-01T00:00:00Z' }),
      );
    });

    it('does not apply a photo when the form fields are invalid', async () => {
      const { onSave } = renderPanel();
      chooseFile(pngFile());
      fireEvent.change(screen.getByLabelText('Email'), { target: { value: '' } });
      fireEvent.click(screen.getByRole('button', { name: 'Zapisz zmiany' }));
      await waitFor(() => expect(screen.getByLabelText('Email')).toBeInTheDocument());
      expect(uploadPhoto).not.toHaveBeenCalled();
      expect(onSave).not.toHaveBeenCalled();
    });
  });
});
