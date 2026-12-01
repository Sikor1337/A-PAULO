import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import VolunteerFormPanel from './VolunteerFormPanel';
import type { Volunteer } from '@/types';

// The unsaved-changes guard needs a data router; the panel logic is what is under test here.
vi.mock('@/hooks/useUnsavedChanges', () => ({ useUnsavedChanges: () => () => Promise.resolve(true) }));
vi.mock('@/hooks/useFunctions', () => ({
  useFunctions: () => ({ data: [], save: { mutate: vi.fn(), isPending: false } }),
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
} as unknown as Volunteer;

const renderPanel = (v: Volunteer | null = volunteer) => {
  const onSave = vi.fn();
  render(<VolunteerFormPanel volunteer={v} onClose={vi.fn()} onSave={onSave} isPending={false} />);
  return { onSave };
};

describe('VolunteerFormPanel', () => {
  beforeEach(() => vi.clearAllMocks());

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
});
