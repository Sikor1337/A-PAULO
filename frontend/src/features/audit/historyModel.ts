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
}

export interface HistoryField {
  key: string;
  label: string;
  group: FieldGroup;
  isText: boolean;
  /** Oldest first. */
  versions: HistoryVersion[];
}

const LONG_TEXT_LENGTH = 80;

const byTime = <T extends { created_at: string; id: number }>(a: T, b: T) => {
  const byDate = Date.parse(a.created_at) - Date.parse(b.created_at);
  return byDate !== 0 ? byDate : a.id - b.id;
};

const isChange = (change: unknown): change is { old: unknown; new: unknown } =>
  typeof change === 'object' && change !== null && 'old' in change && 'new' in change;

const looksLong = (value: unknown) =>
  typeof value === 'string' && (value.length > LONG_TEXT_LENGTH || value.includes('\n'));

/**
 * Regroups audit events and information history into one version list per field.
 * Information history is a fallback: when the audit already records a field, the audit
 * (old and new value of every change) is the complete source and the duplicate is dropped.
 */
export const buildHistoryFields = (
  events: AuditEvent[],
  infoEntries: InfoHistoryEntry[],
): HistoryField[] => {
  const fields = new Map<string, HistoryField>();

  const addVersion = (key: string, version: HistoryVersion) => {
    let field = fields.get(key);
    if (!field) {
      const meta = fieldMeta(key);
      field = { key, label: meta.label, group: meta.group, isText: Boolean(meta.isText), versions: [] };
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

  const result = [...fields.values()];
  result.forEach((field) => {
    field.isText = field.isText || field.versions.some((version) => looksLong(version.value));
  });
  return result.sort(
    (a, b) =>
      GROUP_ORDER.indexOf(a.group) - GROUP_ORDER.indexOf(b.group) || a.label.localeCompare(b.label, 'pl'),
  );
};
