import type { DetailField } from '@/components/ui/DetailModal';
import { formatDate } from '@/lib/date';
import type { Volunteer } from '@/types';

export const READINESS_LABELS: Record<Volunteer['readiness'], string> = {
  BRAK: 'Nie określono',
  GOTOWY: 'Gotowy na podopiecznego',
  NIE_CHCE: 'Nie chce podopiecznego',
};

/** Personal data and notes ("Szczegóły" tab). Status is shown in the drawer header. */
export function volunteerDetailFields(v: Volunteer): DetailField[] {
  return [
    { label: 'Email', value: v.email },
    { label: 'Telefon', value: v.phone },
    { label: 'Profil społecznościowy', value: v.social_link },
    { label: 'Data przystąpienia', value: formatDate(v.join_date) },
    { label: 'Notatki', value: v.notes },
  ];
}

/** Names of all groups the volunteer leads or belongs to, without duplicates. */
export const volunteerGroupNames = (v: Volunteer): string[] =>
  Array.from(
    new Set(
      [...(typeof v.assigned_groups === 'string' ? v.assigned_groups.split(',') : []), v.led_group]
        .map((group) => group?.trim())
        .filter((group): group is string => Boolean(group)),
    ),
  );

/** Functions, readiness and beneficiaries ("Funkcje" tab). */
export function volunteerAssignmentFields(v: Volunteer): DetailField[] {
  return [
    { label: 'Funkcje', value: v.functions?.join(', ') },
    { label: 'Gotowość na podopiecznego', value: READINESS_LABELS[v.readiness] ?? '—' },
    { label: 'Podopieczni', value: v.assigned_beneficiaries?.join(', ') },
    { label: 'Główny wolontariusz dla', value: v.main_for_beneficiaries?.join(', ') },
  ];
}
