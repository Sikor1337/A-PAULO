import { fireEvent, render, screen, within } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import BeneficiariesPage from './BeneficiariesPage';

const make = (id: number, full_name: string, status: string) => ({
  id,
  full_name,
  address: 'ul. A',
  phone: 'tel',
  group: null,
  group_name: null,
  group_color: null,
  status,
  bo_enrolled: false,
});

const beneficiaries = [
  make(1, 'Ewa Zielińska', 'BYŁY'),
  make(2, 'Jan Nowak', 'OBECNY'),
  make(3, 'Anna Kowalska', 'OBECNY'),
  make(10, 'Adam Abacki', 'BYŁY'),
];

vi.mock('@/components/layout/PageShell', () => ({ default: ({ children }: { children: React.ReactNode }) => <div>{children}</div> }));
vi.mock('@/hooks/useBeneficiaries', () => ({
  useBeneficiaries: () => ({ data: beneficiaries, isLoading: false, save: { mutate: vi.fn(), isPending: false }, remove: { mutate: vi.fn() } }),
}));
vi.mock('@/hooks/useGroups', () => ({ useGroupList: () => ({ data: [] }) }));
vi.mock('@/hooks/usePermissions', () => ({ useHasPermission: () => ({ hasPermission: false }) }));

const table = () => within(screen.getByRole('table'));
const renderedNames = () => table().getAllByText(/^(Ewa|Jan|Anna|Adam) /).map((node) => node.textContent);

describe('BeneficiariesPage', () => {
  it('BeneficiariesPage sorts OBECNY first by default', () => {
    render(<BeneficiariesPage />);

    const order = renderedNames();
    expect(order.slice(0, 2)).toEqual(['Anna Kowalska', 'Jan Nowak']);
    expect(order.slice(2)).toEqual(['Adam Abacki', 'Ewa Zielińska']);
  });

  it('sorts the Nr column numerically after a header click', () => {
    render(<BeneficiariesPage />);

    fireEvent.click(table().getByText(/^Nr/));
    const ids = table().getAllByText(/^(1|2|3|10)$/).map((node) => node.textContent);
    expect(ids).toEqual(['1', '2', '3', '10']);
  });
});
