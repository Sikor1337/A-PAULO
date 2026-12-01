import { useMemo, useRef, useState } from 'react';
import type { ReactNode } from 'react';
import { appDialog } from '@/lib/appDialog';
import { useUnsavedChanges } from '@/hooks/useUnsavedChanges';
import SurveyFieldEditor from './SurveyFieldEditor';
import { fieldHasOptions, fieldProblem, surveyFieldTypeLabel } from './surveyFieldTypes';
import SurveyFormPreview from './SurveyFormPreview';
import ShareLinkButton from './ShareLinkButton';
import type { ShareLink } from './ShareLinkButton';
import type { RecruitmentFieldDraft } from '@/types';

interface Props {
  title: string;
  description: string;
  fields: RecruitmentFieldDraft[];
  isLoading: boolean;
  isSaving: boolean;
  canManage: boolean;
  onSave: (fields: RecruitmentFieldDraft[], onSuccess: () => void) => void;
  error?: ReactNode;
  systemFieldHelp?: string;
  /** Public link of the survey, shown behind the "Udostępnij link" button. */
  shareLink?: ShareLink;
}

/** A question plus a client-side key that stays stable while the list is reordered. */
interface Item {
  key: string;
  field: RecruitmentFieldDraft;
}

type RightView = 'edit' | 'preview';

const DEFAULT_SYSTEM_HELP = 'To podstawowe pole formularza. Możesz zmienić jego nazwę i podpowiedź, ale nie typ ani wymagalność.';

// Only the writable fields go to the API; server-owned ones (is_system, key, timestamps) are dropped.
const toPayload = (field: RecruitmentFieldDraft): RecruitmentFieldDraft => ({
  ...(field.id !== undefined ? { id: field.id } : {}),
  label: field.label.trim(),
  field_type: field.field_type,
  required: field.required,
  placeholder: field.placeholder.trim(),
  options: fieldHasOptions(field.field_type) ? field.options.map((option) => option.trim()).filter(Boolean) : [],
  is_active: field.is_active,
});

