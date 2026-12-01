import { fireEvent, render, screen, within } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { MemoryRouter } from 'react-router-dom';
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
let mockCanManage = false;
vi.mock('@/hooks/usePermissions', () => ({ useHasPermission: () => ({ hasPermission: mockCanManage }) }));
vi.mock('@/features/audit/HistoryButton', () => ({
  default: () => null,
  HistoryPanel: () => <div>Panel historii</div>,
  HistoryDialog: () => null,
}));
vi.mock('@/features/beneficiaries/BeneficiaryFormPanel', () => ({ default: () => <div>Formularz podopiecznego</div> }));

const renderPage = (url = '/beneficiaries') =>
  render(
    <MemoryRouter initialEntries={[url]}>
      <BeneficiariesPage />
    </MemoryRouter>,
  );

const table = () => within(screen.getByRole('table'));
const renderedNames = () => table().getAllByText(/^(Ewa|Jan|Anna|Adam) /).map((node) => node.textContent);

describe('BeneficiariesPage', () => {
  it('BeneficiariesPage sorts OBECNY first by default', () => {
    renderPage();

    const order = renderedNames();
    expect(order.slice(0, 2)).toEqual(['Anna Kowalska', 'Jan Nowak']);
    expect(order.slice(2)).toEqual(['Adam Abacki', 'Ewa Zielińska']);
  });

  it('test_beneficiaries_page_header_has_no_emoji_or_uppercase', () => {
    mockCanManage = false;
    renderPage();
    const h1 = screen.getByRole('heading', { level: 1, name: 'Podopieczni' });
    expect(h1.className).not.toContain('uppercase');
    expect(screen.queryByRole('button', { name: 'Więcej' })).toBeNull();
    mockCanManage = true;
  });

  it('puts export and import in the "Więcej" menu for managers', () => {
    mockCanManage = true;
    renderPage();
    fireEvent.click(screen.getByRole('button', { name: 'Więcej' }));
    expect(screen.getByRole('menuitem', { name: 'Eksport CSV' })).toBeInTheDocument();
    expect(screen.getByRole('menuitem', { name: 'Import CSV' })).toBeInTheDocument();
    mockCanManage = false;
  });

  it('test_beneficiaries_row_click_opens_drawer_with_tabs', () => {
    mockCanManage = true;
    renderPage();
    fireEvent.click(table().getByText('Jan Nowak'));
    const drawer = screen.getByRole('dialog', { name: 'Jan Nowak' });
    expect(within(drawer).getByRole('tab', { name: 'Szczegóły' })).toBeInTheDocument();
    fireEvent.click(within(drawer).getByRole('tab', { name: 'Historia' }));
    expect(screen.getByText('Panel historii')).toBeInTheDocument();
    fireEvent.click(within(drawer).getByRole('button', { name: 'Edytuj' }));
    expect(screen.getByText('Formularz podopiecznego')).toBeInTheDocument();
    mockCanManage = false;
  });

  it('test_beneficiaries_filters_restore_from_url', () => {
    renderPage('/beneficiaries?status=obecni&bo=no');
    expect(renderedNames()).toEqual(['Anna Kowalska', 'Jan Nowak']);
    expect(screen.getByText('BO: NIE')).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'Wyczyść filtry' }));
    expect(screen.queryByText('BO: NIE')).toBeNull();
  });

  it('ignores unknown filter values from the URL', () => {
    renderPage('/beneficiaries?status=bogus&group=abc&bo=maybe');
    expect(renderedNames()).toHaveLength(4);
    expect(screen.queryByRole('button', { name: 'Wyczyść filtry' })).toBeNull();
  });
});
