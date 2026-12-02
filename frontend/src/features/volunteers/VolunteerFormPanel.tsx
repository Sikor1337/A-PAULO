import { useState } from 'react';
import { useForm, useWatch } from 'react-hook-form';
import type { FocusEvent } from 'react';
import FormPanel from '@/components/ui/FormPanel';
import { formTabId, formTabPanelId } from '@/components/ui/formTabIds';
import StatusBadge from '@/components/ui/StatusBadge';
import { Field, SelectInput, TextArea, TextInput } from '@/components/ui/form';
import { toDateInputValue } from '@/lib/date';
import { volunteerStatusColor } from '@/lib/statusColors';
import { formatPolishPhone, rules, sanitizePhoneInput } from '@/lib/validation';
import { useFunctions } from '@/hooks/useFunctions';
import { useHasPermission } from '@/hooks/usePermissions';
import { useObjectUrl } from '@/hooks/useObjectUrl';
import { useVolunteerPhoto } from '@/hooks/useVolunteerPhoto';
import { parseApiError } from '@/lib/errors';
import { validateVolunteerPhoto } from '@/services/volunteerService';
import VolunteerPhotoSection from '@/features/volunteers/VolunteerPhotoSection';
import type { Volunteer, VolunteerInput } from '@/types';

interface Props {
  /** Volunteer being edited, or null when adding a new one. */
  volunteer: Volunteer | null;
  onClose: () => void;
  onSave: (args: { id: number | null; data: VolunteerInput }) => void;
  isPending: boolean;
}

type TabKey = 'basic' | 'assignments' | 'notes';

type PhotoState = Pick<Volunteer, 'id' | 'has_photo' | 'photo_updated_at'>;

function photoStateOf(v: Volunteer | null): PhotoState | null {
  return v ? { id: v.id, has_photo: Boolean(v.has_photo), photo_updated_at: v.photo_updated_at ?? null } : null;
}

const STATUS_OPTIONS = [
  { value: 'Nowy', label: 'Nowy' },
  { value: 'Aktywny', label: 'Aktywny' },
  { value: 'Były', label: 'Były' },
];

const READINESS_OPTIONS = [
  { value: 'BRAK', label: 'Nie określono' },
  { value: 'GOTOWY', label: 'Gotowy na podopiecznego' },
  { value: 'NIE_CHCE', label: 'Nie chce podopiecznego' },
];

function defaults(v: Volunteer | null): VolunteerInput {
  return {
    full_name: v?.full_name ?? '',
    email: v?.email ?? '',
    phone: v?.phone ?? '',
    status: v?.status ?? 'Nowy',
    readiness: v?.readiness ?? 'BRAK',
    function_ids: v?.function_ids ?? [],
    join_date: toDateInputValue(v?.join_date),
    social_link: v?.social_link ?? '',
    notes: v?.notes ?? '',
  };
}

