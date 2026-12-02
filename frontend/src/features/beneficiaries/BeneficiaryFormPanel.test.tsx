import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import BeneficiaryFormPanel from './BeneficiaryFormPanel';
import type { Beneficiary } from '@/types';

// The unsaved-changes guard needs a data router; the panel logic is what is under test here.
vi.mock('@/hooks/useUnsavedChanges', () => ({ useUnsavedChanges: () => () => Promise.resolve(true) }));

const beneficiary: Beneficiary = {
  id: 5,
  full_name: 'Adam Adamski',
  address: 'Misjonarska 55',
  phone: '123456999',
  family_phone: '098 765 432',
  description: 'Opis',
  group: 3,
  group_name: 'Grupa A',
  group_color: '#336699',
  status: 'OBECNY',
  bo_enrolled: true,
  current_info: 'Zdrowy',
  created_at: '2026-01-01T00:00:00Z',
  updated_at: '2026-01-01T00:00:00Z',
};

vi.mock('@/hooks/useGroups', () => ({ useGroupList: () => ({ data: [{ id: 3, name: 'Grupa A' }, { id: 4, name: 'Grupa B' }] }),
}));

const renderPanel = (b: Beneficiary | null = beneficiary) => {
  const onSave = vi.fn();
  const onClose = vi.fn();
  render(
    <MemoryRouter>
      <BeneficiaryFormPanel beneficiary={b} onClose={onClose} onSave={onSave} isPending={false} />
    </MemoryRouter>,
  );
  return { onSave, onClose };
};

