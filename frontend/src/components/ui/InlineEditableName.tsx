import { useRef, useState } from 'react';

interface InlineEditableNameProps {
  text: string;
  canEdit: boolean;
  /** Persists the new name; a rejected promise keeps the editor open. */
  onSave: (value: string) => Promise<unknown>;
  label: string;
  /** Shown when the name is empty. */
  placeholder?: string;
}

/** Single-line title that turns into an input on double click. Enter or blur saves, Esc cancels. */
const InlineEditableName = ({ text, canEdit, onSave, label, placeholder = '' }: InlineEditableNameProps) => {
  const [draft, setDraft] = useState<string | null>(null);
  const [isSaving, setIsSaving] = useState(false);
  const isFinishing = useRef(false);

  if (draft === null) {
    return (
      <span
        className={`truncate ${canEdit ? 'cursor-text' : ''}`}
        title={canEdit ? 'Kliknij dwukrotnie, aby zmienić nazwę' : undefined}
        onDoubleClick={canEdit ? () => setDraft(text) : undefined}
      >
        {text || placeholder}
      </span>
    );
  }

  const finish = async (save: boolean) => {
    if (isFinishing.current) return;
    const value = draft.trim();
    if (!save || value === '' || value === text) {
      setDraft(null);
      return;
    }
    isFinishing.current = true;
    setIsSaving(true);
    try {
      await onSave(value);
      setDraft(null);
    } catch {
      // The mutation reports the error; stay in edit mode so the input is not lost.
    } finally {
      isFinishing.current = false;
      setIsSaving(false);
    }
  };

  return (
    <input
      autoFocus
      aria-label={label}
      value={draft}
      disabled={isSaving}
      onChange={(event) => setDraft(event.target.value)}
      onBlur={() => void finish(true)}
      onKeyDown={(event) => {
        if (event.key === 'Escape') {
          event.preventDefault();
          void finish(false);
        } else if (event.key === 'Enter') {
          event.preventDefault(); // do not submit the surrounding group form
          void finish(true);
        }
      }}
      className="h-9 min-w-0 rounded-lg border border-indigo-400 bg-white px-2 text-lg font-semibold text-slate-900 outline-none ring-1 ring-indigo-200 disabled:opacity-60"
    />
  );
};

export default InlineEditableName;
