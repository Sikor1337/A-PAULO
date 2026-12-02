import type { Key, KeyboardEvent, ReactNode } from 'react';
import { useFillViewportHeight } from '@/hooks/useFillViewportHeight';

export interface Column<T> {
  /** Stable column identity (also used as React key). */
  id: string;
  header: ReactNode;
  /** Width utility class, e.g. "w-[20%]". */
  widthClass?: string;
  align?: 'left' | 'center';
  /** When set, the header becomes a sort toggle for this field. */
  sortKey?: keyof T;
  /** Extra classes for the body cell (<td>). */
  cellClassName?: string;
  /** Click handler attached to this body cell (e.g. open details). */
  onClick?: (row: T) => void;
  /** Optional mobile label when the desktop header is not text. */
  mobileLabel?: string;
  /** Hide supporting columns from the mobile card layout. */
  hideOnMobile?: boolean;
  /**
   * Role on the phone card: "title" (bold, top left), "badge" (top right), "line" (muted line, no label).
   * Without any "title" column the card falls back to labelled rows.
   */
  mobileRole?: 'title' | 'badge' | 'line';
  render: (row: T) => ReactNode;
}

interface DataTableProps<T> {
  columns: Column<T>[];
  rows: T[];
  isLoading: boolean;
  getRowKey: (row: T) => Key;
  toggleSort: (key: keyof T) => void;
  sortIcon: (key: keyof T) => string;
  emptyText?: string;
  /** Makes whole rows (desktop) and cards (mobile) clickable and keyboard-operable. */
  onRowClick?: (row: T) => void;
  /** Shows an error message (with a retry button when `onRetry` is set) instead of an empty list. */
  isError?: boolean;
  errorText?: string;
  onRetry?: () => void;
}

const ErrorState = ({ text, onRetry }: { text: string; onRetry?: () => void }) => (
  <div role="alert" className="flex flex-col items-center gap-3 text-sm font-medium text-red-700">
    <p>{text}</p>
    {onRetry && (
      <button
        type="button"
        onClick={onRetry}
        className="min-h-10 rounded-lg border border-red-300 bg-white px-4 text-sm font-medium text-red-700 hover:bg-red-50"
      >
        Spróbuj ponownie
      </button>
    )}
  </div>
);

const headerLabel = <T,>(column: Column<T>) => {
  if (column.mobileLabel) return column.mobileLabel;
  if (typeof column.header === 'string' || typeof column.header === 'number') return String(column.header);
  return '';
};

const ACTIONS_COLUMN_ID = 'actions';
const ACTIONS_WIDTH = '3rem';
const PERCENT_WIDTH = /w-\[(\d+(?:\.\d+)?)%\]/;

const percentOf = <T,>(column: Column<T>) => Number(PERCENT_WIDTH.exec(column.widthClass ?? '')?.[1] ?? 0);

/**
 * The trailing actions column keeps a constant width; the remaining percentage widths are rescaled
 * so they share the rest of the table, instead of leaving the spare room to the actions column
 * when other columns are hidden.
 */
const columnWidthStyle = <T,>(column: Column<T>, columns: Column<T>[]) => {
  if (column.id === ACTIONS_COLUMN_ID) return { width: ACTIONS_WIDTH, minWidth: ACTIONS_WIDTH, maxWidth: ACTIONS_WIDTH };
  const percent = percentOf(column);
  const total = columns.filter((c) => c.id !== ACTIONS_COLUMN_ID).reduce((sum, c) => sum + percentOf(c), 0);
  if (!percent || !total || !columns.some((c) => c.id === ACTIONS_COLUMN_ID)) return undefined;
  return { width: `calc((100% - ${ACTIONS_WIDTH}) * ${percent / total})` };
};

