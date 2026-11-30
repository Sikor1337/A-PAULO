import { useMemo } from 'react';
import { Link } from 'react-router-dom';
import { useBOCardAttachmentActions, useBOCardAttachments } from '@/hooks/useAttachments';
import {
  attachmentService,
  BO_CARD_ACCEPT,
  BO_CARD_MAX_SIZE_BYTES,
  BO_CARD_SUPPORTED_LABEL,
} from '@/services/attachmentService';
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
  const selectedGroupId: number | null = groupId;
  const { data: boCardAttachments = [], isFetching: isFetchingBOCards } = useBOCardAttachments(selectedGroupId, true);
  const { uploadBOCard, updateAttachment, deleteAttachment } = useBOCardAttachmentActions(selectedGroupId);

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
    return groupDetail.beneficiaries.flatMap((b) => b.volunteers.map((v) => ({ beneficiary: b, volunteer: v })));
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

  const attachmentActionsDisabled = uploadBOCard.isPending || updateAttachment.isPending || deleteAttachment.isPending;

  const handleBOCardSelected = (
    files: FileList | null,
    beneficiary: GroupBeneficiary,
    volunteer: AssignmentVolunteer,
    period: string,
  ) => {
    const file = files?.item(0);
    if (!file || selectedGroupId === null) return;
    if (file.size > BO_CARD_MAX_SIZE_BYTES) {
      appDialog.warning('Plik jest za duży. Maksymalny rozmiar to 10 MB.');
      return;
    }
    uploadBOCard.mutate({
      groupId: selectedGroupId,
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
    const nextName = (await appDialog.prompt('Nazwa pliku', { title: 'Zmień nazwę pliku', defaultValue: attachment.display_name, required: true }))?.trim();
    if (!nextName || nextName === attachment.display_name) return;
    updateAttachment.mutate({ id: attachment.id, data: { display_name: nextName } });
  };

  const handleDeleteAttachment = async (attachment: BOCardAttachment) => {
    if (!await appDialog.confirm(`Usunąć plik „${attachment.display_name}”?`, { title: 'Usuwanie pliku', confirmLabel: 'Usuń', tone: 'error' })) return;
    deleteAttachment.mutate(attachment.id);
  };

  const renderBOCardCell = (
    beneficiary: GroupBeneficiary,
    volunteer: AssignmentVolunteer,
    month: { key: string; label: string },
  ) => {
    const key = boCardKey(beneficiary.id, volunteer.id, month.key);
    const attachments = boCardAttachmentsByCell.get(key) ?? [];
    const fileInputId = `bo-file-${beneficiary.id}-${volunteer.id}-${month.key}`;
    const cameraInputId = `bo-camera-${beneficiary.id}-${volunteer.id}-${month.key}`;

    return (
      <div
        className={`flex min-h-[132px] flex-col gap-2 rounded-lg border px-2.5 py-2 text-left ${
          attachments.length ? 'border-emerald-200 bg-emerald-50/60' : 'border-dashed border-gray-200 bg-gray-50/70'
        }`}
      >
        <div className="flex items-center justify-between gap-2">
          <span className="text-xs font-black uppercase text-slate-600">{attachments.length ? `${attachments.length} plik` : 'Brak pliku'}</span>
          {isFetchingBOCards && <span className="h-2 w-2 rounded-full bg-amber-400" title="Odświeżanie" />}
        </div>

        <div className="max-h-44 min-h-8 space-y-1.5 overflow-y-auto pr-1">
          {attachments.map((attachment) => (
            <div key={attachment.id} className="rounded-md border border-white/70 bg-white px-2 py-1.5 shadow-sm">
              <p className="truncate text-xs font-bold text-gray-800" title={attachment.display_name}>
                {attachment.display_name}
              </p>
              <p className="text-xs text-slate-600">{formatAttachmentSize(attachment.size_bytes)}</p>
              <div className="mt-1 flex flex-wrap gap-1">
                <button
                  type="button"
                  onClick={() => handleViewAttachment(attachment)}
                  className="rounded bg-indigo-50 px-1.5 py-0.5 text-xs font-bold text-indigo-600 hover:bg-indigo-100"
                >
                  Podgląd
                </button>
                <button
                  type="button"
                  disabled={attachmentActionsDisabled}
                  onClick={() => handleRenameAttachment(attachment)}
                  className="rounded bg-gray-100 px-1.5 py-0.5 text-xs font-bold text-gray-600 hover:bg-gray-200 disabled:opacity-50"
                >
                  Zmień nazwę
                </button>
                <button
                  type="button"
                  disabled={attachmentActionsDisabled}
                  onClick={() => handleDeleteAttachment(attachment)}
                  className="rounded bg-rose-50 px-1.5 py-0.5 text-xs font-bold text-rose-600 hover:bg-rose-100 disabled:opacity-50"
                >
                  Usuń
                </button>
              </div>
            </div>
          ))}
        </div>

        <div className="mt-auto grid grid-cols-2 gap-1.5">
          <input
            id={fileInputId}
            type="file"
            accept={BO_CARD_ACCEPT}
            disabled={uploadBOCard.isPending}
            onChange={(e) => {
              handleBOCardSelected(e.currentTarget.files, beneficiary, volunteer, month.key);
              e.currentTarget.value = '';
            }}
            className="hidden"
          />
          <label
            htmlFor={fileInputId}
            className={`flex min-h-8 cursor-pointer items-center justify-center rounded-md px-2 text-xs font-black uppercase ${
              uploadBOCard.isPending ? 'bg-gray-100 text-gray-300' : 'bg-amber-500 text-white hover:bg-amber-600'
            }`}
          >
            Plik
          </label>

          <input
            id={cameraInputId}
            type="file"
            accept="image/*"
            capture="environment"
            disabled={uploadBOCard.isPending}
            onChange={(e) => {
              handleBOCardSelected(e.currentTarget.files, beneficiary, volunteer, month.key);
              e.currentTarget.value = '';
            }}
            className="hidden"
          />
          <label
            htmlFor={cameraInputId}
            className={`flex min-h-8 cursor-pointer items-center justify-center rounded-md px-2 text-xs font-black uppercase ${
              uploadBOCard.isPending ? 'bg-gray-100 text-gray-300' : 'bg-gray-900 text-white hover:bg-gray-800'
            }`}
          >
            Aparat
          </label>
        </div>
        <p className="text-xs leading-tight text-slate-600">{BO_CARD_SUPPORTED_LABEL}</p>
      </div>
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
          {boEligibleRows.length === 0 ? (
            <div className="text-center py-16 text-gray-300">
              <div className="text-5xl mb-4">💳</div>
              <p className="font-bold text-lg">Brak podopiecznych z przypisanym wolontariuszem</p>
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
                        {v.is_main ? 'Główny: ' : ''}
                        {v.full_name}
                      </button>
                    </div>
                    <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                      {months.map((m) => (
                        <div key={m.key}>
                          <p className="mb-1 text-xs font-black uppercase text-slate-600">{m.label}</p>
                          {renderBOCardCell(b, v, m)}
                        </div>
                      ))}
                    </div>
                  </article>
                ))}
              </div>

              <div className="hidden overflow-x-auto rounded-xl border border-slate-300 shadow-sm md:block">
                <table className="text-sm border-collapse w-full min-w-[1320px]">
                <thead className="[&_th]:border-b [&_th]:border-slate-300">
                  <tr className="border-b border-slate-200 bg-slate-100 text-xs uppercase tracking-wide text-slate-700">
                    <th className="px-3 py-2 text-left font-semibold border-r border-slate-200 w-36">Podopieczny</th>
                    <th className="px-3 py-2 text-left font-semibold border-r border-slate-200 w-36">Wolontariusz</th>
                    {months.map((m) => (
                      <th key={m.key} className="px-3 py-2 text-center font-semibold border-r border-slate-200 last:border-0 w-40">{m.label}</th>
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
                            className={`flex items-center gap-1.5 font-bold hover:underline text-left ${v.is_main ? 'text-amber-700' : 'text-gray-700'}`}
                          >
                            <span>{v.is_main ? '⭐' : '🙋'}</span>
                            <span>{v.full_name}</span>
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
    </div>
  );
};

export default GroupBoMatrix;
