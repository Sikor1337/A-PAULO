import { useEffect, useRef, useState } from 'react';
import { ChevronDown } from 'lucide-react';
import DepartmentIcon from './DepartmentIcon';
import { DEPARTMENT_ICON_IDS } from './departmentIcons';

interface DepartmentIconPickerProps {
  value: string | null;
  onChange: (id: string) => void;
}

/** Icon field: a button showing the current icon; opens a compact list of icons to pick from. */
const DepartmentIconPicker = ({ value, onChange }: DepartmentIconPickerProps) => {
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

  const pick = (id: string) => {
    onChange(id);
    setOpen(false);
  };

  return (
    <div ref={rootRef}>
      <button
        type="button"
        aria-haspopup="true"
        aria-expanded={open}
        aria-label="Wybierz ikonę"
        onClick={() => setOpen((current) => !current)}
        className="flex h-10 items-center gap-2 rounded-lg border border-gray-200 bg-gray-50 px-3 text-gray-600 transition-colors hover:bg-gray-100"
      >
        <DepartmentIcon name={value ?? ''} />
        <ChevronDown className="h-4 w-4 text-gray-400" aria-hidden />
      </button>
      {open && (
        <div
          role="radiogroup"
          aria-label="Ikona działu"
          className="mt-2 flex flex-wrap gap-1 rounded-lg border border-gray-200 bg-white p-2"
        >
          {DEPARTMENT_ICON_IDS.map((id) => {
            const selected = value === id;
            return (
              <button
                key={id}
                type="button"
                role="radio"
                aria-checked={selected}
                aria-label={id}
                title={id}
                onClick={() => pick(id)}
                className={`flex h-8 w-8 items-center justify-center rounded-md transition-colors ${
                  selected
                    ? 'bg-indigo-50 text-indigo-700 ring-1 ring-indigo-500'
                    : 'text-gray-500 hover:bg-gray-100'
                }`}
              >
                <DepartmentIcon name={id} className="h-4 w-4" />
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
};

export default DepartmentIconPicker;
