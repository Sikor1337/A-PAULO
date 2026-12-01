import { useState } from 'react';
import { PLAIN_INPUT_CLASS } from '@/components/ui/form';
import { fieldHasOptions, fieldProblem, surveyFieldTypes } from './surveyFieldTypes';
import type { RecruitmentFieldDraft, RecruitmentFieldType } from '@/types';

interface SurveyFieldEditorProps {
  field: RecruitmentFieldDraft;
  index: number;
  total: number;
  canManage: boolean;
  systemFieldHelp: string;
  autoFocusLabel: boolean;
  onChange: (patch: Partial<RecruitmentFieldDraft>) => void;
  onMove: (offset: -1 | 1) => void;
  onRemove: () => void;
}

/** Editing panel for the selected question. Remount it (via `key`) when the selection changes. */
const SurveyFieldEditor = ({
  field, index, total, canManage, systemFieldHelp, autoFocusLabel,
  onChange, onMove, onRemove,
}: SurveyFieldEditorProps) => {
  // Options are edited as raw text so a trailing newline can be typed; parsed on every change.
  const [optionsText, setOptionsText] = useState(field.options.join('\n'));
  const problem = fieldProblem(field);
  const readOnly = !canManage;
  const typeLocked = readOnly || field.is_system === true;

  return (
    <div className="space-y-4 rounded-xl border border-slate-200 bg-white p-4">
      <div className="flex items-center justify-between gap-2">
        <h3 className="text-sm font-semibold text-slate-900">Pytanie {index + 1} z {total}</h3>
        {canManage && (
          <div className="flex gap-1">
            <button type="button" disabled={index === 0} onClick={() => onMove(-1)} aria-label="Przenieś wyżej" className="min-h-9 min-w-9 rounded-lg border border-slate-300 text-sm font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-30">↑</button>
            <button type="button" disabled={index === total - 1} onClick={() => onMove(1)} aria-label="Przenieś niżej" className="min-h-9 min-w-9 rounded-lg border border-slate-300 text-sm font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-30">↓</button>
          </div>
        )}
      </div>

      <label className="block text-sm font-semibold text-slate-700">
        Treść pytania
        <input
          name="label"
          value={field.label}
          readOnly={readOnly}
          autoFocus={autoFocusLabel}
          aria-invalid={problem === 'Uzupełnij treść pytania'}
          onChange={(event) => onChange({ label: event.target.value })}
          className={PLAIN_INPUT_CLASS}
        />
      </label>

      <div className="grid gap-4 sm:grid-cols-2">
        <label className="block text-sm font-semibold text-slate-700">
          Typ odpowiedzi
          <select
            name="field_type"
            value={field.field_type}
            disabled={typeLocked}
            onChange={(event) => onChange({ field_type: event.target.value as RecruitmentFieldType })} // options come from the typed list below
            className={`${PLAIN_INPUT_CLASS} bg-white disabled:bg-slate-100`}
          >
            {surveyFieldTypes.map((type) => <option key={type.value} value={type.value}>{type.label}</option>)}
          </select>
        </label>
        <label className="block text-sm font-semibold text-slate-700">
          Tekst pomocniczy
          <input name="placeholder" value={field.placeholder} readOnly={readOnly} onChange={(event) => onChange({ placeholder: event.target.value })} className={PLAIN_INPUT_CLASS} />
        </label>
      </div>

      {fieldHasOptions(field.field_type) && (
        <label className="block text-sm font-semibold text-slate-700">
          Opcje odpowiedzi (każda w osobnym wierszu)
          <textarea
            name="options"
            rows={5}
            value={optionsText}
            readOnly={readOnly}
            aria-invalid={problem === 'Dodaj co najmniej jedną opcję'}
            onChange={(event) => {
              setOptionsText(event.target.value);
              onChange({ options: event.target.value.split('\n').map((option) => option.trim()).filter(Boolean) });
            }}
            className="mt-1 w-full rounded-lg border border-slate-300 p-3 text-sm font-normal outline-none focus:border-indigo-500"
          />
        </label>
      )}

      <label className="flex min-h-10 items-center gap-3 text-sm font-semibold text-slate-700">
        <input
          type="checkbox"
          name="required"
          checked={field.required}
          disabled={typeLocked}
          onChange={(event) => onChange({ required: event.target.checked })}
          className="size-4"
        />
        Odpowiedź wymagana
      </label>

      {problem && <p role="alert" className="text-sm text-rose-700">{problem}.</p>}
      {field.is_system && <p className="rounded-lg bg-sky-50 p-3 text-sm text-sky-800">{systemFieldHelp}</p>}

      {canManage && !field.is_system && (
        <div className="flex flex-wrap gap-2 border-t border-slate-100 pt-3">
          <button type="button" onClick={() => onChange({ is_active: !field.is_active })} className="min-h-9 rounded-lg border border-slate-300 px-3 text-sm font-semibold text-slate-700 hover:bg-slate-50">
            {field.is_active ? 'Ukryj w ankiecie' : 'Pokaż w ankiecie'}
          </button>
          <button type="button" onClick={onRemove} className="min-h-9 rounded-lg border border-rose-200 px-3 text-sm font-semibold text-rose-700 hover:bg-rose-50">
            Usuń pytanie
          </button>
        </div>
      )}
    </div>
  );
};

export default SurveyFieldEditor;
