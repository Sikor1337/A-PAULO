import { render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { describe, expect, it, vi } from 'vitest';
import DashboardPage from './DashboardPage';

let beneficiaryCount: number | undefined = 1234;
const getAll = vi.fn();

vi.mock('@/components/layout/PageShell', () => ({
  default: ({ children }: { children: React.ReactNode }) => <div>{children}</div>,
}));
vi.mock('@/hooks/useBeneficiaries', () => ({
  useBeneficiaryCount: () => ({ data: beneficiaryCount }),
  useBeneficiaryList: () => getAll(),
}));
vi.mock('@/hooks/useVolunteers', () => ({ useVolunteerList: () => ({ data: [{}, {}] }) }));
vi.mock('@/hooks/useGroups', () => ({ useGroupList: () => ({ data: [{}] }) }));
vi.mock('@/stores/authStore', () => ({
  useAuthStore: () => ({ user: { first_name: 'Ala', email: 'a@x.pl' } }),
}));

const renderPage = () =>
  render(
    <MemoryRouter>
      <DashboardPage />
    </MemoryRouter>,
  );

describe('DashboardPage', () => {
  it('test_dashboard_uses_total_count', () => {
    renderPage();
    expect(screen.getByText('1234')).toBeInTheDocument();
    expect(getAll).not.toHaveBeenCalled();
  });

  it('shows zero while the count is unknown', () => {
    beneficiaryCount = undefined;
    renderPage();
    expect(screen.getByRole('link', { name: /Podopieczni/ })).toHaveTextContent('0');
  });
});
