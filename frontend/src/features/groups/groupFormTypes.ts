import type { AssignmentInput, GroupDetail } from '@/types';

export interface VolunteerEntry {
  localId: string;
  volunteerId: number | '';
  isMain: boolean;
  volunteerInfo: string;
}

export interface BeneficiaryRow {
  localId: string;
  beneficiaryId: number | '';
  /** Editable current information of the beneficiary. */
  currentInfo: string;
  /** Value loaded from the server; null when the caller may not see it. */
  originalCurrentInfo: string | null;
  volunteers: VolunteerEntry[];
}

export const MONTHS_PL = ['Sty', 'Lut', 'Mar', 'Kwi', 'Maj', 'Cze', 'Lip', 'Sie', 'Wrz', 'Paź', 'Lis', 'Gru'];
let _rowCounter = 0;
export const newRowId = () => `r${++_rowCounter}`;
export const emptyVolunteer = (): VolunteerEntry => ({ localId: newRowId(), volunteerId: '', isMain: false, volunteerInfo: '' });
export const boCardKey = (beneficiaryId: number, volunteerId: number, period: string) => `${beneficiaryId}-${volunteerId}-${period}`;

/** Builds the editable beneficiary/volunteer rows from a loaded group detail. */
export const buildRowsFromDetail = (detail: GroupDetail): BeneficiaryRow[] =>
  (detail.beneficiaries || []).map((b) => ({
    localId: newRowId(),
    beneficiaryId: b.id,
    currentInfo: b.current_info ?? '',
    originalCurrentInfo: b.current_info,
    volunteers: b.volunteers.length
      ? b.volunteers.map((v) => ({ localId: newRowId(), volunteerId: v.id, isMain: v.is_main, volunteerInfo: v.volunteer_info }))
      : [emptyVolunteer()],
  }));

/** Converts form rows into the mass-assignment payload; unchanged current info is omitted. */
export const rowsToAssignments = (rows: BeneficiaryRow[]): AssignmentInput[] =>
  rows
    .filter((row) => row.beneficiaryId !== '')
    .map((row) => {
      const vols = row.volunteers
        .filter((v) => v.volunteerId !== '')
        .map((v) => ({ id: v.volunteerId as number, volunteer_info: v.volunteerInfo }));
      const mainVol = row.volunteers.find((v) => v.isMain && v.volunteerId !== '');
      const infoChanged = row.originalCurrentInfo !== null && row.currentInfo !== row.originalCurrentInfo;
      return {
        beneficiary: row.beneficiaryId as number,
        volunteers: vols,
        main_volunteer: mainVol ? (mainVol.volunteerId as number) : null,
        ...(infoChanged ? { current_info: row.currentInfo } : {}),
      };
    });

export const beneficiaryHistoryPath = (beneficiaryId: number) => `v1/beneficiaries/${beneficiaryId}/info-history`;

export const assignmentHistoryPath = (beneficiaryId: number, volunteerId: number) =>
  `v1/assignments/info-history?beneficiary=${beneficiaryId}&volunteer=${volunteerId}`;
export const formatAttachmentSize = (sizeBytes: number) => {
  if (sizeBytes < 1024 * 1024) return `${Math.max(1, Math.round(sizeBytes / 1024))} KB`;
  return `${(sizeBytes / (1024 * 1024)).toFixed(1)} MB`;
};
