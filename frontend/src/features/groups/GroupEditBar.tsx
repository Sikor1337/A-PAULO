interface GroupEditBarProps {
  isEditing: boolean;
  isDirty: boolean;
  isPending: boolean;
  canManage: boolean;
  isNew: boolean;
  onCancel: () => void;
}

/** "Tryb edycji" bar with Save/Cancel while editing or creating (Save submits the surrounding form). */
const GroupEditBar = ({ isEditing, isDirty, isPending, canManage, isNew, onCancel }: GroupEditBarProps) => {
  if (!canManage) return null;

  if (!isEditing && !isNew) return null;

  return (
    <div className="sticky top-14 z-10 flex flex-wrap items-center justify-between gap-2 rounded-lg border border-indigo-200 bg-indigo-50 px-4 py-2">
      <span className="text-sm font-semibold text-indigo-900">
        {isNew ? 'Nowa grupa' : 'Tryb edycji'}
        {isDirty && <span className="ml-2 font-normal text-indigo-700">(niezapisane zmiany)</span>}
      </span>
      <div className="flex gap-2">
        <button
          type="button"
          onClick={onCancel}
          className="min-h-10 rounded-lg px-4 text-sm font-semibold text-slate-700 hover:bg-white"
        >
          Anuluj
        </button>
        <button
          type="submit"
          disabled={isPending}
          className="min-h-10 rounded-lg bg-indigo-600 px-5 text-sm font-semibold text-white hover:bg-indigo-700 disabled:opacity-60"
        >
          {isPending ? 'Zapisywanie...' : isNew ? 'Utwórz Grupę' : 'Zapisz Konfigurację'}
        </button>
      </div>
    </div>
  );
};

export default GroupEditBar;
