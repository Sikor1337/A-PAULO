import { fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { appDialog } from '@/lib/appDialog';
import { attachmentService, BO_CARD_ACCEPT } from '@/services/attachmentService';
import type { BOCardAttachment, Beneficiary, GroupDetail, Volunteer } from '@/types';
import GroupBoMatrix from './GroupBoMatrix';

const hookState = vi.hoisted(() => ({
  attachments: [] as unknown[],
  uploadBOCard: { mutate: vi.fn(), isPending: false },
  updateAttachment: { mutate: vi.fn(), isPending: false },
  deleteAttachment: { mutate: vi.fn(), isPending: false },
}));

vi.mock('@/hooks/useAttachments', () => ({
  useBOCardAttachments: () => ({ data: hookState.attachments }),
  useBOCardAttachmentActions: () => ({
    uploadBOCard: hookState.uploadBOCard,
    updateAttachment: hookState.updateAttachment,
    deleteAttachment: hookState.deleteAttachment,
  }),
}));

vi.mock('@/lib/appDialog', () => ({
  appDialog: { warning: vi.fn(), error: vi.fn(), confirm: vi.fn(), prompt: vi.fn() },
}));

vi.mock('@/services/attachmentService', async (importOriginal) => {
  const actual = await importOriginal<typeof import('@/services/attachmentService')>();
  return { ...actual, attachmentService: { ...actual.attachmentService, openContent: vi.fn() } };
});

const GROUP_ID = 7;
const CURRENT_PERIOD = '2026-12';

const volunteerMain = { id: 10, full_name: 'Jan Kowalski', assignment_id: 1, is_main: true, volunteer_info: '' };
const volunteerOther = { id: 11, full_name: 'Ewa Zielińska', assignment_id: 2, is_main: false, volunteer_info: '' };

const groupDetail = {
  id: GROUP_ID,
  name: 'Grupa Alfa',
  leader: null,
  leader_name: null,
  beneficiary_count: 2,
  volunteer_count: 2,
  color: null,
  beneficiaries: [
    {
      id: 1,
      full_name: 'Anna Nowak',
      phone: null,
      address: '',
      status: 'active',
      current_info: null,
      volunteers: [volunteerMain, volunteerOther],
    },
    {
      id: 2,
      full_name: 'Piotr Lis',
      phone: null,
      address: '',
      status: 'active',
      current_info: null,
      volunteers: [volunteerMain],
    },
  ],
} satisfies GroupDetail;

const attachment: BOCardAttachment = {
  id: 55,
  context: 'bo_card',
  group_id: GROUP_ID,
  beneficiary_id: 1,
  volunteer_id: 10,
  period: CURRENT_PERIOD,
  display_name: 'karta.pdf',
  description: '',
  original_filename: 'karta.pdf',
  storage_backend: 'local',
  content_type: 'application/pdf',
  size_bytes: 2048,
  checksum_sha256: '',
  created_by_id: null,
  updated_by_id: null,
  created_at: '2026-12-01T10:00:00Z',
  updated_at: '2026-12-01T10:00:00Z',
};

const renderMatrix = () =>
  render(
    <MemoryRouter>
      <GroupBoMatrix
        groupId={GROUP_ID}
        groupDetail={groupDetail}
        beneficiaries={[] as Beneficiary[]}
        volunteers={[] as Volunteer[]}
        setDetailBeneficiary={vi.fn()}
        setDetailVolunteer={vi.fn()}
      />
    </MemoryRouter>,
  );

/** Cells and names are rendered twice (phone cards and desktop table); tests use the phone cards. */
const mobileCard = (index = 0) => screen.getAllByRole('article')[index]!;

const openCell = (name: RegExp | string, card = mobileCard()) => {
  const cell = within(card).getByRole('button', { name });
  cell.focus();
  fireEvent.click(cell);
  return cell;
};

/** The component only reads `item(0)`, so a minimal FileList stand-in is enough. */
const fileList = (...files: File[]) =>
  ({ length: files.length, item: (index: number) => files[index] ?? null }) as unknown as FileList;

const pickFile = (input: HTMLElement, file: File) => {
  fireEvent.change(input, { target: { files: fileList(file) } });
};

const openMenu = () => fireEvent.click(screen.getByRole('button', { name: /Opcje pliku/ }));

const pdf = (name = 'wybrany.pdf') => new File(['%PDF'], name, { type: 'application/pdf' });

describe('GroupBoMatrix', () => {
  beforeEach(() => {
    vi.useFakeTimers({ toFake: ['Date'] });
    vi.setSystemTime(new Date(2026, 11, 15));
    hookState.attachments = [];
    hookState.uploadBOCard = { mutate: vi.fn(), isPending: false };
    hookState.updateAttachment = { mutate: vi.fn(), isPending: false };
    hookState.deleteAttachment = { mutate: vi.fn(), isPending: false };
    vi.mocked(appDialog.warning).mockClear();
    vi.mocked(appDialog.error).mockClear();
    vi.mocked(appDialog.confirm).mockReset();
    vi.mocked(appDialog.prompt).mockReset();
    vi.mocked(attachmentService.openContent).mockReset();
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it('test_bo_matrix_cell_opens_dialog_for_present_and_missing', () => {
    hookState.attachments = [attachment];
    renderMatrix();

    openCell('Anna Nowak, Jan Kowalski, Gru 26: jest');
    let dialog = screen.getByRole('dialog');
    expect(within(dialog).getByText('Gru 26 · Grupa Alfa')).toBeInTheDocument();
    expect(within(dialog).getByRole('heading', { name: 'Anna Nowak' })).toBeInTheDocument();
    expect(within(dialog).getByText('Wolontariusz: Jan Kowalski')).toBeInTheDocument();
    expect(within(dialog).getByText('Aparat')).toBeInTheDocument();
    expect(within(dialog).getByText('Wybierz plik')).toBeInTheDocument();

    fireEvent.click(within(dialog).getByRole('button', { name: 'Zamknij' }));
    expect(screen.queryByRole('dialog')).toBeNull();

    openCell('Anna Nowak, Ewa Zielińska, Gru 26: brak', mobileCard(1));
    dialog = screen.getByRole('dialog');
    expect(within(dialog).getByText('Wolontariusz: Ewa Zielińska')).toBeInTheDocument();
  });

  it('test_bo_matrix_file_input_uploads_with_beneficiary_volunteer_period', () => {
    renderMatrix();
    const file = pdf();

    openCell('Anna Nowak, Jan Kowalski, Gru 26: brak');
    const input = screen.getByLabelText('Wybierz plik');
    expect(input).toHaveAttribute('accept', BO_CARD_ACCEPT);
    pickFile(input, file);

    expect(hookState.uploadBOCard.mutate).toHaveBeenCalledTimes(1);
    const payload = hookState.uploadBOCard.mutate.mock.calls[0]![0] as Record<string, unknown>;
    expect(payload).toMatchObject({
      groupId: GROUP_ID,
      beneficiaryId: 1,
      volunteerId: 10,
      period: CURRENT_PERIOD,
    });
    // The very same File object survives resetting the input value after the pick.
    expect(payload.file).toBe(file);
    expect(screen.queryByRole('dialog')).toBeNull();

    openCell('Piotr Lis, Jan Kowalski, Lip 26: brak', mobileCard(2));
    pickFile(screen.getByLabelText('Wybierz plik'), pdf('druga.pdf'));
    expect(hookState.uploadBOCard.mutate).toHaveBeenLastCalledWith(
      expect.objectContaining({ beneficiaryId: 2, volunteerId: 10, period: '2026-07' }),
    );
  });

  it('test_bo_matrix_camera_input_uploads_selected_file', () => {
    renderMatrix();
    const photo = new File(['img'], 'zdjecie.jpg', { type: 'image/jpeg' });

    openCell('Anna Nowak, Ewa Zielińska, Gru 26: brak', mobileCard(1));
    const camera = screen.getByLabelText('Aparat');
    expect(camera).toHaveAttribute('accept', 'image/*');
    expect(camera).toHaveAttribute('capture', 'environment');

    fireEvent.change(camera, { target: { files: fileList() } });
    expect(hookState.uploadBOCard.mutate).not.toHaveBeenCalled();

    openCell('Anna Nowak, Ewa Zielińska, Gru 26: brak', mobileCard(1));
    pickFile(screen.getByLabelText('Aparat'), photo);
    expect(hookState.uploadBOCard.mutate).toHaveBeenCalledTimes(1);
    expect(hookState.uploadBOCard.mutate).toHaveBeenCalledWith({
      groupId: GROUP_ID,
      beneficiaryId: 1,
      volunteerId: 11,
      period: CURRENT_PERIOD,
      file: photo,
    });
    expect(screen.queryByRole('dialog')).toBeNull();
  });

  it('test_bo_matrix_rejects_file_over_10mb', () => {
    renderMatrix();
    const limit = 10 * 1024 * 1024;
    const oversized = pdf('duzy.pdf');
    Object.defineProperty(oversized, 'size', { value: limit + 1 });

    openCell('Anna Nowak, Jan Kowalski, Gru 26: brak');
    pickFile(screen.getByLabelText('Wybierz plik'), oversized);
    expect(appDialog.warning).toHaveBeenCalledWith(expect.stringContaining('10 MB'));
    expect(hookState.uploadBOCard.mutate).not.toHaveBeenCalled();
    // The dialog closes together with the warning.
    expect(screen.queryByRole('dialog')).toBeNull();

    const atLimit = pdf('granica.pdf');
    Object.defineProperty(atLimit, 'size', { value: limit });
    openCell('Anna Nowak, Jan Kowalski, Gru 26: brak');
    pickFile(screen.getByLabelText('Wybierz plik'), atLimit);
    expect(hookState.uploadBOCard.mutate).toHaveBeenCalledTimes(1);
  });

  it('closes on Escape and on Zamknij and returns focus to the cell', () => {
    renderMatrix();

    const cell = openCell('Anna Nowak, Jan Kowalski, Gru 26: brak');
    expect(screen.getByRole('dialog')).toBeInTheDocument();
    fireEvent.keyDown(document, { key: 'Escape' });
    expect(screen.queryByRole('dialog')).toBeNull();
    expect(cell).toHaveFocus();

    cell.focus();
    fireEvent.click(cell);
    fireEvent.click(screen.getByRole('button', { name: 'Zamknij' }));
    expect(screen.queryByRole('dialog')).toBeNull();
    expect(cell).toHaveFocus();
  });

  it('test_bo_matrix_pending_upload_disables_pickers', () => {
    hookState.attachments = [attachment];
    hookState.uploadBOCard.isPending = true;
    renderMatrix();

    openCell('Anna Nowak, Jan Kowalski, Gru 26: jest');
    expect(screen.getByLabelText('Aparat')).toBeDisabled();
    expect(screen.getByLabelText('Wybierz plik')).toBeDisabled();
    openMenu();
    expect(screen.getByRole('menuitem', { name: 'Zmień nazwę' })).toBeDisabled();
    expect(screen.getByRole('menuitem', { name: 'Usuń' })).toBeDisabled();
  });

  describe('test_bo_matrix_attachment_actions_view_rename_delete', () => {
    beforeEach(() => {
      hookState.attachments = [attachment];
    });

    it('opens the attachment content and reports a failure', async () => {
      vi.mocked(attachmentService.openContent).mockResolvedValueOnce(undefined);
      renderMatrix();
      openCell('Anna Nowak, Jan Kowalski, Gru 26: jest');

      fireEvent.click(screen.getByRole('button', { name: /^karta\.pdf/ }));
      await waitFor(() => expect(attachmentService.openContent).toHaveBeenCalledWith(attachment));
      expect(appDialog.error).not.toHaveBeenCalled();

      vi.mocked(attachmentService.openContent).mockRejectedValueOnce(new Error('network'));
      openMenu();
      fireEvent.click(screen.getByRole('menuitem', { name: 'Podgląd' }));
      await waitFor(() => expect(appDialog.error).toHaveBeenCalledWith('Nie udało się otworzyć pliku.'));
    });

    it('renames only when the prompt returns a different non-empty name', async () => {
      renderMatrix();
      openCell('Anna Nowak, Jan Kowalski, Gru 26: jest');
      const rename = () => {
        openMenu();
        fireEvent.click(screen.getByRole('menuitem', { name: 'Zmień nazwę' }));
      };

      vi.mocked(appDialog.prompt).mockResolvedValueOnce(null);
      rename();
      vi.mocked(appDialog.prompt).mockResolvedValueOnce('karta.pdf');
      rename();
      await waitFor(() => expect(appDialog.prompt).toHaveBeenCalledTimes(2));
      expect(hookState.updateAttachment.mutate).not.toHaveBeenCalled();

      vi.mocked(appDialog.prompt).mockResolvedValueOnce('  nowa-nazwa.pdf ');
      rename();
      await waitFor(() =>
        expect(hookState.updateAttachment.mutate).toHaveBeenCalledWith({
          id: 55,
          data: { display_name: 'nowa-nazwa.pdf' },
        }),
      );
    });

    it('deletes only after confirmation', async () => {
      renderMatrix();
      openCell('Anna Nowak, Jan Kowalski, Gru 26: jest');
      const remove = () => {
        openMenu();
        fireEvent.click(screen.getByRole('menuitem', { name: 'Usuń' }));
      };

      vi.mocked(appDialog.confirm).mockResolvedValueOnce(false);
      remove();
      await waitFor(() => expect(appDialog.confirm).toHaveBeenCalledTimes(1));
      expect(hookState.deleteAttachment.mutate).not.toHaveBeenCalled();

      vi.mocked(appDialog.confirm).mockResolvedValueOnce(true);
      remove();
      await waitFor(() => expect(hookState.deleteAttachment.mutate).toHaveBeenCalledWith(55));
    });
  });

  it('test_bo_matrix_main_volunteer_has_accessible_marker', () => {
    renderMatrix();

    expect(within(mobileCard(0)).getByRole('button', { name: /Główny:\s*Jan Kowalski/ })).toBeInTheDocument();
    expect(within(mobileCard(1)).getByRole('button', { name: 'Ewa Zielińska' })).toBeInTheDocument();
    expect(within(mobileCard(1)).queryByRole('button', { name: /Główny/ })).toBeNull();

    const table = within(screen.getByRole('table'));
    expect(table.getAllByRole('button', { name: /Główny:\s*Jan Kowalski/ })).toHaveLength(2);
    expect(table.getByRole('button', { name: 'Ewa Zielińska' })).toBeInTheDocument();
  });
});
