import { useState } from 'react';
import InlineEditableText from '@/components/ui/InlineEditableText';
import HistoryButton from '@/features/audit/HistoryButton';
import { GROUP_TABLE_HEADERS } from '@/features/groups/groupTableColumns';
import {
  assignmentHistoryPath,
  beneficiaryHistoryPath,
  emptyVolunteer,
  newRowId,
} from '@/features/groups/groupFormTypes';
import type { BeneficiaryRow, VolunteerEntry } from '@/features/groups/groupFormTypes';
import type { AssignmentVolunteer, Beneficiary, GroupBeneficiary, GroupDetail, Volunteer } from '@/types';

/** Fixed column widths so long free text wraps inside its cell instead of widening the table. */
const READ_COLUMN_WIDTHS = ['w-[18%]', 'w-[32%]', 'w-[18%]', 'w-[32%]'] as const;

interface GroupAssignmentsProps {
  isEditing: boolean;
  groupDetail: GroupDetail | undefined;
  selectedGroupId: number | null;
  beneficiaries: Beneficiary[] | undefined;
  volunteers: Volunteer[] | undefined;
  benRows: BeneficiaryRow[];
  setBenRows: React.Dispatch<React.SetStateAction<BeneficiaryRow[]>>;
  setFormDirty: (dirty: boolean) => void;
  setDetailBeneficiary: (beneficiary: Beneficiary | null) => void;
  setDetailVolunteer: (volunteer: Volunteer | null) => void;
  addVolunteer: (benId: string) => void;
  removeVolunteer: (benId: string, volId: string) => void;
  removeBenRow: (benId: string) => void;
  updateCurrentInfo: (benId: string, value: string) => void;
  updateVolunteer: (benId: string, volId: string, patch: Partial<VolunteerEntry>) => void;
  toggleMain: (benId: string, volId: string) => void;
  /** Saves one free-text field from the read-only view (volunteerId null = beneficiary's current info). */
  onInlineSave: (beneficiaryId: number, volunteerId: number | null, value: string) => Promise<unknown>;
  canEditCurrentInfo: boolean;
  canEditVolunteerInfo: boolean;
}