/** Generic sortable table. On phones, rows are rendered as labeled cards instead of a squeezed table. */
function DataTable<T>({
  columns,
  rows,
  isLoading,
  getRowKey,
  toggleSort,
  sortIcon,
  emptyText = 'Brak wyników',
  onRowClick,
  isError = false,
  errorText = 'Nie udało się pobrać danych.',
  onRetry,
}: DataTableProps<T>) {
  const showError = isError && rows.length === 0;
  const [tableRef, tableStyle] = useFillViewportHeight<HTMLDivElement>();
  const lastIndex = columns.length - 1;
  const mobileColumns = columns.filter((column) => !column.hideOnMobile);
  const compact = mobileColumns.some((column) => column.mobileRole === 'title');
  const titleColumn = mobileColumns.find((column) => column.mobileRole === 'title');
  const badgeColumns = mobileColumns.filter((column) => column.mobileRole === 'badge');
  const lineColumns = mobileColumns.filter((column) => column.mobileRole === 'line');
  const actionsColumn = mobileColumns.find((column) => column.id === 'actions');

  const rowProps = (row: T) =>
    onRowClick
      ? {
          tabIndex: 0,
          onClick: () => onRowClick(row),
          onKeyDown: (event: KeyboardEvent<HTMLElement>) => {
            if (event.target !== event.currentTarget) return;
            if (event.key === 'Enter' || event.key === ' ') {
              event.preventDefault();
              onRowClick(row);
            }
          },
        }
      : {};

  return (
    <>
      <div className="space-y-3 md:hidden">
        {isLoading ? (
          <div className="rounded-lg border border-gray-200 p-8 text-center text-sm font-medium text-slate-600">
            Ładowanie...
          </div>
        ) : showError ? (
          <div className="rounded-lg border border-gray-200 p-8 text-center">
            <ErrorState text={errorText} onRetry={onRetry} />
          </div>
        ) : rows.length === 0 ? (
          <div className="rounded-lg border border-gray-200 p-8 text-center text-sm font-medium text-slate-600">
            {emptyText}
          </div>
        ) : (
          rows.map((row) => (
            <article
              key={getRowKey(row)}
              className={`rounded-lg border border-gray-200 bg-white p-4 shadow-sm ${onRowClick ? 'cursor-pointer' : ''}`}
              {...rowProps(row)}
            >
              {compact ? (
                <>
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0 text-base font-semibold leading-snug text-slate-900">{titleColumn!.render(row)}</div>
                    <div className="flex shrink-0 flex-col items-end gap-1">{badgeColumns.map((col) => <span key={col.id}>{col.render(row)}</span>)}</div>
                  </div>
                  <div className="mt-2 space-y-0.5 text-sm leading-snug text-slate-600">
                    {lineColumns.map((col) => (
                      <div key={col.id} className="min-w-0">
                        {col.render(row)}
                      </div>
                    ))}
                  </div>
                  {actionsColumn && (
                    <div className="mt-3 flex justify-end border-t border-gray-100 pt-2" onClick={(event) => event.stopPropagation()}>
                      {actionsColumn.render(row)}
                    </div>
                  )}
                </>
              ) : mobileColumns.map((col) => {
                const isActions = col.id === 'actions';
                const label = headerLabel(col);

                if (isActions) {
                  return (
                    <div
                      key={col.id}
                      className="mt-3 flex justify-end border-t border-gray-100 pt-3"
                      onClick={(event) => event.stopPropagation()}
                    >
                      {col.render(row)}
                    </div>
                  );
                }

                return (
                  <div key={col.id} className="grid grid-cols-[minmax(92px,38%)_1fr] gap-3 border-b border-gray-100 py-2 last:border-b-0">
                    <dt className="text-xs font-semibold uppercase text-slate-600">{label}</dt>
                    <dd
                      className={`min-w-0 text-sm leading-snug ${col.align === 'center' ? 'text-left' : ''} ${
                        col.cellClassName ?? ''
                      }`}
                      onClick={col.onClick ? () => col.onClick!(row) : undefined}
                    >
                      {col.render(row)}
                    </dd>
                  </div>
                );
              })}
            </article>
          ))
        )}
      </div>

      <div
        ref={tableRef}
        style={tableStyle}
        className="hidden overflow-auto rounded-xl border border-slate-300 bg-white shadow-sm md:block"
      >
        <table className="w-full min-w-[760px] border-collapse text-left">
          <thead className="sticky top-0 z-10 [&_th]:border-b [&_th]:border-slate-300">
            <tr className="sticky top-0 z-10 border-b border-slate-200 bg-slate-100 text-xs font-semibold uppercase tracking-wide text-slate-700">
              {columns.map((col, i) => {
                const borderR = i !== lastIndex ? 'border-r border-slate-200' : '';
                const alignCls = col.align === 'center' ? 'text-center' : '';
                const sortable = col.sortKey ? 'cursor-pointer select-none' : '';
                return (
                  <th
                    key={col.id}
                    style={columnWidthStyle(col, columns)}
                    className={`px-3 py-2 ${col.widthClass ?? ''} ${borderR} ${alignCls} ${sortable}`}
                    onClick={col.sortKey ? () => toggleSort(col.sortKey as keyof T) : undefined}
                  >
                    {col.header}
                    {col.sortKey ? sortIcon(col.sortKey) : ''}
                  </th>
                );
              })}
            </tr>
          </thead>
          <tbody className="text-sm">
            {isLoading ? (
              <tr>
                <td colSpan={columns.length} className="p-10 text-center text-slate-600">
                  Ładowanie...
                </td>
              </tr>
            ) : showError ? (
              <tr>
                <td colSpan={columns.length} className="p-10 text-center">
                  <ErrorState text={errorText} onRetry={onRetry} />
                </td>
              </tr>
            ) : rows.length === 0 ? (
              <tr>
                <td colSpan={columns.length} className="p-10 text-center text-slate-600">
                  {emptyText}
                </td>
              </tr>
            ) : (
              rows.map((row) => (
                <tr
                  key={getRowKey(row)}
                  className={`border-b transition-colors last:border-0 hover:bg-indigo-50 ${onRowClick ? 'cursor-pointer' : ''}`}
                  {...rowProps(row)}
                >
                  {columns.map((col, i) => {
                    const borderR = i !== lastIndex ? 'border-r' : '';
                    const alignCls = col.align === 'center' ? 'text-center' : '';
                    return (
                      <td
                        key={col.id}
                        className={`${/(^|\s)px-/.test(col.cellClassName ?? '') ? '' : 'p-3'} ${borderR} ${alignCls} ${col.cellClassName ?? ''}`}
                        onClick={
                          col.id === 'actions'
                            ? (event) => event.stopPropagation()
                            : col.onClick
                              ? () => col.onClick!(row)
                              : undefined
                        }
                      >
                        {col.render(row)}
                      </td>
                    );
                  })}
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </>
  );
}

export default DataTable;
