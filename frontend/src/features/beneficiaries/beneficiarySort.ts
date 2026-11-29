import type { Beneficiary } from '@/types';

const collator = new Intl.Collator('pl');

/** "Imię Nazwisko" -> last word (surname). */
const surname = (fullName: string): string => fullName.trim().split(/\s+/).at(-1) ?? '';

/** Present beneficiaries first, then by surname and full name. */
export const compareByStatusThenName = (a: Beneficiary, b: Beneficiary): number => {
  const aPresent = a.status === 'OBECNY' ? 0 : 1;
  const bPresent = b.status === 'OBECNY' ? 0 : 1;
  if (aPresent !== bPresent) return aPresent - bPresent;
  return collator.compare(surname(a.full_name), surname(b.full_name)) || collator.compare(a.full_name, b.full_name);
};

export const compareById = (a: Beneficiary, b: Beneficiary): number => a.id - b.id;
