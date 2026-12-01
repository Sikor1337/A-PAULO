import { useEffect, useId, useRef, useState } from 'react';
import type { ReactNode } from 'react';
import type { ColumnOption } from '@/hooks/useColumnVisibility';

export interface FilterChip {
  key: string;
  label: string;
  onRemove: () => void;
}

interface FilterBarProps {
  search?: { value: string; onChange: (value: string) => void; placeholder?: string };
  /** Filter controls shown inside the "Filtry" popover. */
  children?: ReactNode;
  segmented?: {
    /** Accessible group name (default "Status"). */
    label?: string;
    value: string;
    options: { value: string; label: string }[];
    onChange: (value: string) => void;
  };
  /** Optional "Kolumny" menu to show and hide table columns. */
  columns?: { options: ColumnOption[]; onToggle: (id: string) => void };
  chips: FilterChip[];
  onClearAll: () => void;
  /** Optional result counter, announced politely. */
  resultsLabel?: string;
  /** Page-level actions (e.g. "+ Dodaj"), shown at the end of the same row. */
  actions?: ReactNode;
}

/** Search box, segmented status, "Filtry" popover and removable chips of active filters. */
const FilterBar = ({ search, children, segmented, columns, chips, onClearAll, resultsLabel, actions }: FilterBarProps) => {
  const [open, setOpen] = useState(false);
  const rootRef = useRef<HTMLDivElement>(null);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const popoverId = useId();

  useEffect(() => {
    if (!open) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setOpen(false);
        triggerRef.current?.focus();
      }
    };
    const onPointerDown = (event: MouseEvent) => {
      if (rootRef.current && !rootRef.current.contains(event.target as Node)) setOpen(false);
    };
    document.addEventListener('keydown', onKeyDown);
    document.addEventListener('mousedown', onPointerDown);
    return () => {
      document.removeEventListener('keydown', onKeyDown);
      document.removeEventListener('mousedown', onPointerDown);
    };
  }, [open]);

  return (
    <div className="mb-4 space-y-3">
      <div className="flex flex-wrap items-center gap-3">
        {search && (
          <input
            type="search"
            name="search"
            value={search.value}
            onChange={(event) => search.onChange(event.target.value)}
            placeholder={search.placeholder ?? 'Szukaj...'}
            aria-label={search.placeholder ?? 'Szukaj'}
            className="min-h-10 min-w-48 flex-1 rounded-lg border border-slate-300 bg-white px-3 text-sm"
          />
        )}

        {segmented && (
          <div role="group" aria-label={segmented.label ?? 'Status'} className="inline-flex overflow-hidden rounded-lg border border-slate-300">
            {segmented.options.map((option) => (
              <button
                key={option.value}
                type="button"
                aria-pressed={segmented.value === option.value}
                onClick={() => segmented.onChange(option.value)}
                className={`min-h-10 px-3 text-sm font-medium ${
                  segmented.value === option.value ? 'bg-indigo-600 text-white' : 'bg-white text-slate-700 hover:bg-slate-50'
                }`}
              >
                {option.label}
              </button>
            ))}
          </div>
        )}

        {children && (
          <div ref={rootRef} className="relative">
            <button
              ref={triggerRef}
              type="button"
              aria-expanded={open}
              aria-controls={open ? popoverId : undefined}
              onClick={() => setOpen((value) => !value)}
              className="min-h-10 rounded-lg border border-slate-300 bg-white px-4 text-sm font-semibold text-slate-700 hover:bg-slate-50"
            >
              Filtry
            </button>
            {open && (
              <div
                id={popoverId}
                className="absolute right-0 z-30 mt-1 w-72 max-w-[90vw] space-y-3 rounded-lg border border-slate-200 bg-white p-4 shadow-lg max-sm:fixed max-sm:inset-x-4 max-sm:w-auto max-sm:max-w-none"
              >
                {children}
              </div>
            )}
          </div>
        )}

        {columns && <ColumnsMenu options={columns.options} onToggle={columns.onToggle} />}
        {actions && <div className="ml-auto">{actions}</div>}
      </div>

      {(chips.length > 0 || resultsLabel) && (
        <div className="flex flex-wrap items-center gap-2">
          {chips.map((chip) => (
            <span
              key={chip.key}
              className="inline-flex items-center gap-1 rounded-full bg-indigo-50 py-1 pl-3 pr-1 text-xs font-medium text-indigo-800"
            >
              {chip.label}
              <button
                type="button"
                onClick={chip.onRemove}
                aria-label={`Usuń filtr: ${chip.label}`}
                className="flex h-5 w-5 items-center justify-center rounded-full hover:bg-indigo-100"
              >
                ×
              </button>
            </span>
          ))}
          {chips.length > 0 && (
            <button type="button" onClick={onClearAll} className="text-xs font-semibold text-indigo-700 underline">
              Wyczyść filtry
            </button>
          )}
          {resultsLabel && (
            <span role="status" className="ml-auto text-xs text-slate-600">
              {resultsLabel}
            </span>
          )}
        </div>
      )}
    </div>
  );
};

/** "Kolumny" popover with one checkbox per column; locked columns stay visible. */
const ColumnsMenu = ({ options, onToggle }: { options: ColumnOption[]; onToggle: (id: string) => void }) => {
  const [open, setOpen] = useState(false);
  const rootRef = useRef<HTMLDivElement>(null);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const popoverId = useId();

  useEffect(() => {
    if (!open) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setOpen(false);
        triggerRef.current?.focus();
      }
    };
    const onPointerDown = (event: MouseEvent) => {
      if (rootRef.current && !rootRef.current.contains(event.target as Node)) setOpen(false);
    };
    document.addEventListener('keydown', onKeyDown);
    document.addEventListener('mousedown', onPointerDown);
    return () => {
      document.removeEventListener('keydown', onKeyDown);
      document.removeEventListener('mousedown', onPointerDown);
    };
  }, [open]);

  return (
    <div ref={rootRef} className="relative">
      <button
        ref={triggerRef}
        type="button"
        aria-expanded={open}
        aria-controls={open ? popoverId : undefined}
        onClick={() => setOpen((value) => !value)}
        className="min-h-10 rounded-lg border border-slate-300 bg-white px-4 text-sm font-semibold text-slate-700 hover:bg-slate-50"
      >
        Kolumny
      </button>
      {open && (
        <div
          id={popoverId}
          role="group"
          aria-label="Widoczne kolumny"
          className="absolute right-0 z-30 mt-1 w-56 max-w-[90vw] space-y-1 rounded-lg border border-slate-200 bg-white p-3 shadow-lg max-sm:fixed max-sm:inset-x-4 max-sm:w-auto max-sm:max-w-none"
        >
          {options.map((option) => (
            <label key={option.id} className="flex min-h-9 items-center gap-2 text-sm text-slate-700">
              <input
                type="checkbox"
                name={`column-${option.id}`}
                checked={option.visible}
                disabled={option.locked}
                onChange={() => onToggle(option.id)}
                className="h-4 w-4"
              />
              {option.label}
            </label>
          ))}
        </div>
      )}
    </div>
  );
};

export default FilterBar;