/** Create/edit form for a volunteer, shown as a side panel with tabs (same shape as VolunteerDrawer). */
const VolunteerFormPanel = ({ volunteer, onClose, onSave, isPending }: Props) => {
  const { data: functions, save: saveFunction } = useFunctions();
  const [newFunctionName, setNewFunctionName] = useState('');
  const [isCreatingFunction, setIsCreatingFunction] = useState(false);
  const [activeTab, setActiveTab] = useState<TabKey>('basic');
  const { hasPermission: canManagePhoto } = useHasPermission('CAN_MANAGE_VOLUNTEERS');
  // Photo changes are only collected until Save; this is the server's view of the photo,
  // replaced by each upload/removal response (the `volunteer` prop is a stale snapshot).
  const [photoState, setPhotoState] = useState<PhotoState | null>(() => photoStateOf(volunteer));
  const [pendingFile, setPendingFile] = useState<File | null>(null);
  const [removePhoto, setRemovePhoto] = useState(false);
  const [photoError, setPhotoError] = useState<string | null>(null);
  const photo = useVolunteerPhoto(photoState);
  const previewUrl = useObjectUrl(pendingFile);
  const hasPendingPhoto = pendingFile !== null || removePhoto;
  const isPhotoBusy = photo.upload.isPending || photo.remove.isPending;
  const shownPhoto = pendingFile ? previewUrl : removePhoto ? null : photo.url;
  const {
    register,
    handleSubmit,
    control,
    setValue,
    setFocus,
    formState: { errors, isDirty },
  } = useForm<VolunteerInput>({ defaultValues: defaults(volunteer), mode: 'onTouched' });

  const fullName = useWatch({ control, name: 'full_name' });
  const status = useWatch({ control, name: 'status' });
  const selectedFunctionIds = useWatch({ control, name: 'function_ids' }) ?? [];
  const selectedFunctions = (functions ?? []).filter((item) => selectedFunctionIds.includes(item.id));
  const availableFunctions = (functions ?? []).filter(
    (item) => item.is_active && !item.is_system && !selectedFunctionIds.includes(item.id),
  );

  const addFunction = (id: number) => {
    setValue('function_ids', [...selectedFunctionIds, id], { shouldDirty: true });
  };

  const removeFunction = (id: number) => {
    setValue('function_ids', selectedFunctionIds.filter((functionId) => functionId !== id), { shouldDirty: true });
  };

  const createFunction = () => {
    const name = newFunctionName.trim();
    if (!name) return;
    saveFunction.mutate(
      { id: null, data: { name } },
      {
        onSuccess: () => {
          setNewFunctionName('');
          setIsCreatingFunction(false);
        },
      },
    );
  };

  const selectPhoto = (file: File) => {
    const problem = validateVolunteerPhoto(file);
    setPhotoError(problem);
    if (problem) return;
    setPendingFile(file);
    setRemovePhoto(false);
  };

  const removeShownPhoto = () => {
    setPhotoError(null);
    if (pendingFile) {
      setPendingFile(null);
      return;
    }
    setRemovePhoto(true);
  };

  /** Applies the pending photo change; returns false (and shows why) when it failed. */
  const applyPhoto = async (): Promise<boolean> => {
    if (!photoState || !hasPendingPhoto) return true;
    setPhotoError(null);
    try {
      const updated = pendingFile ? await photo.upload.mutateAsync(pendingFile) : await photo.remove.mutateAsync();
      setPhotoState(photoStateOf(updated));
      setPendingFile(null);
      setRemovePhoto(false);
      return true;
    } catch (error) {
      setPhotoError(parseApiError(error, 'Nie udało się zapisać zdjęcia.'));
      return false;
    }
  };

  const submit = handleSubmit(
    async (data) => {
      if (!(await applyPhoto())) return;
      if (volunteer !== null && !isDirty) {
        // Only the photo changed: nothing to PATCH, the panel just closes.
        onClose();
        return;
      }
      onSave({ id: volunteer?.id ?? null, data: { ...data, join_date: data.join_date || null } });
    },
    (invalid) => {
      // Every validated field lives on the first tab; bring it into view before focusing the error.
      setActiveTab('basic');
      const first = Object.keys(invalid)[0] as keyof VolunteerInput | undefined;
      if (first) setTimeout(() => setFocus(first), 0);
    },
  );

  /** Registers the phone field; a bare 9-digit number is normalised to "123 456 789" on blur. */
  const phoneField = () => {
    const field = register('phone', rules.requiredPhone());
    return {
      ...field,
      onBlur: (event: FocusEvent<HTMLInputElement>) => {
        const formatted = formatPolishPhone(event.target.value);
        if (formatted !== event.target.value) setValue('phone', formatted);
        return field.onBlur(event);
      },
    };
  };

  return (
    <FormPanel
      title={fullName.trim() || 'Nowy wolontariusz'}
      kicker={volunteer ? 'Edytujesz wolontariusza' : 'Dodajesz wolontariusza'}
      meta={<StatusBadge status={status} colorClass={volunteerStatusColor(status)} />}
      onClose={onClose}
      onSubmit={submit}
      isPending={isPending || isPhotoBusy}
      isDirty={isDirty || hasPendingPhoto}
      requireChanges={volunteer !== null}
      tabs={[
        {
          key: 'basic',
          label: 'Dane podstawowe',
          hasError: Boolean(errors.full_name || errors.email || errors.phone || errors.join_date),
        },
        { key: 'assignments', label: 'Funkcje i grupy' },
        { key: 'notes', label: 'Notatki' },
      ]}
      activeTab={activeTab}
      onTabChange={(key) => setActiveTab(key as TabKey)}
    >
      <div
        role="tabpanel"
        id={formTabPanelId('basic')}
        aria-labelledby={formTabId('basic')}
        hidden={activeTab !== 'basic'}
        className="space-y-4"
      >
        {canManagePhoto && (
          <VolunteerPhotoSection
            name={fullName}
            src={shownPhoto}
            enabled={volunteer !== null}
            canRemove={pendingFile !== null || (Boolean(photoState?.has_photo) && !removePhoto)}
            markedForRemoval={removePhoto}
            disabled={isPending || isPhotoBusy}
            error={photoError}
            onSelect={selectPhoto}
            onRemove={removeShownPhoto}
            onUndoRemove={() => setRemovePhoto(false)}
          />
        )}
        <TextInput label="Imię i nazwisko" required autoComplete="off" error={errors.full_name?.message} {...register('full_name', rules.required('Imię i nazwisko jest wymagane'))} />
        <TextInput label="Email" required type="email" inputMode="email" autoComplete="off" error={errors.email?.message} {...register('email', rules.requiredEmail())} />
        <TextInput
          label="Telefon"
          required
          type="tel"
          inputMode="tel"
          autoComplete="off"
          error={errors.phone?.message}
          onInput={(e) => {
            e.currentTarget.value = sanitizePhoneInput(e.currentTarget.value);
          }}
          {...phoneField()}
        />
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <SelectInput label="Status" {...register('status')}>
            {STATUS_OPTIONS.map((option) => (
              <option key={option.value} value={option.value}>
                {option.label}
              </option>
            ))}
          </SelectInput>
          <TextInput label="Data przystąpienia" type="date" max="9999-12-31" error={errors.join_date?.message} {...register('join_date', rules.joinDate())} />
        </div>
        <TextInput label="Profil społecznościowy (URL)" autoComplete="off" {...register('social_link')} />
      </div>

      <div
        role="tabpanel"
        id={formTabPanelId('assignments')}
        aria-labelledby={formTabId('assignments')}
        hidden={activeTab !== 'assignments'}
        className="space-y-4"
      >
        <SelectInput label="Gotowość na podopiecznego" {...register('readiness')}>
          {READINESS_OPTIONS.map((option) => (
            <option key={option.value} value={option.value}>
              {option.label}
            </option>
          ))}
        </SelectInput>

        <Field label="Funkcje">
          <div className="space-y-2">
            {selectedFunctions.length > 0 && (
              <div className="flex flex-wrap gap-1.5">
                {selectedFunctions.map((item) => (
                  <span key={item.id} className="inline-flex items-center gap-1 rounded-full bg-indigo-50 py-1 pl-3 pr-1.5 text-sm font-medium text-indigo-800">
                    {item.name}
                    <button
                      type="button"
                      onClick={() => removeFunction(item.id)}
                      className="flex h-6 w-6 items-center justify-center rounded-full text-indigo-400 hover:bg-indigo-100 hover:text-rose-600"
                      aria-label={`Usuń funkcję: ${item.name}`}
                    >
                      &times;
                    </button>
                  </span>
                ))}
              </div>
            )}

            <SelectInput
              aria-label="Dodaj funkcję"
              value=""
              onChange={(e) => {
                const id = Number(e.target.value);
                if (id) addFunction(id);
              }}
            >
              <option value="">+ Dodaj funkcję…</option>
              {availableFunctions.map((item) => (
                <option key={item.id} value={item.id}>
                  {item.name}
                </option>
              ))}
            </SelectInput>

            {isCreatingFunction ? (
              <div className="flex gap-2">
                <input
                  autoFocus
                  value={newFunctionName}
                  onChange={(e) => setNewFunctionName(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') {
                      e.preventDefault();
                      createFunction();
                    }
                    if (e.key === 'Escape') {
                      e.stopPropagation();
                      setIsCreatingFunction(false);
                      setNewFunctionName('');
                    }
                  }}
                  aria-label="Nowa funkcja"
                  placeholder="Nazwa nowej funkcji"
                  className="min-h-11 sm:min-h-10 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm outline-none focus:border-indigo-500 focus:ring-2 focus:ring-indigo-200"
                />
                <button
                  type="button"
                  onClick={createFunction}
                  disabled={saveFunction.isPending || !newFunctionName.trim()}
                  className="min-h-11 sm:min-h-10 shrink-0 rounded-lg bg-indigo-600 px-4 text-sm font-semibold text-white hover:bg-indigo-700 disabled:opacity-50"
                >
                  Utwórz
                </button>
              </div>
            ) : (
              <button
                type="button"
                onClick={() => setIsCreatingFunction(true)}
                className="text-sm font-semibold text-indigo-700 hover:underline"
              >
                Nie ma na liście? Utwórz nową funkcję
              </button>
            )}
          </div>
        </Field>
      </div>

      <div
        role="tabpanel"
        id={formTabPanelId('notes')}
        aria-labelledby={formTabId('notes')}
        hidden={activeTab !== 'notes'}
        className="space-y-4"
      >
        <TextArea label="Notatki" autoGrow {...register('notes')} />
      </div>
    </FormPanel>
  );
};

export default VolunteerFormPanel;
