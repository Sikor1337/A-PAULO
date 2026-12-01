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

/** Functions, groups and beneficiaries ("Funkcje i grupy" tab). */
export function volunteerAssignmentFields(v: Volunteer): DetailField[] {
  return [
    { label: 'Funkcje', value: v.functions?.join(', ') },
    { label: 'Gotowość na podopiecznego', value: READINESS_LABELS[v.readiness] ?? '—' },
    { label: 'Przewodnik grupy', value: v.led_group },
    { label: 'Członek grup', value: v.assigned_groups },
    { label: 'Podopieczni', value: v.assigned_beneficiaries?.join(', ') },
    { label: 'Główny wolontariusz dla', value: v.main_for_beneficiaries?.join(', ') },
  ];
}
