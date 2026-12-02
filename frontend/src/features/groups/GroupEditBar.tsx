interface GroupEditBarProps {
  isDirty: boolean;
  isPending: boolean;
  canManage: boolean;
  isNew: boolean;
  onCancel: () => void;
}

/** Pinned footer with Save/Cancel while editing or creating (Save submits the surrounding form). */
const GroupEditBar = ({ isDirty, isPending, canManage, isNew, onCancel }: GroupEditBarProps) => {
  if (!canManage) return null;

  const stateText = isPending ? 'Zapisywanie…' : isDirty ? 'Niezapisane zmiany' : '';

  return (
    <div className="flex shrink-0 flex-wrap items-center gap-3 border-t border-slate-200 bg-white p-4 pb-[max(1rem,env(safe-area-inset-bottom))] sm:px-6">
      <p
        aria-live="polite"
        className={`mr-auto flex items-center gap-2 text-sm ${isDirty ? 'font-semibold text-amber-700' : 'text-slate-500'}`}
      >
        {stateText && (
          <>
            <span className={`h-2 w-2 rounded-full ${isDirty ? 'bg-amber-500' : 'bg-slate-300'}`} aria-hidden="true" />
            {stateText}
          </>
        )}
      </p>
      <button
        type="button"
        onClick={onCancel}
        className="min-h-11 rounded-lg border border-slate-300 px-4 text-sm font-semibold text-slate-700 hover:bg-slate-50 sm:min-h-10"
      >
        Anuluj
      </button>
      <button
        type="submit"
        disabled={isPending}
        className="min-h-11 rounded-lg bg-indigo-600 px-5 text-sm font-semibold text-white hover:bg-indigo-700 disabled:cursor-not-allowed disabled:opacity-50 sm:min-h-10"
      >
        {isPending ? 'Zapisywanie...' : isNew ? 'Utwórz Grupę' : 'Zapisz Konfigurację'}
      </button>
    </div>
  );
};

export default GroupEditBar;
