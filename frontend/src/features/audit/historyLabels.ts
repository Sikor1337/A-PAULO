export type FieldGroup = 'notes' | 'data' | 'status' | 'other';

export const GROUP_ORDER: FieldGroup[] = ['notes', 'data', 'status', 'other'];

export const GROUP_LABELS: Record<FieldGroup, string> = {
  notes: 'Notatki',
  data: 'Dane',
  status: 'Status i grupa',
  other: 'Inne',
};

interface FieldMeta {
  label: string;
  group: FieldGroup;
  isText?: boolean;
}

/** Audit/info-history keys mapped to what the user sees. Unknown keys fall back to the key itself. */
const KNOWN_FIELDS: Record<string, FieldMeta> = {
  current_info: { label: 'Bieżące informacje', group: 'notes', isText: true },
  volunteer_info: { label: 'Informacje o wolontariuszu', group: 'notes', isText: true },
  notes: { label: 'Notatki', group: 'notes', isText: true },
  description: { label: 'Opis', group: 'notes', isText: true },
  full_name: { label: 'Imię i nazwisko', group: 'data' },
  first_name: { label: 'Imię', group: 'data' },
  last_name: { label: 'Nazwisko', group: 'data' },
  address: { label: 'Adres', group: 'data' },
  phone: { label: 'Telefon', group: 'data' },
  family_phone: { label: 'Telefon do rodziny', group: 'data' },
  email: { label: 'E-mail', group: 'data' },
  social_link: { label: 'Link do profilu', group: 'data' },
  join_date: { label: 'Data dołączenia', group: 'data' },
  function_ids: { label: 'Funkcje', group: 'data' },
  name: { label: 'Nazwa', group: 'data' },
  color: { label: 'Kolor', group: 'data' },
  status: { label: 'Status', group: 'status' },
  readiness: { label: 'Gotowość', group: 'status' },
  group_id: { label: 'Grupa', group: 'status' },
  leader_id: { label: 'Lider grupy', group: 'status' },
  bo_enrolled: { label: 'Zapisany do BO', group: 'status' },
  is_active: { label: 'Konto aktywne', group: 'status' },
  is_main: { label: 'Główny wolontariusz', group: 'status' },
  beneficiary_id: { label: 'Podopieczny', group: 'other' },
  volunteer_id: { label: 'Wolontariusz', group: 'other' },
  is_system: { label: 'Grupa systemowa', group: 'other' },
  system_key: { label: 'Klucz systemowy', group: 'other' },
  user_ids: { label: 'Użytkownicy', group: 'other' },
  security_group_ids: { label: 'Grupy uprawnień', group: 'other' },
  permission_codes: { label: 'Uprawnienia', group: 'other' },
};

export const EVENTS_KEY = '__events';
const EVENTS_META: FieldMeta = { label: 'Inne zdarzenia', group: 'other' };

const INFO_KEY_PREFIX = 'informacje';

export const fieldMeta = (key: string): FieldMeta => {
  if (key === EVENTS_KEY) return EVENTS_META;
  const known = KNOWN_FIELDS[key];
  if (known) return known;
  // Group audit already uses readable Polish keys, e.g. "informacje (Jan / Anna)".
  const label = key.charAt(0).toUpperCase() + key.slice(1);
  return key.startsWith(INFO_KEY_PREFIX)
    ? { label, group: 'notes', isText: true }
    : { label, group: 'other' };
};

const ACTION_LABELS: Record<string, string> = {
  CREATE: 'Utworzono',
  UPDATE: 'Zaktualizowano',
  DELETE: 'Usunięto',
};

export const formatAction = (action: string): string => ACTION_LABELS[action] ?? action;

export const isEmptyValue = (value: unknown): boolean =>
  value === null || value === undefined || value === '' || (Array.isArray(value) && value.length === 0);

export const formatValue = (value: unknown): string => {
  if (isEmptyValue(value)) return '—';
  if (typeof value === 'boolean') return value ? 'tak' : 'nie';
  if (Array.isArray(value)) return value.map(formatValue).join(', ');
  if (typeof value === 'object') return JSON.stringify(value);
  return String(value);
};
