import { useRef } from 'react';
import type { ChangeEvent } from 'react';
import Avatar from '@/components/ui/Avatar';
import { VOLUNTEER_PHOTO_ACCEPT } from '@/services/volunteerService';

interface Props {
  name: string;
  /** Image to show (local preview of a pending file, or the stored photo); null shows initials. */
  src: string | null;
  /** False in create mode: the photo can only be added to a saved volunteer. */
  enabled: boolean;
  /** A photo is currently shown or pending, so "Usuń zdjęcie" makes sense. */
  canRemove: boolean;
  /** The stored photo is marked for removal; offers to undo. */
  markedForRemoval: boolean;
  disabled: boolean;
  error: string | null;
  onSelect: (file: File) => void;
  onRemove: () => void;
  onUndoRemove: () => void;
}

/** Photo block of the volunteer form. Changes are only collected here; the form applies them on Save. */
const VolunteerPhotoSection = ({
  name,
  src,
  enabled,
  canRemove,
  markedForRemoval,
  disabled,
  error,
  onSelect,
  onRemove,
  onUndoRemove,
}: Props) => {
  const inputRef = useRef<HTMLInputElement>(null);

  const handleChange = (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    event.target.value = '';
    if (file) onSelect(file);
  };

  return (
    <section aria-label="Zdjęcie profilowe" className="space-y-2">
      <div className="flex items-center gap-4">
        <Avatar name={name || 'Wolontariusz'} src={src} size="lg" />
        {enabled ? (
          <div className="flex flex-wrap items-center gap-2">
            <input
              ref={inputRef}
              type="file"
              accept={VOLUNTEER_PHOTO_ACCEPT}
              onChange={handleChange}
              className="sr-only"
              aria-label="Wybierz zdjęcie"
              tabIndex={-1}
            />
            <button
              type="button"
              onClick={() => inputRef.current?.click()}
              disabled={disabled}
              className="min-h-10 rounded-lg border border-slate-300 px-3 text-sm font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-50"
            >
              {src ? 'Zmień zdjęcie' : 'Dodaj zdjęcie'}
            </button>
            {canRemove && (
              <button
                type="button"
                onClick={onRemove}
                disabled={disabled}
                className="min-h-10 rounded-lg px-3 text-sm font-semibold text-rose-700 hover:bg-rose-50 disabled:opacity-50"
              >
                Usuń zdjęcie
              </button>
            )}
            {markedForRemoval && (
              <button
                type="button"
                onClick={onUndoRemove}
                disabled={disabled}
                className="min-h-10 rounded-lg px-3 text-sm font-semibold text-indigo-700 hover:bg-indigo-50 disabled:opacity-50"
              >
                Cofnij usunięcie
              </button>
            )}
          </div>
        ) : (
          <p className="text-sm text-slate-500">Zdjęcie dodasz po zapisaniu wolontariusza.</p>
        )}
      </div>
      <p className="text-xs text-slate-500">JPG, PNG lub WEBP, do 5 MB. Zmiana zostanie zapisana po kliknięciu „Zapisz zmiany”.</p>
      {error && (
        <p role="alert" className="text-sm text-rose-700">
          {error}
        </p>
      )}
    </section>
  );
};

export default VolunteerPhotoSection;