const SurveyFieldBuilder = ({
  title, description, fields: savedFields, isLoading, isSaving, canManage,
  onSave, error, systemFieldHelp = DEFAULT_SYSTEM_HELP, shareLink,
}: Props) => {
  const [draft, setDraft] = useState<Item[] | null>(null);
  const [selectedKey, setSelectedKey] = useState<string | null>(null);
  const [view, setView] = useState<RightView>('edit');
  const [dragKey, setDragKey] = useState<string | null>(null);
  const [focusKey, setFocusKey] = useState<string | null>(null);
  const newCounter = useRef(0);

  const savedItems = useMemo<Item[]>(
    () => savedFields.map((field, index) => ({ key: `saved-${field.id ?? index}`, field })),
    [savedFields],
  );
  const items = draft ?? savedItems;
  const isDirty = draft !== null;
  const confirmDiscard = useUnsavedChanges(isDirty && !isSaving);

  const selectedIndex = Math.max(0, items.findIndex((item) => item.key === selectedKey));
  const selected = items[selectedIndex];
  const hasProblems = items.some((item) => fieldProblem(item.field) !== null);

  const edit = (change: (current: Item[]) => Item[]) => setDraft((current) => change(current ?? savedItems));
  const patchField = (key: string, patch: Partial<RecruitmentFieldDraft>) => edit((current) => (
    current.map((item) => item.key === key ? { ...item, field: { ...item.field, ...patch } } : item)
  ));
  const moveTo = (from: number, to: number) => edit((current) => {
    if (from === to || !current[from] || to < 0 || to >= current.length) return current;
    const copy = [...current];
    const [moved] = copy.splice(from, 1);
    copy.splice(to, 0, moved!);
    return copy;
  });

  const addField = () => {
    const key = `new-${newCounter.current++}`;
    edit((current) => [...current, {
      key,
      field: { label: '', field_type: 'text', required: false, placeholder: '', options: [], is_active: true },
    }]);
    setSelectedKey(key);
    setFocusKey(key);
    setView('edit');
  };

  const removeField = async (key: string) => {
    if (!await appDialog.confirm('Usunąć to pytanie? Zapisane odpowiedzi pozostaną w archiwum.', { title: 'Usuwanie pytania', confirmLabel: 'Usuń', tone: 'warning' })) return;
    edit((current) => current.filter((item) => item.key !== key));
    setSelectedKey(null);
  };

  const cancel = async () => {
    if (await confirmDiscard()) setDraft(null);
  };

  const save = () => {
    if (!draft || hasProblems) return;
    onSave(draft.map((item) => toPayload(item.field)), () => setDraft(null));
  };

  return (
    <section>
      <div className="mb-4 flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-2">
            <h2 className="text-lg font-semibold text-slate-900">{title}</h2>
            {isDirty && <span className="rounded-full bg-amber-100 px-2.5 py-0.5 text-xs font-semibold text-amber-800">Niezapisane zmiany</span>}
          </div>
          <p className="text-sm text-slate-600">{isDirty ? 'Zmiany są robocze i będą widoczne dla kandydatów dopiero po zapisaniu.' : description}</p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          {shareLink && <ShareLinkButton {...shareLink} />}
          {canManage && isDirty && (
            <>
              <button type="button" onClick={cancel} disabled={isSaving} className="min-h-10 rounded-lg border border-slate-300 bg-white px-4 text-sm font-semibold text-slate-700 hover:bg-slate-50">Anuluj</button>
              <button type="button" onClick={save} disabled={isSaving || hasProblems} className="min-h-10 rounded-lg bg-indigo-600 px-5 text-sm font-semibold text-white hover:bg-indigo-700 disabled:opacity-50">
                {isSaving ? 'Zapisywanie…' : 'Zapisz zmiany'}
              </button>
            </>
          )}
        </div>
      </div>

      {error}

      {isLoading ? <div className="p-10 text-center text-slate-500">Ładowanie…</div> : (
        <div className="grid gap-4 lg:grid-cols-[minmax(15rem,20rem)_minmax(0,1fr)] lg:items-start">
          <div className="space-y-2">
            <ul className="space-y-1.5" aria-label="Pytania w ankiecie">
              {items.map((item, index) => {
                const problem = fieldProblem(item.field);
                const isSelected = selected?.key === item.key;
                return (
                  <li
                    key={item.key}
                    draggable={canManage}
                    onDragStart={() => setDragKey(item.key)}
                    onDragEnd={() => setDragKey(null)}
                    onDragOver={(event) => { if (dragKey) event.preventDefault(); }}
                    onDrop={(event) => {
                      event.preventDefault();
                      const from = items.findIndex((candidate) => candidate.key === dragKey);
                      if (from >= 0) moveTo(from, index);
                      setDragKey(null);
                    }}
                  >
                    <button
                      type="button"
                      aria-current={isSelected}
                      onClick={() => { setSelectedKey(item.key); setView('edit'); }}
                      className={`flex w-full items-center gap-2 rounded-lg border px-3 py-2 text-left ${isSelected ? 'border-indigo-600 bg-indigo-50' : 'border-slate-200 bg-white hover:border-slate-300'} ${item.field.is_active ? '' : 'opacity-60'} ${dragKey === item.key ? 'opacity-40' : ''}`}
                    >
                      {canManage && <span aria-hidden="true" className="cursor-grab select-none text-slate-400">⋮⋮</span>}
                      <span className="min-w-0 flex-1">
                        <span className="block truncate text-sm font-semibold text-slate-900">
                          {item.field.label.trim() || 'Pytanie bez treści'}
                          {item.field.required && <><span className="text-rose-600" aria-hidden="true"> *</span><span className="sr-only"> (wymagane)</span></>}
                        </span>
                        <span className={`block truncate text-xs ${problem ? 'text-rose-700' : 'text-slate-600'}`}>
                          {problem ?? surveyFieldTypeLabel(item.field.field_type)}
                          {!problem && item.field.is_system ? ' · podstawowe' : ''}
                          {!problem && !item.field.is_active ? ' · ukryte' : ''}
                        </span>
                      </span>
                    </button>
                  </li>
                );
              })}
            </ul>
            {canManage && (
              <button type="button" onClick={addField} className="min-h-10 w-full rounded-lg border border-dashed border-slate-300 text-sm font-semibold text-indigo-700 hover:bg-indigo-50">
                + Dodaj pytanie
              </button>
            )}
          </div>

          <div className="min-w-0 space-y-3">
            <div role="group" aria-label="Widok panelu" className="inline-flex gap-0.5 rounded-lg bg-slate-100 p-0.5">
              {([['edit', 'Edycja pytania'], ['preview', 'Podgląd ankiety']] as const).map(([value, label]) => (
                <button
                  key={value}
                  type="button"
                  aria-pressed={view === value}
                  onClick={() => setView(value)}
                  className={`min-h-9 rounded-md px-3 text-sm font-semibold ${view === value ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-600 hover:text-slate-900'}`}
                >
                  {label}
                </button>
              ))}
            </div>
            {view === 'preview' ? (
              <div className="rounded-xl border border-slate-200 bg-white p-4">
                <SurveyFormPreview fields={items.map((item) => item.field)} />
              </div>
            ) : selected ? (
              <SurveyFieldEditor
                key={selected.key}
                field={selected.field}
                index={selectedIndex}
                total={items.length}
                canManage={canManage}
                systemFieldHelp={systemFieldHelp}
                autoFocusLabel={focusKey === selected.key}
                onChange={(patch) => patchField(selected.key, patch)}
                onMove={(offset) => moveTo(selectedIndex, selectedIndex + offset)}
                onRemove={() => removeField(selected.key)}
              />
            ) : (
              <div className="rounded-xl border border-dashed border-slate-300 p-10 text-center text-slate-600">
                Ankieta nie ma jeszcze pytań.
              </div>
            )}
          </div>
        </div>
      )}
    </section>
  );
};

export default SurveyFieldBuilder;
