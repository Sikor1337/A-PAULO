import { useState } from 'react';
import { useForm, useWatch } from 'react-hook-form';
import type { FocusEvent } from 'react';
import FormPanel from '@/components/ui/FormPanel';
import { formTabId, formTabPanelId } from '@/components/ui/formTabIds';
import GroupNameCell from '@/components/ui/GroupNameCell';
import StatusBadge from '@/components/ui/StatusBadge';
import { SelectInput, SwitchRow, TextArea, TextInput } from '@/components/ui/form';
import { useGroupList } from '@/hooks/useGroups';
import { beneficiaryStatusColor } from '@/lib/statusColors';
import { formatPolishPhone, rules, sanitizePhoneInput } from '@/lib/validation';
import type { Beneficiary, BeneficiaryInput } from '@/types';

interface Props {
  beneficiary: Beneficiary | null;
  onClose: () => void;
  onSave: (args: { id: number | null; data: BeneficiaryInput }) => void;
  isPending: boolean;
}

const STATUS_OPTIONS = [
  { value: 'OBECNY', label: 'Obecny' },
  { value: 'DPS_ZOL', label: 'DPS/ZOL' },
  { value: 'BYŁY', label: 'Były' },
  { value: 'ZMARŁY', label: 'Zmarły' },
];

type TabKey = 'basic' | 'notes';

function defaults(b: Beneficiary | null): BeneficiaryInput {
  return {
    group: b?.group ?? null,
    full_name: b?.full_name ?? '',
    address: b?.address ?? '',
    phone: b?.phone ?? '',
    family_phone: b?.family_phone ?? '',
    status: b?.status ?? 'OBECNY',
    bo_enrolled: b?.bo_enrolled ?? false,
    description: b?.description ?? '',
    current_info: b?.current_info ?? '',
  };
}

const phoneSanitizer = (e: React.FormEvent<HTMLInputElement>) => {
  e.currentTarget.value = sanitizePhoneInput(e.currentTarget.value);
};

/** Create/edit form for a beneficiary, shown as a side panel (same shape as BeneficiaryDrawer). */
const BeneficiaryFormPanel = ({ beneficiary, onClose, onSave, isPending }: Props) => {
  const {
    register,
    handleSubmit,
    setValue,
    setFocus,
    control,
    formState: { errors, isDirty },
  } = useForm<BeneficiaryInput>({ defaultValues: defaults(beneficiary), mode: 'onTouched' });

  const { data: groups } = useGroupList();
  const fullName = useWatch({ control, name: 'full_name' });
  const status = useWatch({ control, name: 'status' });

  const [activeTab, setActiveTab] = useState<TabKey>('basic');

  const submit = handleSubmit((form) => {
    onSave({ id: beneficiary?.id ?? null, data: form });
  }, (invalid) => {
    // Every required field lives on the first tab; bring it into view before focusing the error.
    setActiveTab('basic');
    const first = Object.keys(invalid)[0] as keyof BeneficiaryInput | undefined;
    if (first) setTimeout(() => setFocus(first), 0);
  });

  /** Registers a phone field that normalises a bare 9-digit number to "123 456 789" on blur. */
  const phoneField = (name: 'phone' | 'family_phone') => {
    const field = register(name, name === 'phone' ? rules.requiredPhone() : rules.optionalPhone());
    return {
      ...field,
      onBlur: (event: FocusEvent<HTMLInputElement>) => {
        const formatted = formatPolishPhone(event.target.value);
        if (formatted !== event.target.value) setValue(name, formatted);
        return field.onBlur(event);
      },
    };
  };

  const groupChip = beneficiary ? (
    <span>
      {beneficiary.group_name ? (
        <GroupNameCell value={beneficiary.group_name} color={beneficiary.group_color} groupId={beneficiary.group} />
      ) : (
        <span className="inline-flex items-center rounded border border-slate-200 bg-slate-50 px-2 py-0.5 text-xs font-semibold text-slate-600">
          Grupa: brak
        </span>
      )}
    </span>
  ) : null;

  return (
    <FormPanel
      title={fullName.trim() || 'Nowy podopieczny'}
      kicker={beneficiary ? 'Edytujesz podopiecznego' : 'Dodajesz podopiecznego'}
      meta={
        <>
          <StatusBadge status={status} colorClass={beneficiaryStatusColor(status)} />
          {groupChip}
        </>
      }
      onClose={onClose}
      onSubmit={submit}
      isPending={isPending}
      isDirty={isDirty}
      requireChanges={beneficiary !== null}
      tabs={[
        { key: 'basic', label: 'Dane podstawowe', hasError: Boolean(errors.full_name || errors.address || errors.phone || errors.family_phone) },
        { key: 'notes', label: 'Notatki' },
      ]}
      activeTab={activeTab}
      onTabChange={(key) => setActiveTab(key as TabKey)}
    >
      <div role="tabpanel" id={formTabPanelId('basic')} aria-labelledby={formTabId('basic')} hidden={activeTab !== 'basic'} className="space-y-4">
        <TextInput label="Imię i nazwisko" required autoComplete="off" error={errors.full_name?.message} {...register('full_name', rules.required('Imię i nazwisko jest wymagane'))} />
        <TextInput label="Adres" required autoComplete="off" error={errors.address?.message} {...register('address', rules.required('Adres jest wymagany'))} />
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <TextInput
            label="Telefon"
            required
            type="tel"
            inputMode="tel"
            error={errors.phone?.message}
            onInput={phoneSanitizer}
            {...phoneField('phone')}
          />
          <TextInput
            label="Telefon do rodziny"
            type="tel"
            inputMode="tel"
            autoComplete="off"
            error={errors.family_phone?.message}
            onInput={phoneSanitizer}
            {...phoneField('family_phone')}
          />
        </div>
        <SelectInput
          label="Grupa"
          {...register('group', { setValueAs: (value) => (value === '' || value == null ? null : Number(value)) })}
        >
          <option value="">Brak grupy</option>
          {(groups ?? []).map((group) => (
            <option key={group.id} value={group.id}>
              {group.name}
            </option>
          ))}
        </SelectInput>
        <div className="grid grid-cols-1 items-end gap-4 sm:grid-cols-2">
          <SelectInput label="Status" {...register('status')}>
            {STATUS_OPTIONS.map((option) => (
              <option key={option.value} value={option.value}>
                {option.label}
              </option>
            ))}
          </SelectInput>
          <SwitchRow label="Objęty BO" {...register('bo_enrolled')} />
        </div>
      </div>

      <div role="tabpanel" id={formTabPanelId('notes')} aria-labelledby={formTabId('notes')} hidden={activeTab !== 'notes'} className="space-y-4">
        <TextArea label="Opis podopiecznego" autoGrow {...register('description')} />
        <TextArea
          label="Bieżące informacje"
          autoGrow
          hint="Poprzednie wersje trafiają do zakładki „Historia”."
          {...register('current_info')}
        />
      </div>
    </FormPanel>
  );
};

export default BeneficiaryFormPanel;
