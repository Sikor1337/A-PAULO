import { createElement } from 'react';
import GroupNameCell from '@/components/ui/GroupNameCell';
import type { DetailField } from '@/components/ui/DetailModal';
import type { Beneficiary } from '@/types';

/** Field list for the beneficiary details modal. Shared by BeneficiariesPage and GroupsPage. */
export function beneficiaryDetailFields(b: Beneficiary): DetailField[] {
  return [
    { label: 'Nr', value: String(b.id) },
    { label: 'Adres', value: b.address },
    { label: 'Grupa', value: b.group_name ? createElement(GroupNameCell, { value: b.group_name, color: b.group_color, groupId: b.group }) : null },
    { label: 'Telefon', value: b.phone },
    { label: 'Telefon do rodziny', value: b.family_phone },
    { label: 'Status', value: b.status },
    { label: 'BO', value: b.bo_enrolled ? 'Tak' : 'Nie' },
    { label: 'Opis / Notatki', value: b.description },
    { label: 'Bieżące informacje', value: b.current_info },
  ];
}
