import { act, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { MemoryRouter } from 'react-router-dom';
import BeneficiariesPage from './BeneficiariesPage';
import { appDialog } from '@/lib/appDialog';
import { beneficiaryService } from '@/services/beneficiaryService';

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

// The server returns the rows already filtered and sorted; the page renders them as given.
const beneficiaries = [
  make(3, 'Anna Kowalska', 'OBECNY'),
  make(2, 'Jan Nowak', 'OBECNY'),
  make(10, 'Adam Abacki', 'BYŁY'),
  make(1, 'Ewa Zielińska', 'BYŁY'),
];
const pageQuery = vi.fn();
let pageTotal = 120;

vi.mock('@/components/layout/PageShell', () => ({ default: ({ children }: { children: React.ReactNode }) => <div>{children}</div> }));
vi.mock('@/hooks/useBeneficiaries', () => ({
  useRenameBeneficiary: () => ({ mutateAsync: vi.fn() }),
  useBeneficiaries: () => ({ save: { mutate: vi.fn(), isPending: false }, remove: { mutate: vi.fn() } }),
  useBeneficiaryPage: (params: unknown) => {
    pageQuery(params);
    return {
      data: { items: beneficiaries, total: pageTotal, skip: 0, limit: 50 },
      isLoading: false,
      isError: false,
      refetch: vi.fn(),
    };
  },
}));
vi.mock('@/services/beneficiaryService', () => ({ beneficiaryService: { getAllPages: vi.fn() } }));
vi.mock('@/lib/appDialog', () => ({ appDialog: { error: vi.fn() } }));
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

const lastParams = () => pageQuery.mock.calls.at(-1)?.[0];

describe('BeneficiariesPage', () => {
  beforeEach(() => {
    pageTotal = 120;
  });

  it('BeneficiariesPage renders the server order and asks for status sort by default', () => {
    renderPage();

    expect(renderedNames()).toEqual(['Anna Kowalska', 'Jan Nowak', 'Adam Abacki', 'Ewa Zielińska']);
    expect(lastParams()).toMatchObject({ skip: 0, limit: 50, sort_by: 'status', sort_dir: 'asc' });
    expect(screen.getByText('1–50 z 120')).toBeInTheDocument();
  });

  it('test_beneficiaries_page_requests_server_params', async () => {
    renderPage('/beneficiaries?status=pozostali&bo=yes&group=4');
    expect(lastParams()).toMatchObject({
      group: 4,
      bo_enrolled: true,
      exclude_status: 'OBECNY',
    });
    expect(lastParams().status).toBeUndefined();

    fireEvent.click(screen.getByRole('columnheader', { name: /Adres/ }));
    expect(lastParams()).toMatchObject({ sort_by: 'address', sort_dir: 'asc' });

    fireEvent.change(screen.getByPlaceholderText(/Szukaj/), { target: { value: ' kowal ' } });
    await waitFor(() => expect(lastParams()).toMatchObject({ search: 'kowal', skip: 0 }));
  });

  it('test_beneficiaries_page_resets_page_on_filter', () => {
    renderPage();
    fireEvent.click(screen.getByRole('button', { name: 'Następna strona' }));
    expect(lastParams()).toMatchObject({ skip: 50 });

    fireEvent.click(screen.getByRole('button', { name: /Filtry/ }));
    fireEvent.change(screen.getByLabelText('Status'), { target: { value: 'obecni' } });
    expect(lastParams()).toMatchObject({ skip: 0, status: 'OBECNY' });

    fireEvent.click(screen.getByRole('button', { name: 'Następna strona' }));
    fireEvent.click(screen.getByRole('columnheader', { name: /Adres/ }));
    expect(lastParams()).toMatchObject({ skip: 0 });
  });

  it('test_beneficiaries_page_export_uses_all_pages', async () => {
    mockCanManage = true;
    vi.mocked(beneficiaryService.getAllPages).mockResolvedValue([]);
    const createUrl = vi.fn(() => 'blob:x');
    vi.stubGlobal('URL', { createObjectURL: createUrl, revokeObjectURL: vi.fn() });
    renderPage('/beneficiaries?bo=yes');
    fireEvent.click(screen.getByRole('button', { name: 'Więcej' }));
    await act(async () => {
      fireEvent.click(screen.getByRole('menuitem', { name: 'Eksport CSV' }));
    });
    expect(beneficiaryService.getAllPages).toHaveBeenCalledTimes(1);
    const args = vi.mocked(beneficiaryService.getAllPages).mock.calls[0]![0];
    expect(args).toMatchObject({ bo_enrolled: true, sort_by: 'status' });
    expect(args).not.toHaveProperty('skip');
    vi.unstubAllGlobals();
    mockCanManage = false;
  });

  it('test_beneficiaries_page_export_error_blocks_and_alerts', async () => {
    mockCanManage = true;
    vi.mocked(beneficiaryService.getAllPages).mockRejectedValue(new Error('boom'));
    renderPage();
    fireEvent.click(screen.getByRole('button', { name: 'Więcej' }));
    await act(async () => {
      fireEvent.click(screen.getByRole('menuitem', { name: 'Eksport CSV' }));
    });
    await waitFor(() => expect(appDialog.error).toHaveBeenCalledTimes(1));
    fireEvent.click(screen.getByRole('button', { name: 'Więcej' }));
    expect(screen.getByRole('menuitem', { name: 'Eksport CSV' })).not.toBeDisabled();
    mockCanManage = false;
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
    expect(lastParams()).toMatchObject({ status: 'OBECNY', bo_enrolled: false });
    expect(screen.getByText('BO: NIE')).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'Wyczyść filtry' }));
    expect(screen.queryByText('BO: NIE')).toBeNull();
  });

  it('ignores unknown filter values from the URL', () => {
    renderPage('/beneficiaries?status=bogus&group=abc&bo=maybe');
    expect(lastParams()).toMatchObject({ group: undefined, bo_enrolled: undefined, status: undefined });
    expect(screen.queryByRole('button', { name: 'Wyczyść filtry' })).toBeNull();
  });
});
