import type { RecruitmentFieldDraft, RecruitmentFieldType } from '@/types';

export const surveyFieldTypes: { value: RecruitmentFieldType; label: string }[] = [
  { value: 'text', label: 'Krótka odpowiedź' },
  { value: 'textarea', label: 'Długa odpowiedź' },
  { value: 'email', label: 'Adres e-mail' },
  { value: 'tel', label: 'Numer telefonu' },
  { value: 'date', label: 'Data' },
  { value: 'select', label: 'Lista wyboru' },
  { value: 'radio', label: 'Jedna z opcji' },
  { value: 'multiselect', label: 'Wiele z wielu' },
  { value: 'checkbox', label: 'Potwierdzenie' },
];

export const surveyFieldTypeLabel = (type: RecruitmentFieldType) => (
  surveyFieldTypes.find((item) => item.value === type)?.label ?? type
);

export const fieldHasOptions = (type: RecruitmentFieldType) => (
  type === 'select' || type === 'radio' || type === 'multiselect'
);

/** Returns a short message when the field cannot be saved yet, otherwise null. */
export const fieldProblem = (field: RecruitmentFieldDraft): string | null => {
  if (!field.label.trim()) return 'Uzupełnij treść pytania';
  if (fieldHasOptions(field.field_type) && !field.options.some((option) => option.trim())) {
    return 'Dodaj co najmniej jedną opcję';
  }
  return null;
};
