import { useState } from 'react';
import { GROUP_LABELS, GROUP_ORDER, formatValue, isEmptyValue } from '@/features/audit/historyLabels';
import type { HistoryField, HistoryVersion } from '@/features/audit/historyModel';

export type HistoryLayout = 'split' | 'stacked';

const formatDateTime = (iso: string) =>
  new Date(iso).toLocaleString('pl-PL', { day: 'numeric', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' });

const metaLine = (version: HistoryVersion) => {
  if (version.snapshot) return '';
  if (version.at === null) return 'Przed pierwszą zmianą';
  const parts = [`${version.replaced ? 'Zastąpiona ' : ''}${formatDateTime(version.at)}`];
  if (version.author) parts.push(version.author);
  return parts.join(' · ');
};

const FieldVersions = ({ field }: { field: HistoryField }) => {
  const ordered = [...field.versions].reverse();
  const lastVersion = field.versions[field.versions.length - 1];
  return (
    <ol className="divide-y divide-slate-200">
      {ordered.map((version) => {
        const isCurrent = !version.replaced && version === lastVersion;
        return (
          <li key={version.id} data-testid="history-version" className="py-2.5 first:pt-0">
            <p className="whitespace-pre-wrap text-sm leading-relaxed text-slate-900 [overflow-wrap:anywhere]">
              {isEmptyValue(version.value) ? <em className="text-slate-500">Pole puste</em> : formatValue(version.value)}
            </p>
            <p className="mt-0.5 text-xs text-slate-600">
              {isCurrent && (
                <span className="mr-2 rounded bg-emerald-100 px-1.5 text-xs font-bold text-emerald-800">Obecna</span>
              )}
              {metaLine(version)}
            </p>
          </li>
        );
      })}
    </ol>
  );
};

interface FieldPickerProps {
  fields: HistoryField[];
  selectedKey: string;
  onSelect: (key: string) => void;
  layout: HistoryLayout;
}

const FieldPicker = ({ fields, selectedKey, onSelect, layout }: FieldPickerProps) => {
  const buttonClass = (isSelected: boolean) =>
    `flex items-center justify-between gap-2 rounded-lg px-3 py-1.5 text-left text-sm ${
      isSelected ? 'bg-indigo-50 font-semibold text-indigo-700' : 'text-slate-800 hover:bg-white'
    }`;
  const grouped = GROUP_ORDER.map((group) => ({ group, items: fields.filter((field) => field.group === group) }))
    .filter(({ items }) => items.length > 0);

  if (layout === 'stacked') {
    return (
      <nav aria-label="Pola historii" className="mb-4 flex flex-wrap gap-1.5">
        {fields.map((field) => (
          <button
            key={field.key}
            type="button"
            onClick={() => onSelect(field.key)}
            aria-current={field.key === selectedKey ? 'true' : undefined}
            className={`rounded-full border px-2.5 py-1 text-xs ${
              field.key === selectedKey
                ? 'border-indigo-600 bg-indigo-50 font-semibold text-indigo-700'
                : 'border-slate-200 text-slate-700 hover:border-slate-400'
            }`}
          >
            {field.label} <span className="text-xs text-slate-600">{field.versions.length}</span>
          </button>
        ))}
      </nav>
    );
  }
  return (
    <nav aria-label="Pola historii" className="flex flex-col gap-0.5 rounded-lg bg-slate-50 p-2">
      {grouped.map(({ group, items }) => (
        <div key={group} className="flex flex-col gap-0.5">
          <p className="px-3 pb-1 pt-3 text-xs font-bold uppercase tracking-wide text-slate-500 first:pt-1">
            {GROUP_LABELS[group]}
          </p>
          {items.map((field) => (
            <button
              key={field.key}
              type="button"
              onClick={() => onSelect(field.key)}
              aria-current={field.key === selectedKey ? 'true' : undefined}
              className={buttonClass(field.key === selectedKey)}
            >
              <span className="min-w-0 [overflow-wrap:anywhere]">{field.label}</span>
              <span className="text-xs text-slate-600">{field.versions.length}</span>
            </button>
          ))}
        </div>
      ))}
    </nav>
  );
};

/** Field-by-field history: pick a field read its versions newest first. */
const HistoryFields = ({ fields, layout }: { fields: HistoryField[]; layout: HistoryLayout }) => {
  const [selectedKey, setSelectedKey] = useState<string | null>(null);

  const selected = fields.find((field) => field.key === selectedKey) ?? fields[0];
  if (!selected) return null;

  return (
    <div className={layout === 'split' ? 'grid gap-6 md:grid-cols-[200px_minmax(0,1fr)]' : ''}>
      <FieldPicker fields={fields} selectedKey={selected.key} onSelect={setSelectedKey} layout={layout} />
      <div className="min-w-0">
        <FieldVersions field={selected} />
      </div>
    </div>
  );
};

export default HistoryFields;
