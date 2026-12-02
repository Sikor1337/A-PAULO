import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import VolunteerProfilePrompt from './VolunteerProfilePrompt';
import { useAuthStore } from '@/stores/authStore';
import { volunteerService } from '@/services/volunteerService';
import type { Volunteer, UserStatus } from '@/types';

vi.mock('@/services/volunteerService', () => ({
  volunteerService: { getMine: vi.fn(), createMine: vi.fn() },
}));

const getMine = vi.mocked(volunteerService.getMine);
const createMine = vi.mocked(volunteerService.createMine);

const signIn = (status: UserStatus) =>
  useAuthStore.setState({
    isAuthenticated: true,
    user: { id: 1, email: 'koord@example.com', first_name: 'Jan', last_name: 'Kowalski', status },
  });

const renderPrompt = () =>
  render(
    <QueryClientProvider client={new QueryClient({ defaultOptions: { queries: { retry: false } } })}>
      <VolunteerProfilePrompt />
    </QueryClientProvider>,
  );

describe('VolunteerProfilePrompt', () => {
  beforeEach(() => vi.clearAllMocks());
  afterEach(() => useAuthStore.setState({ user: null, isAuthenticated: false }));

  it('asks a staff account without a profile and prefills the name', async () => {
    signIn('regular');
    getMine.mockResolvedValue(null);

    renderPrompt();

    expect(await screen.findByRole('dialog')).toBeInTheDocument();
    expect(screen.getByLabelText(/Imię i nazwisko/)).toHaveValue('Jan Kowalski');
  });

  it('stays hidden when the account already has a profile', async () => {
    signIn('regular');
    getMine.mockResolvedValue({ id: 5 } as Volunteer);

    renderPrompt();

    await waitFor(() => expect(getMine).toHaveBeenCalled());
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
  });

  it('does not query or show for recruitment candidates', () => {
    signIn('new_volunteer');

    renderPrompt();

    expect(getMine).not.toHaveBeenCalled();
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
  });

  it('creates the profile and closes the dialog', async () => {
    signIn('admin');
    getMine.mockResolvedValue(null);
    createMine.mockImplementation(async () => {
      getMine.mockResolvedValue({ id: 9 } as Volunteer); // the refetch after creation sees the new profile
      return { id: 9 } as Volunteer;
    });

    renderPrompt();
    await screen.findByRole('dialog');
    fireEvent.change(screen.getByLabelText('Telefon (opcjonalnie)'), { target: { value: '+48 123 456 789' } });
    fireEvent.click(screen.getByRole('button', { name: 'Utwórz profil' }));

    await waitFor(() =>
      expect(createMine).toHaveBeenCalledWith({ full_name: 'Jan Kowalski', phone: '+48 123 456 789' }),
    );
    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument());
  });

  it('can be postponed', async () => {
    signIn('regular');
    getMine.mockResolvedValue(null);

    renderPrompt();
    await screen.findByRole('dialog');
    fireEvent.click(screen.getByRole('button', { name: 'Później' }));

    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
  });
});
