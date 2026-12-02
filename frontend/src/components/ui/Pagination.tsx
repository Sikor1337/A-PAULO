interface PaginationProps {
  skip: number;
  limit: number;
  total: number;
  onChange: (nextSkip: number) => void;
}

const buttonClass =
  'min-h-10 min-w-10 rounded-lg border border-slate-300 bg-white px-4 text-sm font-medium text-slate-800 hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-50';

/** Previous/next paging controls with the visible range and total. */
const Pagination = ({ skip, limit, total, onChange }: PaginationProps) => {
  const from = total === 0 ? 0 : skip + 1;
  const to = Math.min(skip + limit, total);
  return (
    <nav aria-label="Paginacja" className="flex flex-wrap items-center justify-between gap-3 py-3">
      <p className="text-sm text-slate-700" aria-live="polite">
        {from}–{to} z {total}
      </p>
      <div className="flex gap-2">
        <button
          type="button"
          aria-label="Poprzednia strona"
          className={buttonClass}
          disabled={skip <= 0}
          onClick={() => onChange(Math.max(0, skip - limit))}
        >
          Poprzednia
        </button>
        <button
          type="button"
          aria-label="Następna strona"
          className={buttonClass}
          disabled={skip + limit >= total}
          onClick={() => onChange(skip + limit)}
        >
          Następna
        </button>
      </div>
    </nav>
  );
};

export default Pagination;
