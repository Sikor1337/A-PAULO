interface ListAddButtonProps {
  label: string;
  onClick: () => void;
  /** Accessible name when it should differ from the visible label. */
  ariaLabel?: string;
}

/** Dashed "add" entry placed at the end of a master list (groups, departments). */
const ListAddButton = ({ label, onClick, ariaLabel }: ListAddButtonProps) => (
  <button
    type="button"
    onClick={onClick}
    aria-label={ariaLabel}
    className="flex min-h-9 w-full items-center gap-2 rounded-lg border border-dashed border-slate-300 px-2.5 text-left text-sm text-slate-600 hover:border-indigo-300 hover:bg-indigo-50 hover:text-indigo-700"
  >
    <span aria-hidden="true" className="text-lg leading-none">+</span>
    <span className="truncate">{label}</span>
  </button>
);

export default ListAddButton;
