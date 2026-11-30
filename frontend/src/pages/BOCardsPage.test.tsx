import { render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import BOCardsPage from './BOCardsPage';
import { useBOCardOverview } from '@/hooks/useAttachments';

vi.mock('@/components/layout/PageShell', () => ({ default: ({ children }: { children: React.ReactNode }) => <div>{children}</div> }));
vi.mock('@/hooks/useAttachments', () => ({
  useBOCardOverview: vi.fn(),
  useBOCardOverviewActions: () => ({
    updateAttachment: { mutate: vi.fn(), isPending: false },
    deleteAttachment: { mutate: vi.fn(), isPending: false },
    downloadArchive: { mutate: vi.fn(), isPending: false },
  }),
}));
vi.mock('@/hooks/useUnsavedChanges', () => ({ useUnsavedChanges: vi.fn() }));
vi.mock('@/hooks/useGroups', () => ({ useGroupList: () => ({ data: [{ id: 2, name: 'Grupa B' }] }) }));
vi.mock('@/hooks/usePermissions', () => ({ useHasPermission: () => ({ hasPermission: false }) }));

const renderAt = (url: string) =>
  render(
    <MemoryRouter initialEntries={[url]}>
      <BOCardsPage />
    </MemoryRouter>,
  );

describe('BOCardsPage', () => {
  beforeEach(() => {
    vi.mocked(useBOCardOverview).mockReturnValue({
      data: { items: [], total: 0 },
      isLoading: false,
      isFetching: false,
      isError: false,
      error: null,
    } as unknown as ReturnType<typeof useBOCardOverview>);
  });

  it('test_bo_cards_applies_group_filter_from_url', () => {
    renderAt('/bo-cards?group=2');
    expect(vi.mocked(useBOCardOverview).mock.calls.at(-1)?.[0].groupId).toBe(2);
    expect(screen.getByText('Grupa: Grupa B')).toBeInTheDocument();
    expect(screen.getByRole('heading', { level: 1, name: 'Karty BO' }).className).not.toContain('uppercase');
  });

  it('ignores a non-numeric group parameter', () => {
    renderAt('/bo-cards?group=abc');
    expect(vi.mocked(useBOCardOverview).mock.calls.at(-1)?.[0].groupId).toBe('');
    expect(screen.queryByText(/^Grupa:/)).toBeNull();
  });
});
