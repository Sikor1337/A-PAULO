import type { AuditEvent, InfoHistoryEntry } from '@/types';
import {
  EVENTS_KEY,
  GROUP_ORDER,
  fieldMeta,
  formatAction,
  formatValue,
  isEmptyValue,
} from '@/features/audit/historyLabels';
import type { FieldGroup } from '@/features/audit/historyLabels';

/** One saved state of a field. `previous` is only known for audit changes. */
export interface HistoryVersion {
  id: string;
  /** Null for the value a field had before its first recorded change. */
  at: string | null;
  author: string | null;
  value: unknown;
  previous: unknown;
  /** True when `value` is an older value that was overwritten at `at` (info history only). */
  replaced: boolean;
  /** True for the live value supplied by the caller (its change time is unknown). */
  snapshot?: boolean;
}

/** Live values of free-text fields, keyed by info-history field name. */
export type CurrentValues = Record<string, string | null | undefined>;

export interface HistoryField {
  key: string;
  label: string;
  group: FieldGroup;
  /** Oldest first. */
  versions: HistoryVersion[];
}

const byTime = <T extends { created_at: string; id: number }>(a: T, b: T) => {
  const byDate = Date.parse(a.created_at) - Date.parse(b.created_at);
  return byDate !== 0 ? byDate : a.id - b.id;
};

const isChange = (change: unknown): change is { old: unknown; new: unknown } =>
  typeof change === 'object' && change !== null && 'old' in change && 'new' in change;

/**
 * Regroups audit events and information history into one version list per field.
 * Information history is a fallback: when the audit already records a field, the audit
 * (old and new value of every change) is the complete source and the duplicate is dropped.
 */
export const buildHistoryFields = (
  events: AuditEvent[],
  infoEntries: InfoHistoryEntry[],
  currentValues: CurrentValues = {},
): HistoryField[] => {
  const fields = new Map<string, HistoryField>();

  const addVersion = (key: string, version: HistoryVersion) => {
    let field = fields.get(key);
    if (!field) {
      const meta = fieldMeta(key);
      field = { key, label: meta.label, group: meta.group, versions: [] };
      fields.set(key, field);
    }
    field.versions.push(version);
  };

  [...events].sort(byTime).forEach((event) => {
    const author = event.actor_display_name || event.actor_id;
    const entries = Object.entries(event.changes);
    if (entries.length === 0) {
      addVersion(EVENTS_KEY, {
        id: `a${event.id}`,
        at: event.created_at,
        author,
        value: formatAction(event.action),
        previous: undefined,
        replaced: false,
      });
      return;
    }
    entries.forEach(([key, change]) => {
      const value = isChange(change) ? change.new : change;
      const previous = isChange(change) ? change.old : undefined;
      if (isChange(change) && formatValue(previous) === formatValue(value)) return;
      addVersion(key, { id: `a${event.id}:${key}`, at: event.created_at, author, value, previous, replaced: false });
    });
  });

  // The first audited change only records old -> new; the old value is the field's first version.
  fields.forEach((field) => {
    const first = field.versions[0];
    if (first && !isEmptyValue(first.previous)) {
      field.versions.unshift({
        id: `${first.id}:initial`,
        at: null,
        author: null,
        value: first.previous,
        previous: undefined,
        replaced: false,
      });
    }
  });

  const auditKeys = new Set(fields.keys());
  [...infoEntries].sort(byTime).forEach((entry) => {
    if (auditKeys.has(entry.field)) return;
    addVersion(entry.field, {
      id: `i${entry.id}`,
      at: entry.created_at,
      author: entry.author_display_name,
      value: entry.previous_value,
      previous: undefined,
      replaced: true,
    });
  });

  // Information history stores only overwritten values, so append the live one as the newest version.
  Object.entries(currentValues).forEach(([key, value]) => {
    if (auditKeys.has(key) || !fields.has(key) || isEmptyValue(value)) return;
    addVersion(key, {
      id: `current:${key}`,
      at: null,
      author: null,
      value,
      previous: undefined,
      replaced: false,
      snapshot: true,
    });
  });

  return [...fields.values()].sort(
    (a, b) =>
      GROUP_ORDER.indexOf(a.group) - GROUP_ORDER.indexOf(b.group) || a.label.localeCompare(b.label, 'pl'),
  );
};