/** Beneficiary/volunteer assignments of a group: read-only preview or editable table. */
const GroupAssignments = ({
  isEditing,
  groupDetail,
  selectedGroupId,
  beneficiaries,
  volunteers,
  benRows,
  setBenRows,
  setFormDirty,
  setDetailBeneficiary,
  setDetailVolunteer,
  addVolunteer,
  removeVolunteer,
  removeBenRow,
  updateCurrentInfo,
  updateVolunteer,
  toggleMain,
  onInlineSave,
  canEditCurrentInfo,
  canEditVolunteerInfo,
}: GroupAssignmentsProps) => {
  const [showBeneficiaryPicker, setShowBeneficiaryPicker] = useState(false);
  const [beneficiaryPickerSearch, setBeneficiaryPickerSearch] = useState('');

  const renderCurrentInfo = (b: GroupBeneficiary) => (
    <>
      <InlineEditableText
        text={b.current_info ?? ''}
        canEdit={canEditCurrentInfo && b.current_info !== null}
        onSave={(value) => onInlineSave(b.id, null, value)}
        label={`Bieżące informacje: ${b.full_name}`}
      />
      <HistoryButton
        infoHistoryPath={beneficiaryHistoryPath(b.id)}
        currentValues={{ current_info: b.current_info }}
        entityName={b.full_name}
      />
    </>
  );

  const renderVolunteerInfo = (b: GroupBeneficiary, v: AssignmentVolunteer, emptyLabel: string) => (
    <>
      <InlineEditableText
        text={v.volunteer_info ?? ''}
        canEdit={canEditVolunteerInfo}
        onSave={(value) => onInlineSave(b.id, v.id, value)}
        label={`Informacje o wolontariuszu: ${v.full_name}`}
        emptyLabel={emptyLabel}
      />
      <HistoryButton
        infoHistoryPath={assignmentHistoryPath(b.id, v.id)}
        currentValues={{ volunteer_info: v.volunteer_info }}
        entityName={`${b.full_name} / ${v.full_name}`}
      />
    </>
  );

  if (!isEditing) {
    if (!groupDetail) return null;
    return (
        <div>
          <div className="space-y-3 md:hidden">
            {(groupDetail.beneficiaries || []).length === 0 ? (
              <div className="rounded-lg border border-gray-200 p-8 text-center text-sm italic text-gray-300">
                Brak podopiecznych w tej grupie
              </div>
            ) : (
              (groupDetail.beneficiaries || []).map((b: GroupBeneficiary) => (
                <article key={b.id} className="rounded-lg border border-gray-200 bg-white p-4 shadow-sm">
                  <button
                    type="button"
                    onClick={() => setDetailBeneficiary(beneficiaries?.find((fb) => fb.id === b.id) ?? null)}
                    className="mb-3 text-left text-sm font-bold text-indigo-700 hover:underline"
                  >
                    {b.full_name}
                  </button>
                  <p className="mb-1 text-xs font-bold uppercase text-slate-600">{GROUP_TABLE_HEADERS[1]}</p>
                  <div className="mb-3 flex items-start justify-between gap-2 text-sm text-gray-600">
                    {renderCurrentInfo(b)}
                  </div>

                  {b.volunteers.length === 0 ? (
                    <p className="rounded-md bg-gray-50 px-3 py-2 text-sm italic text-slate-600">Brak wolontariusza</p>
                  ) : (
                    <div className="space-y-3">
                      {b.volunteers.map((v: AssignmentVolunteer) => (
                        <div key={v.id} className="rounded-md bg-gray-50 p-3">
                          <button
                            type="button"
                            onClick={() => setDetailVolunteer(volunteers?.find((fv) => fv.id === v.id) ?? null)}
                            className={`text-left text-sm font-bold hover:underline ${v.is_main ? 'text-amber-700' : 'text-gray-700'}`}
                          >
                            {v.is_main ? 'Główny: ' : ''}
                            {v.full_name}
                          </button>
                          <p className="mt-2 text-xs font-bold uppercase text-slate-600">{GROUP_TABLE_HEADERS[3]}</p>
                          <div className="flex items-start justify-between gap-2 text-sm text-gray-600">
                            {renderVolunteerInfo(b, v, '-')}
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </article>
              ))
            )}
          </div>

          <div className="hidden overflow-x-auto rounded-xl border border-slate-300 shadow-sm md:block">
            <table className="w-full min-w-[720px] table-fixed text-sm border-collapse">
              <thead className="[&_th]:border-b [&_th]:border-slate-300">
                <tr className="border-b border-slate-200 bg-slate-100 text-xs uppercase tracking-wide text-slate-700">
                  {GROUP_TABLE_HEADERS.map((header, index) => (
                    <th key={header} className={`px-3 py-2 text-left font-semibold ${READ_COLUMN_WIDTHS[index]} ${index < GROUP_TABLE_HEADERS.length - 1 ? 'border-r border-slate-200' : ''}`}>
                      {header}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {(groupDetail.beneficiaries || []).length === 0 && (
                  <tr>
                    <td colSpan={4} className="p-8 text-center text-gray-300 italic">Brak podopiecznych w tej grupie</td>
                  </tr>
                )}
                {(groupDetail.beneficiaries || []).flatMap((b: GroupBeneficiary) => {
                  const vols = b.volunteers;
                  if (vols.length === 0)
                    return [
                      <tr key={`${b.id}-empty`} className="border-b border-gray-100">
                        <td className="px-4 py-2.5 border-r border-gray-200 font-bold text-indigo-700">
                          <button
                            type="button"
                            onClick={() => setDetailBeneficiary(beneficiaries?.find((fb) => fb.id === b.id) ?? null)}
                            className="hover:underline text-left"
                          >
                            {b.full_name}
                          </button>
                        </td>
                        <td className="px-4 py-2.5 border-r border-gray-100 text-gray-600">
                          <div className="flex items-start justify-between gap-2">
                            {renderCurrentInfo(b)}
                          </div>
                        </td>
                        <td className="px-4 py-2.5 border-r border-gray-100 text-slate-600 italic">—</td>
                        <td className="px-4 py-2.5 text-slate-600">—</td>
                      </tr>,
                    ];
                  return vols.map((v: AssignmentVolunteer, vi: number) => (
                    <tr key={`${b.id}-${v.id}`} className="border-b border-gray-100 hover:bg-indigo-50/20 transition-colors">
                      {vi === 0 && (
                        <td rowSpan={vols.length} className="px-4 py-2.5 border-r border-gray-200 font-bold text-indigo-700 align-middle">
                          <button
                            type="button"
                            onClick={() => setDetailBeneficiary(beneficiaries?.find((fb) => fb.id === b.id) ?? null)}
                            className="hover:underline text-left"
                          >
                            {b.full_name}
                          </button>
                        </td>
                      )}
                      {vi === 0 && (
                        <td rowSpan={vols.length} className="px-4 py-2.5 border-r border-gray-200 align-middle text-gray-600">
                          <div className="flex items-start justify-between gap-2">
                            {renderCurrentInfo(b)}
                          </div>
                        </td>
                      )}
                      <td className="px-4 py-2.5 border-r border-gray-100">
                        <button
                          type="button"
                          onClick={() => setDetailVolunteer(volunteers?.find((fv) => fv.id === v.id) ?? null)}
                          className={`font-bold hover:underline text-left ${v.is_main ? 'text-amber-700' : 'text-gray-700'}`}
                          title={v.is_main ? 'Główny wolontariusz' : undefined}
                        >
                          {v.full_name}
                        </button>
                      </td>
                      <td className="px-4 py-2.5 text-gray-600">
                        <div className="flex items-start justify-between gap-2">
                          {renderVolunteerInfo(b, v, '—')}
                        </div>
                      </td>
                    </tr>
                  ));
                })}
              </tbody>
            </table>
          </div>
        </div>
    );
  }

  return (
    <>
            {/* Excel table */}
            <div className="space-y-3 md:hidden">
              {benRows.length === 0 ? (
                <div className="rounded-lg border border-gray-200 p-6 text-center text-sm italic text-gray-300">
                  Kliknij "+ Dodaj podopiecznego" aby dodać podopiecznych do grupy
                </div>
              ) : (
                benRows.map((benRow) => {
                  const vols = benRow.volunteers;
                  const ben = beneficiaries?.find((b) => b.id === benRow.beneficiaryId);

                  return (
                    <article key={benRow.localId} className="rounded-lg border border-gray-200 bg-white p-4 shadow-sm">
                      <div className="mb-3 flex items-start gap-3">
                        {ben ? (
                          <button
                            type="button"
                            onClick={() => setDetailBeneficiary(ben)}
                            className="min-w-0 flex-1 text-left text-sm font-bold leading-tight text-indigo-700 hover:underline"
                          >
                            {ben.full_name}
                          </button>
                        ) : (
                          <span className="min-w-0 flex-1 text-sm italic text-gray-300">— wybierz —</span>
                        )}
                        <button
                          type="button"
                          onClick={() => removeBenRow(benRow.localId)}
                          className="flex h-9 w-9 shrink-0 items-center justify-center rounded-md text-xl font-bold leading-none text-gray-300 transition-colors hover:bg-rose-50 hover:text-rose-500"
                          title="Usuń podopiecznego"
                        >
                          &times;
                        </button>
                      </div>

                      <label className="mb-3 block">
                        <span className="mb-1 block text-xs font-bold uppercase text-slate-600">{GROUP_TABLE_HEADERS[1]}</span>
                        <textarea
                          rows={3}
                          value={benRow.currentInfo}
                          disabled={benRow.originalCurrentInfo === null}
                          onChange={(e) => updateCurrentInfo(benRow.localId, e.target.value)}
                          className="w-full rounded-md border border-gray-200 bg-white px-3 text-sm text-gray-600 outline-none focus:border-indigo-300 disabled:bg-gray-100 resize-y [overflow-wrap:anywhere]"
                        />
                      </label>

                      <div className="space-y-3">
                        {vols.map((vol) => (
                          <div key={vol.localId} className="rounded-md bg-gray-50 p-3">
                            <div className="flex items-center gap-2">
                              <button
                                type="button"
                                onClick={() => toggleMain(benRow.localId, vol.localId)}
                                className={`flex h-9 w-9 shrink-0 items-center justify-center rounded text-xs transition-all ${vol.isMain ? 'text-amber-500' : 'text-gray-300 hover:text-slate-600'}`}
                              >
                                {vol.isMain ? '*' : '+'}
                              </button>
                              <select
                                value={vol.volunteerId}
                                onChange={(e) => updateVolunteer(benRow.localId, vol.localId, { volunteerId: Number(e.target.value) || '', volunteerInfo: '' })}
                                className={`min-h-10 min-w-0 flex-1 rounded-md border border-gray-200 bg-white px-2 text-sm font-bold outline-none focus:border-indigo-300 ${vol.isMain ? 'text-amber-700' : 'text-gray-700'}`}
                              >
                                <option value="">— wybierz —</option>
                                {volunteers
                                  ?.filter((v) => v.id === vol.volunteerId || !vols.some((ve) => ve.localId !== vol.localId && ve.volunteerId === v.id))
                                  .map((v) => (
                                    <option key={v.id} value={v.id}>
                                      {v.full_name}
                                    </option>
                                  ))}
                              </select>
                              {vol.volunteerId !== '' && (
                                <button
                                  type="button"
                                  title="Szczegóły wolontariusza"
                                  onClick={() => setDetailVolunteer(volunteers?.find((fv) => fv.id === vol.volunteerId) ?? null)}
                                  className="flex h-9 w-9 shrink-0 items-center justify-center rounded-md text-sm font-bold text-slate-600 transition-colors hover:bg-indigo-50 hover:text-indigo-500"
                                >
                                  i
                                </button>
                              )}
                              <button
                                type="button"
                                onClick={() => removeVolunteer(benRow.localId, vol.localId)}
                                className="flex h-9 w-9 shrink-0 items-center justify-center rounded-md text-xl font-bold leading-none text-gray-300 transition-colors hover:bg-rose-50 hover:text-rose-500"
                                title="Usuń wolontariusza"
                              >
                                &times;
                              </button>
                            </div>
                            <textarea
                              placeholder={`${GROUP_TABLE_HEADERS[3]}...`}
                              rows={3}
                              value={vol.volunteerInfo}
                              onChange={(e) => updateVolunteer(benRow.localId, vol.localId, { volunteerInfo: e.target.value })}
                              className="mt-2 w-full rounded-md border border-gray-200 bg-white px-3 text-sm text-gray-600 outline-none placeholder:text-gray-300 focus:border-indigo-300 resize-y [overflow-wrap:anywhere]"
                            />
                          </div>
                        ))}
                      </div>

                      <button
                        type="button"
                        onClick={() => addVolunteer(benRow.localId)}
                        className="mt-3 min-h-9 rounded-lg px-2 text-xs font-bold text-indigo-500 transition-all hover:bg-indigo-50 hover:text-indigo-700"
                      >
                        + wolontariusz
                      </button>
                    </article>
                  );
                })
              )}
            </div>

            <div className="hidden overflow-x-auto rounded-xl border border-slate-300 shadow-sm md:block">
              <table className="w-full min-w-[820px] text-sm border-collapse">
                <thead className="[&_th]:border-b [&_th]:border-slate-300">
                  <tr className="border-b border-slate-200 bg-slate-100 text-xs uppercase tracking-wide text-slate-700">
                    {GROUP_TABLE_HEADERS.map((header) => (
                      <th key={header} className="px-3 py-2 text-left font-semibold border-r border-slate-200">
                        {header}
                      </th>
                    ))}
                    <th className="w-10"></th>
                  </tr>
                </thead>
                <tbody>
                  {benRows.length === 0 && (
                    <tr>
                      <td colSpan={5} className="p-6 text-center text-gray-300 italic text-sm">
                        Kliknij „+ Dodaj podopiecznego" aby dodać podopiecznych do grupy
                      </td>
                    </tr>
                  )}
                  {benRows.flatMap((benRow) => {
                    const vols = benRow.volunteers;
                    const rows: React.ReactNode[] = vols.map((vol, vi) => (
                      <tr key={vol.localId} className="border-b border-gray-100 hover:bg-indigo-50/20 group transition-colors">
                        {vi === 0 && (
                          <td rowSpan={vols.length + 1} className="px-2 py-1.5 border-r border-gray-200 align-top">
                            <div className="flex items-start gap-1 pt-0.5">
                              {(() => {
                                const ben = beneficiaries?.find((b) => b.id === benRow.beneficiaryId);
                                return ben ? (
                                  <button
                                    type="button"
                                    onClick={() => setDetailBeneficiary(ben)}
                                    className="flex-1 text-sm font-bold text-indigo-700 hover:underline px-2 py-1 leading-tight text-left"
                                  >
                                    {ben.full_name}
                                  </button>
                                ) : (
                                  <span className="flex-1 text-sm text-gray-300 italic px-2 py-1">— wybierz —</span>
                                );
                              })()}
                              <button
                                type="button"
                                onClick={() => removeBenRow(benRow.localId)}
                                className="shrink-0 text-gray-300 hover:text-rose-500 text-lg font-bold transition-colors leading-none mt-0.5"
                                title="Usuń podopiecznego"
                              >
                                &times;
                              </button>
                            </div>
                          </td>
                        )}
                        {vi === 0 && (
                          <td rowSpan={vols.length + 1} className="px-2 py-1.5 border-r border-gray-200 align-top">
                            <textarea
                              aria-label={`${GROUP_TABLE_HEADERS[1]} ${benRow.beneficiaryId}`}
                              placeholder={benRow.originalCurrentInfo === null ? 'Brak dostępu' : `${GROUP_TABLE_HEADERS[1]}...`}
                              rows={3}
                              value={benRow.currentInfo}
                              disabled={benRow.originalCurrentInfo === null}
                              onChange={(e) => updateCurrentInfo(benRow.localId, e.target.value)}
                              className="w-full bg-transparent border border-transparent outline-none text-sm text-gray-600 placeholder-gray-300 hover:bg-white focus:bg-white rounded px-2 focus:border focus:border-indigo-300 disabled:bg-gray-100 resize-y [overflow-wrap:anywhere]"
                            />
                          </td>
                        )}
                        <td className="px-2 py-1.5 border-r border-gray-100">
                          <div className="flex items-center gap-1.5">
                            <button
                              type="button"
                              onClick={() => toggleMain(benRow.localId, vol.localId)}
                              aria-label="Główny wolontariusz"
                              aria-pressed={vol.isMain}
                              title="Główny wolontariusz"
                              className="shrink-0 flex h-6 w-6 items-center justify-center rounded"
                            >
                              <span className={`h-3.5 w-3.5 rounded-full border-2 ${vol.isMain ? 'border-amber-500 bg-amber-500' : 'border-gray-300 hover:border-slate-500'}`} />
                            </button>
                            <select
                              value={vol.volunteerId}
                              onChange={(e) => updateVolunteer(benRow.localId, vol.localId, { volunteerId: Number(e.target.value) || '', volunteerInfo: '' })}
                              className={`flex-1 h-8 bg-transparent border-0 outline-none text-sm font-bold cursor-pointer hover:bg-white focus:bg-white rounded px-1 focus:border focus:border-indigo-300 ${vol.isMain ? 'text-amber-700' : 'text-gray-700'}`}
                            >
                              <option value="">— wybierz —</option>
                              {volunteers
                                ?.filter((v) => v.id === vol.volunteerId || !vols.some((ve) => ve.localId !== vol.localId && ve.volunteerId === v.id))
                                .map((v) => (
                                  <option key={v.id} value={v.id}>
                                    {v.full_name}
                                  </option>
                                ))}
                            </select>
                            {vol.volunteerId !== '' && (
                              <button
                                type="button"
                                title="Szczegóły wolontariusza"
                                onClick={() => setDetailVolunteer(volunteers?.find((fv) => fv.id === vol.volunteerId) ?? null)}
                                className="shrink-0 text-gray-300 hover:text-indigo-400 text-base leading-none transition-colors"
                              >
                                ℹ
                              </button>
                            )}
                          </div>
                        </td>
                        <td className="px-2 py-1.5 border-r border-gray-100">
                          <textarea
                            placeholder={`${GROUP_TABLE_HEADERS[3]}...`}
                            rows={3}
                            value={vol.volunteerInfo}
                            onChange={(e) => updateVolunteer(benRow.localId, vol.localId, { volunteerInfo: e.target.value })}
                            className="w-full bg-transparent border border-transparent outline-none text-sm text-gray-600 placeholder-gray-300 hover:bg-white focus:bg-white rounded px-2 focus:border focus:border-indigo-300 resize-y [overflow-wrap:anywhere]"
                          />
                        </td>
                        <td className="px-2 py-1.5 text-center">
                          <button
                            type="button"
                            onClick={() => removeVolunteer(benRow.localId, vol.localId)}
                            className="text-gray-300 hover:text-rose-500 text-lg font-bold transition-colors"
                            title="Usuń wolontariusza"
                          >
                            &times;
                          </button>
                        </td>
                      </tr>
                    ));
                    rows.push(
                      <tr key={`addvol-${benRow.localId}`} className="border-b-2 border-gray-200">
                        <td colSpan={3} className="px-3 py-1">
                          <button
                            type="button"
                            onClick={() => addVolunteer(benRow.localId)}
                            className="text-xs font-bold text-indigo-400 hover:text-indigo-600 hover:bg-indigo-50 px-1.5 py-0.5 rounded transition-all"
                          >
                            + wolontariusz
                          </button>
                        </td>
                      </tr>,
                    );
                    return rows;
                  })}
                </tbody>
              </table>
            </div>

            <div
              className="relative mt-3"
              tabIndex={-1}
              onBlur={(e) => {
                if (!e.currentTarget.contains(e.relatedTarget)) setShowBeneficiaryPicker(false);
              }}
            >
              <button
                type="button"
                onClick={() => {
                  setShowBeneficiaryPicker((prev) => !prev);
                  setBeneficiaryPickerSearch('');
                }}
                className="min-h-9 rounded-lg px-2 py-1 text-xs font-bold text-indigo-500 transition-all hover:bg-indigo-50 hover:text-indigo-700"
              >
                + Dodaj podopiecznego
              </button>

              {showBeneficiaryPicker &&
                (() => {
                  const alreadyInForm = new Set(benRows.map((r) => r.beneficiaryId));
                  const available = (beneficiaries ?? []).filter(
                    (b) =>
                      (!b.group || b.group === selectedGroupId) &&
                      !alreadyInForm.has(b.id) &&
                      b.full_name.toLowerCase().includes(beneficiaryPickerSearch.toLowerCase()),
                  );
                  return (
                    <div className="absolute bottom-full left-0 right-0 z-30 mb-1 w-full overflow-hidden rounded-xl border border-slate-300 shadow-sm bg-white shadow-xl sm:right-auto sm:w-64">
                      <div className="p-2 border-b border-gray-100">
                        <input
                          autoFocus
                          placeholder="Szukaj..."
                          value={beneficiaryPickerSearch}
                          onChange={(e) => setBeneficiaryPickerSearch(e.target.value)}
                          className="w-full px-2 py-1.5 text-xs border border-gray-200 rounded-lg outline-none focus:border-indigo-400"
                        />
                      </div>
                      <div className="max-h-52 overflow-y-auto">
                        {available.length === 0 ? (
                          <p className="text-center text-slate-600 text-xs py-4">Brak nieprzypisanych podopiecznych</p>
                        ) : (
                          available.map((b) => (
                            <button
                              key={b.id}
                              type="button"
                              onClick={() => {
                                setFormDirty(true);
                                setBenRows((prev) => [...prev, { localId: newRowId(), beneficiaryId: b.id, currentInfo: b.current_info ?? '', originalCurrentInfo: b.current_info ?? '', volunteers: [emptyVolunteer()] }]);
                                setShowBeneficiaryPicker(false);
                              }}
                              className="w-full text-left px-3 py-2 hover:bg-indigo-50 transition-colors"
                            >
                              <p className="font-bold text-xs text-gray-800">{b.full_name}</p>
                              {b.address && <p className="text-xs text-slate-600 truncate">{b.address}</p>}
                            </button>
                          ))
                        )}
                      </div>
                    </div>
                  );
                })()}
            </div>
    </>
  );
};

export default GroupAssignments;
