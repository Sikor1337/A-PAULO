import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { useBOCardAttachmentActions, useBOCardAttachments } from '@/hooks/useAttachments';
import {
  attachmentService,
  BO_CARD_ACCEPT,
  BO_CARD_MAX_SIZE_BYTES,
  BO_CARD_SUPPORTED_LABEL,
} from '@/services/attachmentService';
import Modal from '@/components/ui/Modal';
import { appDialog } from '@/lib/appDialog';
import { MONTHS_PL, boCardKey, formatAttachmentSize } from '@/features/groups/groupFormTypes';
import type {
  AssignmentVolunteer,
  Beneficiary,
  BOCardAttachment,
  GroupBeneficiary,
  GroupDetail,
  Volunteer,
} from '@/types';

interface GroupBoMatrixProps {
  groupId: number;
  groupDetail: GroupDetail | undefined;
  beneficiaries: Beneficiary[] | undefined;
  volunteers: Volunteer[] | undefined;
  setDetailBeneficiary: (beneficiary: Beneficiary | null) => void;
  setDetailVolunteer: (volunteer: Volunteer | null) => void;
}

/** Monthly BO-card upload matrix of one group, with a link to the BO-card archive filtered by it. */
const GroupBoMatrix = ({
  groupId,
  groupDetail,
  beneficiaries,
  volunteers,
  setDetailBeneficiary,
  setDetailVolunteer,
}: GroupBoMatrixProps) => {
  const { data: boCardAttachments = [] } = useBOCardAttachments(groupId, true);
  const { uploadBOCard, updateAttachment, deleteAttachment } = useBOCardAttachmentActions(groupId);

  const [activeCell, setActiveCell] = useState<{
    beneficiary: GroupBeneficiary;
    volunteer: AssignmentVolunteer;
    month: { key: string; label: string };
  } | null>(null);
  const [menuAttachmentId, setMenuAttachmentId] = useState<number | null>(null);

  const months = useMemo(() => {
    const now = new Date();
    return Array.from({ length: 6 }, (_, i) => {
      const d = new Date(now.getFullYear(), now.getMonth() - (5 - i), 1);
      return {
        key: `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`,
        label: `${MONTHS_PL[d.getMonth()]} ${String(d.getFullYear()).slice(2)}`,
      };
    });
  }, []);

  const boEligibleRows = useMemo(() => {
    if (!groupDetail?.beneficiaries) return [];
    return groupDetail.beneficiaries.flatMap((b) =>
      b.volunteers.map((v) => ({ beneficiary: b, volunteer: v })),
    );
  }, [groupDetail]);

  const boCardAttachmentsByCell = useMemo(() => {
    const map = new Map<string, BOCardAttachment[]>();
    boCardAttachments.forEach((attachment) => {
      if (!attachment.beneficiary_id || !attachment.volunteer_id || !attachment.period) return;
      const key = boCardKey(attachment.beneficiary_id, attachment.volunteer_id, attachment.period);
      map.set(key, [...(map.get(key) ?? []), attachment]);
    });
    return map;
  }, [boCardAttachments]);

  const attachmentActionsDisabled =
    uploadBOCard.isPending || updateAttachment.isPending || deleteAttachment.isPending;

  const handleBOCardSelected = (
    files: FileList | null,
    beneficiary: GroupBeneficiary,
    volunteer: AssignmentVolunteer,
    period: string,
  ) => {
    const file = files?.item(0);
    if (!file) return;
    if (file.size > BO_CARD_MAX_SIZE_BYTES) {
      appDialog.warning('Plik jest za duży. Maksymalny rozmiar to 10 MB.');
      return;
    }
    uploadBOCard.mutate({
      groupId,
      beneficiaryId: beneficiary.id,
      volunteerId: volunteer.id,
      period,
      file,
    });
  };

  const handleViewAttachment = async (attachment: BOCardAttachment) => {
    try {
      await attachmentService.openContent(attachment);
    } catch {
      appDialog.error('Nie udało się otworzyć pliku.');
    }
  };

  const handleRenameAttachment = async (attachment: BOCardAttachment) => {
    const nextName = (
      await appDialog.prompt('Nazwa pliku', {
        title: 'Zmień nazwę pliku',
        defaultValue: attachment.display_name,
        required: true,
      })
    )?.trim();
    if (!nextName || nextName === attachment.display_name) return;
    updateAttachment.mutate({ id: attachment.id, data: { display_name: nextName } });
  };

  const handleDeleteAttachment = async (attachment: BOCardAttachment) => {
    const confirmed = await appDialog.confirm(`Usunąć plik „${attachment.display_name}”?`, {
      title: 'Usuwanie pliku',
      confirmLabel: 'Usuń',
      tone: 'error',
    });
    if (!confirmed) return;
    deleteAttachment.mutate(attachment.id);
  };

  /** Compact icon cell (check = card present, plus = missing); clicking opens the upload / file dialog. */
  const renderBOCardCell = (
    beneficiary: GroupBeneficiary,
    volunteer: AssignmentVolunteer,
    month: { key: string; label: string },
  ) => {
    const attachments =
      boCardAttachmentsByCell.get(boCardKey(beneficiary.id, volunteer.id, month.key)) ?? [];
    const present = attachments.length > 0;
    return (
      <button
        type="button"
        onClick={() => setActiveCell({ beneficiary, volunteer, month })}
        aria-label={`${beneficiary.full_name}, ${volunteer.full_name}, ${month.label}: ${
          present ? 'jest' : 'brak'
        }`}
        title={present ? 'Karta dodana' : 'Dodaj kartę'}
        className={`min-h-11 sm:min-h-10 w-full rounded-lg border px-2 text-sm font-bold ${
          present
            ? 'border-emerald-200 bg-emerald-50 text-emerald-700 hover:bg-emerald-100'
            : 'border-dashed border-slate-300 bg-white text-slate-400 hover:border-indigo-300 hover:bg-indigo-50 hover:text-indigo-600'
        }`}
      >
        {present ? (
          <span className="inline-flex items-center justify-center gap-1.5">
            <svg viewBox="0 0 20 20" className="h-6 w-6" aria-hidden="true">
              <circle cx="10" cy="10" r="10" className="fill-emerald-500" />
              <path
                d="M5.5 10.5l3 3 6-6.5"
                fill="none"
                stroke="white"
                strokeWidth="2.2"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            </svg>
            {attachments.length > 1 && <span className="text-xs">{attachments.length}</span>}
          </span>
        ) : (
          <svg viewBox="0 0 20 20" className="mx-auto h-5 w-5" aria-hidden="true">
            <path
              d="M10 4v12M4 10h12"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
            />
          </svg>
        )}
      </button>
    );
  };

  const activeAttachments = activeCell
    ? (boCardAttachmentsByCell.get(
        boCardKey(activeCell.beneficiary.id, activeCell.volunteer.id, activeCell.month.key),
      ) ?? [])
    : [];

  const renderCellDialog = () => {
    if (!activeCell) return null;
    const { beneficiary, volunteer, month } = activeCell;
    const onPicked = (files: FileList | null) => {
      handleBOCardSelected(files, beneficiary, volunteer, month.key);
      setActiveCell(null);
    };
    const pickerClass = `flex min-h-11 sm:min-h-10 cursor-pointer items-center justify-center rounded-lg px-4 text-sm font-bold ${
      uploadBOCard.isPending ? 'bg-gray-100 text-gray-400' : ''
    }`;
    const closeDialog = () => {
      setMenuAttachmentId(null);
      setActiveCell(null);
    };
    const menuItemClass =
      'block w-full px-3 py-2 text-left text-sm font-semibold hover:bg-slate-50 disabled:opacity-50';

    return (
      <Modal onClose={closeDialog} maxWidth="max-w-sm">
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0">
            <p className="text-xs font-semibold text-slate-600">
              {month.label} · {groupDetail?.name ?? 'Grupa'}
            </p>
            <h3 className="text-base font-semibold text-slate-900">{beneficiary.full_name}</h3>
            <p className="text-sm text-slate-600">Wolontariusz: {volunteer.full_name}</p>
          </div>
          <button
            type="button"
            onClick={closeDialog}
            aria-label="Zamknij"
            className="-mr-2 flex h-9 w-9 shrink-0 items-center justify-center rounded-lg text-2xl leading-none text-slate-400 hover:bg-slate-100 hover:text-slate-600"
          >
            &times;
          </button>
        </div>

        {activeAttachments.length > 0 && (
          <ul className="mt-4 divide-y divide-slate-100 rounded-lg border border-slate-200">
            {activeAttachments.map((attachment) => (
              <li key={attachment.id} className="relative flex items-center gap-2 py-1 pl-3 pr-1">
                <button
                  type="button"
                  onClick={() => handleViewAttachment(attachment)}
                  title={`Podgląd: ${attachment.display_name}`}
                  className="min-h-11 sm:min-h-10 min-w-0 flex-1 text-left"
                >
                  <span className="block truncate text-sm font-semibold text-slate-800">
                    {attachment.display_name}
                  </span>
                  <span className="block text-xs text-slate-500">
                    {formatAttachmentSize(attachment.size_bytes)}
                  </span>
                </button>
                <button
                  type="button"
                  aria-label={`Opcje pliku: ${attachment.display_name}`}
                  aria-haspopup="menu"
                  aria-expanded={menuAttachmentId === attachment.id}
                  onClick={() =>
                    setMenuAttachmentId(menuAttachmentId === attachment.id ? null : attachment.id)
                  }
                  className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg text-xl font-bold leading-none text-slate-500 hover:bg-slate-100"
                >
                  &#8943;
                </button>
                {menuAttachmentId === attachment.id && (
                  <>
                    <button
                      type="button"
                      tabIndex={-1}
                      aria-hidden="true"
                      onClick={() => setMenuAttachmentId(null)}
                      className="fixed inset-0 z-10 cursor-default"
                    />
                    <div
                      role="menu"
                      className="absolute right-1 top-full z-20 w-44 overflow-hidden rounded-lg border border-slate-200 bg-white py-1 shadow-lg"
                    >
                      <button
                        type="button"
                        role="menuitem"
                        onClick={() => {
                          setMenuAttachmentId(null);
                          handleViewAttachment(attachment);
                        }}
                        className={`${menuItemClass} text-slate-700`}
                      >
                        Podgląd
                      </button>
                      <button
                        type="button"
                        role="menuitem"
                        disabled={attachmentActionsDisabled}
                        onClick={() => {
                          setMenuAttachmentId(null);
                          handleRenameAttachment(attachment);
                        }}
                        className={`${menuItemClass} text-slate-700`}
                      >
                        Zmień nazwę
                      </button>
                      <button
                        type="button"
                        role="menuitem"
                        disabled={attachmentActionsDisabled}
                        onClick={() => {
                          setMenuAttachmentId(null);
                          handleDeleteAttachment(attachment);
                        }}
                        className={`${menuItemClass} text-rose-700`}
                      >
                        Usuń
                      </button>
                    </div>
                  </>
                )}
              </li>
            ))}
          </ul>
        )}

        <div className="mt-4 grid grid-cols-2 gap-2">
          <input
            id="bo-file-input"
            type="file"
            accept={BO_CARD_ACCEPT}
            disabled={uploadBOCard.isPending}
            onChange={(e) => {
              onPicked(e.currentTarget.files);
              e.currentTarget.value = '';
            }}
            className="hidden"
          />
          <label htmlFor="bo-file-input" className={`${pickerClass} ${uploadBOCard.isPending ? '' : 'bg-indigo-600 text-white hover:bg-indigo-700'}`}>
            Wybierz plik
          </label>
          <input
            id="bo-camera-input"
            type="file"
            accept="image/*"
            capture="environment"
            disabled={uploadBOCard.isPending}
            onChange={(e) => {
              onPicked(e.currentTarget.files);
              e.currentTarget.value = '';
            }}
            className="hidden"
          />
          <label htmlFor="bo-camera-input" className={`${pickerClass} ${uploadBOCard.isPending ? '' : 'border border-slate-300 bg-white text-slate-800 hover:bg-slate-50'}`}>
            Aparat
          </label>
        </div>
        <p className="mt-2 text-center text-xs text-slate-500">{BO_CARD_SUPPORTED_LABEL}</p>
      </Modal>
    );
  };

  return (
    <div className="flex-1 overflow-auto px-4 pb-4 pt-3 sm:px-6">
      <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
        <p className="text-sm text-slate-600">Karty BO: {groupDetail?.name ?? 'Grupa'}</p>
        <Link to={`/bo-cards?group=${groupId}`} className="text-sm font-semibold text-indigo-700 underline">
          Otwórz archiwum kart BO tej grupy
        </Link>
      </div>
      <p className="mb-3 text-xs text-slate-600">
        Kliknij pole miesiąca: ✓ oznacza dodaną kartę, + brak karty. Możesz dodać zdjęcie z aparatu albo plik.
      </p>
      {boEligibleRows.length === 0 ? (
        <div className="text-center py-16 text-gray-300">
          <div className="text-5xl mb-4">💳</div>
          <p className="text-base font-semibold">Brak podopiecznych z przypisanym wolontariuszem</p>
          <p className="text-sm mt-2">Przypisz wolontariuszy do podopiecznych tej grupy.</p>
        </div>
      ) : (
        <>
          <div className="space-y-3 md:hidden">
            {boEligibleRows.map(({ beneficiary: b, volunteer: v }) => (
              <article key={`${b.id}-${v.id}`} className="rounded-lg border border-gray-200 bg-white p-4 shadow-sm">
                <div className="mb-3">
                  <button
                    type="button"
                    onClick={() => setDetailBeneficiary(beneficiaries?.find((fb) => fb.id === b.id) ?? null)}
                    className="text-left text-sm font-bold text-indigo-700 hover:underline"
                  >
                    {b.full_name}
                  </button>
                  <button
                    type="button"
                    onClick={() => setDetailVolunteer(volunteers?.find((fv) => fv.id === v.id) ?? null)}
                    className={`mt-1 block text-left text-sm font-bold hover:underline ${v.is_main ? 'text-amber-700' : 'text-gray-700'}`}
                  >
                    {v.is_main && <span className="sr-only">Główny: </span>}
                    {v.full_name}
                  </button>
                </div>
                <div className="grid grid-cols-3 gap-2">
                  {months.map((m) => (
                    <div key={m.key}>
                      <p className="mb-1 text-xs font-semibold text-slate-600">{m.label}</p>
                      {renderBOCardCell(b, v, m)}
                    </div>
                  ))}
                </div>
              </article>
            ))}
          </div>

          <div className="hidden overflow-x-auto rounded-xl border border-slate-300 shadow-sm md:block">
            <table className="text-sm border-collapse w-full min-w-[640px]">
              <thead className="[&_th]:border-b [&_th]:border-slate-300">
                <tr className="border-b border-slate-200 bg-slate-100 text-xs uppercase tracking-wide text-slate-700">
                  <th className="px-3 py-2 text-left font-semibold border-r border-slate-200 w-36">Podopieczny</th>
                  <th className="px-3 py-2 text-left font-semibold border-r border-slate-200 w-36">Wolontariusz</th>
                  {months.map((m) => (
                    <th key={m.key} className="px-3 py-2 text-center font-semibold border-r border-slate-200 last:border-0">{m.label}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {boEligibleRows.map(({ beneficiary: b, volunteer: v }, i) => {
                  const isFirst = boEligibleRows.findIndex((r) => r.beneficiary.id === b.id) === i;
                  const span = boEligibleRows.filter((r) => r.beneficiary.id === b.id).length;
                  return (
                    <tr key={`${b.id}-${v.id}`} className={`border-b border-gray-100 last:border-0 hover:bg-amber-50/40 transition-colors ${i % 2 === 0 ? 'bg-white' : 'bg-gray-50/30'}`}>
                      {isFirst && (
                        <td className="px-3 py-2.5 border-r border-gray-200 font-bold text-indigo-700 align-middle" rowSpan={span}>
                          <button
                            onClick={() => setDetailBeneficiary(beneficiaries?.find((fb) => fb.id === b.id) ?? null)}
                            className="hover:underline text-left leading-tight"
                          >
                            {b.full_name}
                          </button>
                        </td>
                      )}
                      <td className="px-3 py-2.5 border-r border-gray-200">
                        <button
                          onClick={() => setDetailVolunteer(volunteers?.find((fv) => fv.id === v.id) ?? null)}
                          className={`font-bold hover:underline text-left ${v.is_main ? 'text-amber-700' : 'text-gray-700'}`}
                          title={v.is_main ? 'Główny wolontariusz' : undefined}
                        >
                          {v.is_main && <span className="sr-only">Główny: </span>}
                          {v.full_name}
                        </button>
                      </td>
                      {months.map((m) => {
                        return (
                          <td key={m.key} className="px-2 py-2 align-top border-r border-gray-100 last:border-0">
                            {renderBOCardCell(b, v, m)}
                          </td>
                        );
                      })}
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </>
      )}
      {renderCellDialog()}
    </div>
  );
};

export default GroupBoMatrix;
