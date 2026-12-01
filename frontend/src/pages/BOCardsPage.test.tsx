import { fireEvent, render, screen, within } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import BOCardsPage from './BOCardsPage';
import { useBOCardOverview } from '@/hooks/useAttachments';

vi.mock('@/components/layout/PageShell', () => ({ default: ({ children }: { children: React.ReactNode }) => <div>{children}</div> }));
const updateMutate = vi.hoisted(() => vi.fn());

vi.mock('@/hooks/useAttachments', () => ({
  useBOCardOverview: vi.fn(),
  useBOCardOverviewActions: () => ({
    updateAttachment: { mutate: updateMutate, isPending: false },
    deleteAttachment: { mutate: vi.fn(), isPending: false },
    downloadArchive: { mutate: vi.fn(), isPending: false },
  }),
}));
vi.mock('@/hooks/useUnsavedChanges', () => ({ useUnsavedChanges: vi.fn() }));
vi.mock('@/hooks/useGroups', () => ({ useGroupList: () => ({ data: [{ id: 2, name: 'Grupa B' }] }) }));
const canManageState = vi.hoisted(() => ({ value: false }));
vi.mock('@/hooks/usePermissions', () => ({
  useHasPermission: () => ({ hasPermission: canManageState.value }),
}));

const renderAt = (url: string) =>
  render(
    <MemoryRouter initialEntries={[url]}>
      <BOCardsPage />
    </MemoryRouter>,
  );

describe('BOCardsPage', () => {
  beforeEach(() => {
    canManageState.value = false;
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

  describe('comment cell', () => {
    const item = {
      id: 9,
      display_name: 'karta.pdf',
      original_filename: 'karta.pdf',
      description: 'Stary komentarz',
      period: '2026-12',
      size_bytes: 2048,
      created_at: '2026-12-01T10:00:00Z',
      group_name: 'Grupa B',
      beneficiary_name: 'Anna Nowak',
      volunteer_name: 'Jan Kowalski',
    };

    beforeEach(() => {
      canManageState.value = true;
      updateMutate.mockClear();
      vi.mocked(useBOCardOverview).mockReturnValue({
        data: { items: [item], total: 1 },
        isLoading: false,
        isFetching: false,
        isError: false,
        error: null,
      } as unknown as ReturnType<typeof useBOCardOverview>);
    });

    const table = () => within(screen.getByRole('table'));

    it('test_bo_cards_comment_is_read_only_until_edit_is_started', () => {
      renderAt('/bo-cards');
      expect(table().getByText('Stary komentarz')).toBeInTheDocument();
      expect(table().queryByRole('textbox')).toBeNull();
      expect(table().queryByRole('button', { name: 'Zapisz' })).toBeNull();

      fireEvent.click(table().getByRole('button', { name: 'Edytuj komentarz: karta.pdf' }));
      expect(table().getByRole('textbox')).toHaveValue('Stary komentarz');
    });

    it('test_bo_cards_comment_save_sends_trimmed_description', () => {
      renderAt('/bo-cards');
      fireEvent.click(table().getByRole('button', { name: 'Edytuj komentarz: karta.pdf' }));
      const save = table().getByRole('button', { name: 'Zapisz' });
      expect(save).toBeDisabled();

      fireEvent.change(table().getByRole('textbox'), { target: { value: '  Nowy komentarz ' } });
      fireEvent.click(save);
      expect(updateMutate).toHaveBeenCalledWith({ id: 9, data: { description: 'Nowy komentarz' } });
    });

    it('test_bo_cards_comment_cancel_and_escape_discard_changes', () => {
      renderAt('/bo-cards');
      fireEvent.click(table().getByRole('button', { name: 'Edytuj komentarz: karta.pdf' }));
      fireEvent.change(table().getByRole('textbox'), { target: { value: 'Zmiana' } });
      fireEvent.click(table().getByRole('button', { name: 'Anuluj' }));
      expect(table().getByText('Stary komentarz')).toBeInTheDocument();

      fireEvent.click(table().getByRole('button', { name: 'Edytuj komentarz: karta.pdf' }));
      expect(table().getByRole('textbox')).toHaveValue('Stary komentarz');
      fireEvent.keyDown(table().getByRole('textbox'), { key: 'Escape' });
      expect(table().queryByRole('textbox')).toBeNull();
      expect(updateMutate).not.toHaveBeenCalled();
    });
  });
});
