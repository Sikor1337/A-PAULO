import type { DetailField } from '@/components/ui/DetailModal';
import { formatDate } from '@/lib/date';
import type { Volunteer } from '@/types';

export const READINESS_LABELS: Record<Volunteer['readiness'], string> = {
  BRAK: 'Brak',
  GOTOWY: 'Gotowy na podopiecznego',
  NIE_CHCE: 'Nie chce podopiecznego',
};

/** Field list for the volunteer details modal. Shared by VolunteersPage and GroupsPage. */
export function volunteerDetailFields(v: Volunteer): DetailField[] {
  return [
    { label: 'Email', value: v.email },
    { label: 'Funkcje', value: v.functions?.join(', ') },
    { label: 'Przewodnik grupy', value: v.led_group },
    { label: 'Członek Grup', value: v.assigned_groups },
    { label: 'Główny wolontariusz dla', value: v.main_for_beneficiaries?.join(', ') },
    { label: 'Telefon', value: v.phone },
    { label: 'Profil społecznościowy', value: v.social_link },
    { label: 'Status', value: v.status },
    { label: 'Gotowość', value: READINESS_LABELS[v.readiness] ?? '—' },
    { label: 'Podopieczni', value: v.assigned_beneficiaries?.join(', ') },
    { label: 'Data przystąpienia', value: formatDate(v.join_date) },
    { label: 'Notatki', value: v.notes },
    { label: 'Historia', value: v.history },
  ];
}