describe('BeneficiaryFormPanel', () => {
  beforeEach(() => vi.clearAllMocks());

  it('shows who is edited and links labels to their fields', () => {
    renderPanel();
    expect(screen.getByRole('heading', { name: 'Adam Adamski' })).toBeInTheDocument();
    expect(screen.getByText('Edytujesz podopiecznego')).toBeInTheDocument();
    expect(screen.getByLabelText('Adres')).toHaveValue('Misjonarska 55');
    expect(screen.getByLabelText(/Opis podopiecznego/)).toHaveValue('Opis');
  });

  it('keeps Save disabled until something changes', () => {
    renderPanel();
    const save = screen.getByRole('button', { name: 'Zapisz zmiany' });
    expect(save).toBeDisabled();
    expect(screen.getByText('Brak zmian')).toBeInTheDocument();
    fireEvent.change(screen.getByLabelText('Adres'), { target: { value: 'Nowa 1' } });
    expect(save).toBeEnabled();
    expect(screen.getByText('Niezapisane zmiany')).toBeInTheDocument();
  });

  it('changes and clears the group with the dropdown', async () => {
    const { onSave } = renderPanel();
    const select = screen.getByLabelText('Grupa');
    expect(select).toHaveValue('3');

    fireEvent.change(select, { target: { value: '4' } });
    fireEvent.click(screen.getByRole('button', { name: 'Zapisz zmiany' }));
    await waitFor(() => expect(onSave).toHaveBeenCalledTimes(1));
    expect(onSave.mock.calls[0][0].data.group).toBe(4);

    fireEvent.change(select, { target: { value: '' } });
    fireEvent.click(screen.getByRole('button', { name: 'Zapisz zmiany' }));
    await waitFor(() => expect(onSave).toHaveBeenCalledTimes(2));
    expect(onSave.mock.calls[1][0].data.group).toBeNull();
  });

  it('formats a bare 9-digit phone on blur', async () => {
    const { onSave } = renderPanel();
    const phone = screen.getByLabelText('Telefon');
    fireEvent.focus(phone);
    fireEvent.blur(phone);
    fireEvent.change(screen.getByLabelText('Adres'), { target: { value: 'Nowa 1' } });
    fireEvent.click(screen.getByRole('button', { name: 'Zapisz zmiany' }));
    await waitFor(() => expect(onSave).toHaveBeenCalledTimes(1));
    const { id, data } = onSave.mock.calls[0][0];
    expect(id).toBe(5);
    expect(data.phone).toBe('123 456 999');
    expect(data.address).toBe('Nowa 1');
  });

  it('does not require the family phone but still validates it when filled', async () => {
    const { onSave } = renderPanel();
    const family = screen.getByLabelText('Telefon do rodziny');
    expect(family).not.toBeRequired();

    fireEvent.change(family, { target: { value: '' } });
    fireEvent.change(screen.getByLabelText('Adres'), { target: { value: 'Nowa 1' } });
    fireEvent.click(screen.getByRole('button', { name: 'Zapisz zmiany' }));
    await waitFor(() => expect(onSave).toHaveBeenCalledTimes(1));
    expect(onSave.mock.calls[0][0].data.family_phone).toBe('');

    fireEvent.change(family, { target: { value: '12' } });
    fireEvent.click(screen.getByRole('button', { name: 'Zapisz zmiany' }));
    expect(await screen.findByText(/Podaj prawidłowy polski numer/)).toBeInTheDocument();
    expect(onSave).toHaveBeenCalledTimes(1);
  });

  it('changes the status with the dropdown', async () => {
    const { onSave } = renderPanel();
    fireEvent.change(screen.getByLabelText('Status'), { target: { value: 'DPS_ZOL' } });
    fireEvent.click(screen.getByRole('button', { name: 'Zapisz zmiany' }));
    await waitFor(() => expect(onSave).toHaveBeenCalled());
    expect(onSave.mock.calls[0]?.[0].data.status).toBe('DPS_ZOL');
  });

  it('switches between the basic data and notes tabs without losing edits', async () => {
    const { onSave } = renderPanel();
    expect(screen.getByRole('tab', { name: 'Dane podstawowe' })).toHaveAttribute('aria-selected', 'true');
    expect(screen.getByLabelText('Adres')).toBeVisible();
    expect(screen.getByLabelText(/Opis podopiecznego/)).not.toBeVisible();

    fireEvent.change(screen.getByLabelText('Adres'), { target: { value: 'Nowa 1' } });
    fireEvent.click(screen.getByRole('tab', { name: 'Notatki' }));
    expect(screen.getByLabelText(/Opis podopiecznego/)).toBeVisible();
    expect(screen.getByLabelText('Adres')).not.toBeVisible();
    fireEvent.change(screen.getByLabelText('Bieżące informacje'), { target: { value: 'Lepiej' } });

    fireEvent.click(screen.getByRole('button', { name: 'Zapisz zmiany' }));
    await waitFor(() => expect(onSave).toHaveBeenCalled());
    expect(onSave.mock.calls[0][0].data).toMatchObject({ address: 'Nowa 1', current_info: 'Lepiej' });
  });

  it('returns to the basic tab when saving from notes with a required field empty', async () => {
    const { onSave } = renderPanel();
    fireEvent.change(screen.getByLabelText('Adres'), { target: { value: '' } });
    fireEvent.click(screen.getByRole('tab', { name: 'Notatki' }));
    fireEvent.click(screen.getByRole('button', { name: 'Zapisz zmiany' }));
    await waitFor(() => expect(screen.getByRole('tab', { name: /Dane podstawowe/ })).toHaveAttribute('aria-selected', 'true'));
    expect(screen.getByLabelText('Adres')).toBeVisible();
    expect(onSave).not.toHaveBeenCalled();
  });

  it('validates on blur and blocks saving an empty new record', async () => {
    const { onSave } = renderPanel(null);
    expect(screen.getByRole('heading', { name: 'Nowy podopieczny' })).toBeInTheDocument();
    const address = screen.getByLabelText('Adres');
    fireEvent.focus(address);
    fireEvent.blur(address);
    expect(await screen.findByText('Adres jest wymagany')).toBeInTheDocument();
    expect(address).toHaveAttribute('aria-invalid', 'true');
    fireEvent.click(screen.getByRole('button', { name: 'Zapisz zmiany' }));
    await waitFor(() => expect(screen.getByText('Imię i nazwisko jest wymagane')).toBeInTheDocument());
    expect(onSave).not.toHaveBeenCalled();
  });
});
