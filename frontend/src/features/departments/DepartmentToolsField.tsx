import { useEffect, useRef, useState } from 'react';
import { Check, ChevronDown } from 'lucide-react';
import { useDepartmentTools } from '@/hooks/useDepartments';
import type { DepartmentToolKey } from '@/types';

interface DepartmentToolsFieldProps {
  value: DepartmentToolKey[];
  onChange: (next: DepartmentToolKey[]) => void;
}

/** Multi-select of department tools; the list comes from the backend catalog. */
const DepartmentToolsField = ({ value, onChange }: DepartmentToolsFieldProps) => {
  const { data: tools = [], isLoading } = useDepartmentTools();
  const [open, setOpen] = useState(false);
  const rootRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    const onPointerDown = (event: MouseEvent) => {
      if (!rootRef.current?.contains(event.target as Node)) setOpen(false);
    };
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        event.stopPropagation();
        setOpen(false);
      }
    };
    document.addEventListener('mousedown', onPointerDown);
    document.addEventListener('keydown', onKeyDown, true);
    return () => {
      document.removeEventListener('mousedown', onPointerDown);
      document.removeEventListener('keydown', onKeyDown, true);
    };
  }, [open]);

  const toggle = (key: DepartmentToolKey) => {
    onChange(value.includes(key) ? value.filter((item) => item !== key) : [...value, key]);
  };

  const summary = tools.filter((tool) => value.includes(tool.key)).map((tool) => tool.label);

  return (
    <div ref={rootRef}>
      <span className="mb-1 block text-xs font-black uppercase text-gray-400">Narzędzia</span>
      <button
        type="button"
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-label="Wybierz narzędzia"
        disabled={isLoading}
        onClick={() => setOpen((current) => !current)}
        className="flex h-10 w-full items-center justify-between gap-2 rounded-lg border border-gray-200 bg-gray-50 px-3 text-sm font-medium text-gray-700 transition-colors hover:bg-gray-100 disabled:opacity-60"
      >
        <span className={summary.length ? '' : 'text-gray-400'}>
          {summary.length ? summary.join(', ') : 'Brak aktywnych narzędzi'}
        </span>
        <ChevronDown className="h-4 w-4 shrink-0 text-gray-400" aria-hidden />
      </button>
      {open && (
        <ul
          role="listbox"
          aria-multiselectable="true"
          aria-label="Narzędzia działu"
          className="mt-2 rounded-lg border border-gray-200 bg-white p-1"
        >
          {tools.map((tool) => {
            const selected = value.includes(tool.key);
            return (
              <li key={tool.key} role="option" aria-selected={selected}>
                <button
                  type="button"
                  onClick={() => toggle(tool.key)}
                  className="flex min-h-9 w-full items-center justify-between rounded-md px-3 text-sm font-medium text-gray-700 hover:bg-gray-100"
                >
                  {tool.label}
                  {selected && <Check className="h-4 w-4 text-indigo-600" aria-hidden />}
                </button>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
};

export default DepartmentToolsField;
