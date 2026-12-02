import { useRef, useState } from 'react';
import ExpandableText from '@/components/ui/ExpandableText';

interface InlineEditableTextProps {
  text: string;
  /** Without edit rights the text is rendered read-only. */
  canEdit: boolean;
  /** Persists the new value; a rejected promise keeps the editor open. */
  onSave: (value: string) => Promise<unknown>;
  emptyLabel?: string;
  label: string;
}

/** Read-only text that turns into a textarea on double click. Ctrl+Enter or blur saves, Esc cancels. */
const InlineEditableText = ({ text, canEdit, onSave, emptyLabel, label }: InlineEditableTextProps) => {
  const [draft, setDraft] = useState<string | null>(null);
  const [isSaving, setIsSaving] = useState(false);
  const isFinishing = useRef(false);

  if (!canEdit) return <ExpandableText text={text} emptyLabel={emptyLabel} />;

  if (draft === null) {
    return (
      <span
        className="block min-w-0 flex-1 cursor-text"
        title="Kliknij dwukrotnie, aby edytować"
        onDoubleClick={() => setDraft(text)}
      >
        <ExpandableText text={text} emptyLabel={emptyLabel} />
      </span>
    );
  }

  const finish = async (save: boolean) => {
    if (isFinishing.current) return;
    if (!save || draft === text) {
      setDraft(null);
      return;
    }
    isFinishing.current = true;
    setIsSaving(true);
    try {
      await onSave(draft);
      setDraft(null);
    } catch {
      // The mutation reports the error; stay in edit mode so the input is not lost.
    } finally {
      isFinishing.current = false;
      setIsSaving(false);
    }
  };

  return (
    <textarea
      autoFocus
      aria-label={label}
      value={draft}
      disabled={isSaving}
      rows={3}
      onChange={(event) => setDraft(event.target.value)}
      onBlur={() => void finish(true)}
      onKeyDown={(event) => {
        if (event.key === 'Escape') {
          event.preventDefault();
          void finish(false);
        } else if (event.key === 'Enter' && (event.ctrlKey || event.metaKey)) {
          event.preventDefault();
          void finish(true);
        }
      }}
      className="min-w-0 flex-1 rounded border border-indigo-400 bg-white p-1.5 text-sm text-slate-900 outline-none ring-1 ring-indigo-200 disabled:opacity-60"
    />
  );
};

export default InlineEditableText;
