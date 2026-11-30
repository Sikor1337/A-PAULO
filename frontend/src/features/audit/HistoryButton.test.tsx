import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import HistoryButton from './HistoryButton';
import { auditService } from '@/services/auditService';

vi.mock('@/services/auditService', () => ({
  auditService: { listHistory: vi.fn(), listInfoHistory: vi.fn() },
}));

const auditEvent = (id: number, created_at: string) => ({
  id,
  entity_type: 'PI_BENEFICIARY',
  entity_id: '1',
  action: 'UPDATE',
  actor_id: '9',
  actor_display_name: 'admin@x.pl',
  context_type: null,
  context_id: null,
  changes: {},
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

  it('merges info history and audit events newest first', async () => {
    vi.mocked(auditService.listHistory).mockResolvedValue([auditEvent(1, '2026-01-02T10:00:00Z')]);
    vi.mocked(auditService.listInfoHistory).mockResolvedValue([
      infoEntry(5, '2026-01-03T10:00:00Z', 'nowsza'),
      infoEntry(4, '2026-01-01T10:00:00Z', 'starsza'),
    ]);

    renderButton({ path: 'v1/beneficiaries/1/audit', infoHistoryPath: 'v1/beneficiaries/1/info-history' });

    await waitFor(() => expect(screen.getAllByTestId('history-item')).toHaveLength(3));
    const text = screen.getAllByTestId('history-item').map((node) => node.textContent ?? '');
    expect(text[0]).toContain('nowsza');
    expect(text[1]).toContain('Zaktualizowano');
    expect(text[2]).toContain('starsza');
  });

  it('puts the higher id first when dates are equal', async () => {
    vi.mocked(auditService.listInfoHistory).mockResolvedValue([
      infoEntry(1, '2026-01-01T10:00:00Z', 'pierwsza'),
      infoEntry(2, '2026-01-01T10:00:00Z', 'druga'),
    ]);

    renderButton({ infoHistoryPath: 'v1/beneficiaries/1/info-history' });

    await waitFor(() => expect(screen.getAllByTestId('history-item')).toHaveLength(2));
    expect(screen.getAllByTestId('history-item')[0].textContent).toContain('druga');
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
