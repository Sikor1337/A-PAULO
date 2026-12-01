import type { RecruitmentFieldDraft } from '@/types';

const inputClass = 'mt-1 min-h-10 w-full rounded-lg border border-slate-200 bg-slate-50 px-3 text-sm';

const PreviewField = ({ field }: { field: RecruitmentFieldDraft }) => {
  const options = field.options.map((option) => option.trim()).filter(Boolean);
  const label = (
    <span className="text-sm font-semibold text-slate-800">
      {field.label.trim() || 'Pytanie bez treści'}
      {field.required && <span className="text-rose-600" aria-hidden="true"> *</span>}
    </span>
  );

  switch (field.field_type) {
    case 'textarea':
      return <label className="block">{label}<textarea disabled name="preview" rows={3} placeholder={field.placeholder} className={`${inputClass} py-2`} /></label>;
    case 'select':
      return <label className="block">{label}<select disabled name="preview" className={inputClass}><option>{field.placeholder || 'Wybierz odpowiedź'}</option></select></label>;
    case 'radio':
    case 'multiselect':
      return (
        <fieldset className="space-y-2">
          <legend>{label}</legend>
          {options.map((option) => (
            <label key={option} className="flex min-h-10 items-center gap-3 rounded-lg border border-slate-200 px-3 text-sm text-slate-700">
              <input type={field.field_type === 'radio' ? 'radio' : 'checkbox'} name="preview" disabled /> {option}
            </label>
          ))}
        </fieldset>
      );
    case 'checkbox':
      return (
        <label className="flex min-h-10 items-start gap-3 rounded-lg border border-slate-200 px-3 py-2 text-sm text-slate-700">
          <input type="checkbox" name="preview" disabled className="mt-0.5" />
          <span>{field.label.trim() || 'Pytanie bez treści'}{field.required && <span className="text-rose-600" aria-hidden="true"> *</span>}</span>
        </label>
      );
    default:
      return <label className="block">{label}<input disabled name="preview" type={field.field_type} placeholder={field.placeholder} className={inputClass} /></label>;
  }
};

/** Read-only rendering of the survey exactly as respondents see it (active fields only). */
const SurveyFormPreview = ({ fields }: { fields: RecruitmentFieldDraft[] }) => {
  const active = fields.filter((field) => field.is_active);
  return (
    <div className="mx-auto max-w-xl space-y-4">
      <p className="rounded-lg bg-sky-50 px-3 py-2 text-xs text-sky-800">Podgląd: tak formularz zobaczy osoba wypełniająca. Pola są nieaktywne.</p>
      {active.length === 0 ? (
        <p className="py-6 text-center text-sm text-slate-600">Brak widocznych pytań.</p>
      ) : active.map((field, index) => <PreviewField key={field.id ?? `preview-${index}`} field={field} />)}
    </div>
  );
};

export default SurveyFormPreview;
