import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import HistoryButton from './HistoryButton';
import { auditService } from '@/services/auditService';

vi.mock('@/services/auditService', () => ({
  auditService: { listHistory: vi.fn(), listInfoHistory: vi.fn() },
}));

const auditEvent = (id: number, created_at: string, changes: Record<string, unknown> = {}) => ({
  id,
  entity_type: 'PI_BENEFICIARY',
  entity_id: '1',
  action: 'UPDATE',
  actor_id: '9',
  actor_display_name: 'admin@x.pl',
  context_type: null,
  context_id: null,
  changes,
  created_at,
});

const infoEntry = (id: number, created_at: string, previous_value: string) => ({
  id,
  field: 'current_info',
  previous_value,
  created_at,
  author_display_name: 'admin@x.pl',
});

const renderButton = (props: { path?: string; infoHistoryPath?: string }) => {
  const queryClient = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  render(
    <QueryClientProvider client={queryClient}>
      <HistoryButton entityName="Jan" {...props} />
    </QueryClientProvider>,
  );
  fireEvent.click(screen.getByRole('button', { name: 'Historia' }));
};

describe('HistoryButton', () => {
  beforeEach(() => vi.clearAllMocks());

  it('lists fields with version counts and shows the newest version first', async () => {
    vi.mocked(auditService.listHistory).mockResolvedValue([
      auditEvent(2, '2026-01-02T10:00:00Z', { current_info: { old: 'Pierwsza', new: 'Druga' }, phone: { old: '1', new: '2' } }),
      auditEvent(1, '2026-01-01T10:00:00Z', { current_info: { old: '', new: 'Pierwsza' } }),
    ]);

    renderButton({ path: 'v1/beneficiaries/1/audit' });

    const picker = await screen.findByRole('button', { name: /Bieżące informacje/ });
    expect(picker).toHaveAttribute('aria-current', 'true');
    expect(screen.getByRole('button', { name: /Telefon/ })).toBeInTheDocument();
    const versions = screen.getAllByTestId('history-version');
    expect(versions[0]).toHaveTextContent('Druga');
    expect(versions[0]).toHaveTextContent('Obecna');
    expect(versions[1]).toHaveTextContent('Pierwsza');
  });

  it('switches fields; every field shows only its values, newest first', async () => {
    vi.mocked(auditService.listHistory).mockResolvedValue([
      auditEvent(2, '2026-01-02T10:00:00Z', { current_info: { old: 'A', new: 'B' }, phone: { old: '111', new: '222' } }),
      auditEvent(1, '2026-01-01T10:00:00Z', { current_info: { old: '', new: 'A' } }),
    ]);

    renderButton({ path: 'v1/beneficiaries/1/audit' });
    await screen.findByRole('button', { name: /Bieżące informacje/ });

    expect(screen.getAllByTestId('history-version')[0]).toHaveTextContent('B');
    expect(screen.queryByRole('button', { name: 'Od najstarszej' })).toBeNull();

    fireEvent.click(screen.getByRole('button', { name: /Telefon/ }));
    const phone = screen.getAllByTestId('history-version');
    expect(phone).toHaveLength(2);
    expect(phone[0]).toHaveTextContent('222');
    expect(phone[1]).toHaveTextContent('111');
    expect(phone[1]).toHaveTextContent('Przed pierwszą zmianą');
  });

  it('shows the value from before the first recorded change as the first version', async () => {
    vi.mocked(auditService.listHistory).mockResolvedValue([
      auditEvent(1, '2026-01-02T10:00:00Z', { full_name: { old: 'Teresa Zielińska', new: 'Teresa Zielińskaxxxx' } }),
    ]);

    renderButton({ path: 'v1/beneficiaries/1/audit' });

    await waitFor(() => expect(screen.getAllByTestId('history-version')).toHaveLength(2));
    const versions = screen.getAllByTestId('history-version');
    expect(versions[0]).toHaveTextContent('Teresa Zielińskaxxxx');
    expect(versions[1]).toHaveTextContent('Teresa Zielińska');
    expect(versions[1]).toHaveTextContent('Przed pierwszą zmianą');
  });

  it('uses information history as versions when there is no audit for the field', async () => {
    vi.mocked(auditService.listInfoHistory).mockResolvedValue([
      infoEntry(5, '2026-01-03T10:00:00Z', 'nowsza'),
      infoEntry(4, '2026-01-01T10:00:00Z', 'starsza'),
    ]);

    renderButton({ infoHistoryPath: 'v1/beneficiaries/1/info-history' });

    await waitFor(() => expect(screen.getAllByTestId('history-version')).toHaveLength(2));
    const versions = screen.getAllByTestId('history-version');
    expect(versions[0]).toHaveTextContent('nowsza');
    expect(versions[1]).toHaveTextContent('starsza');
    expect(screen.queryByText('Obecna')).toBeNull();
  });

  it('does not show the same note twice when audit and information history both have it', async () => {
    vi.mocked(auditService.listHistory).mockResolvedValue([
      auditEvent(1, '2026-01-02T10:00:00Z', { current_info: { old: 'stara', new: 'nowa' } }),
    ]);
    vi.mocked(auditService.listInfoHistory).mockResolvedValue([infoEntry(1, '2026-01-02T10:00:00Z', 'stara')]);

    renderButton({ path: 'v1/beneficiaries/1/audit', infoHistoryPath: 'v1/beneficiaries/1/info-history' });

    await waitFor(() => expect(screen.getAllByTestId('history-version')).toHaveLength(2));
    expect(screen.getAllByTestId('history-version')[0]).toHaveTextContent('nowa');
    expect(screen.getAllByTestId('history-version')[1]).toHaveTextContent('stara');
  });

  it('shows events without field changes under "Inne zdarzenia"', async () => {
    vi.mocked(auditService.listHistory).mockResolvedValue([auditEvent(1, '2026-01-02T10:00:00Z')]);

    renderButton({ path: 'v1/beneficiaries/1/audit' });

    await screen.findByRole('button', { name: /Inne zdarzenia/ });
    expect(screen.getByTestId('history-version')).toHaveTextContent('Zaktualizowano');
  });

  it('shows available entries when one source fails', async () => {
    vi.mocked(auditService.listHistory).mockRejectedValue(new Error('403'));
    vi.mocked(auditService.listInfoHistory).mockResolvedValue([infoEntry(1, '2026-01-01T10:00:00Z', 'zachowana')]);

    renderButton({ path: 'v1/beneficiaries/1/audit', infoHistoryPath: 'v1/beneficiaries/1/info-history' });

    await waitFor(() => expect(screen.getByRole('alert')).toHaveTextContent('niedostępna'));
    expect(screen.getByText(/zachowana/)).toBeInTheDocument();
    expect(auditService.listHistory).toHaveBeenCalledTimes(1);
  });

  it('test_history_closes_on_escape_and_backdrop', async () => {
    vi.mocked(auditService.listHistory).mockResolvedValue([]);
    renderButton({ path: 'v1/beneficiaries/1/audit' });
    expect(screen.getByRole('dialog')).toBeInTheDocument();
    fireEvent.click(screen.getByRole('heading', { name: /Historia: Jan/ }));
    expect(screen.getByRole('dialog')).toBeInTheDocument();
    fireEvent.keyDown(document, { key: 'Escape' });
    expect(screen.queryByRole('dialog')).toBeNull();

    fireEvent.click(screen.getByRole('button', { name: 'Historia' }));
    fireEvent.click(screen.getByRole('presentation'));
    expect(screen.queryByRole('dialog')).toBeNull();
  });
});
