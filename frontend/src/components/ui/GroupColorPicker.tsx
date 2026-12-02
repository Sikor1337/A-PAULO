import { useEffect, useRef, useState } from 'react';
import GroupColorDot from '@/components/ui/GroupColorDot';
import { GROUP_COLOR_PALETTE } from '@/lib/groupColors';

interface GroupColorPickerProps {
  /** Selected hex colour; empty string or null means no colour. */
  value: string | null;
  onChange: (color: string) => void;
  /** Gesture that opens the palette; double click avoids accidental changes in read-only views. */
  openOn?: 'click' | 'doubleClick';
}

/** Group colour dot that opens a palette popover when clicked. */
const GroupColorPicker = ({ value, onChange, openOn = 'click' }: GroupColorPickerProps) => {
  const [isOpen, setIsOpen] = useState(false);
  const containerRef = useRef<HTMLSpanElement>(null);

  useEffect(() => {
    if (!isOpen) return;
    const onPointerDown = (event: MouseEvent) => {
      if (!containerRef.current?.contains(event.target as Node)) setIsOpen(false); // target is always a DOM node
    };
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setIsOpen(false);
    };
    document.addEventListener('mousedown', onPointerDown);
    document.addEventListener('keydown', onKeyDown);
    return () => {
      document.removeEventListener('mousedown', onPointerDown);
      document.removeEventListener('keydown', onKeyDown);
    };
  }, [isOpen]);

  const pick = (color: string) => {
    onChange(color);
    setIsOpen(false);
  };

  return (
    <span ref={containerRef} className="relative inline-flex">
      <button
        type="button"
        aria-label="Wybierz kolor grupy"
        aria-haspopup="true"
        aria-expanded={isOpen}
        title={openOn === 'click' ? 'Wybierz kolor grupy' : 'Kliknij dwukrotnie, aby zmienić kolor'}
        onClick={openOn === 'click' ? () => setIsOpen((open) => !open) : undefined}
        onDoubleClick={openOn === 'doubleClick' ? () => setIsOpen((open) => !open) : undefined}
        className="flex h-6 w-6 items-center justify-center rounded-full hover:bg-slate-100"
      >
        <GroupColorDot color={value || null} className="!h-3.5 !w-3.5" />
      </button>
      {isOpen && (
        <div
          role="radiogroup"
          aria-label="Kolor grupy"
          className="absolute left-0 top-8 z-30 flex w-max max-w-[16rem] flex-wrap items-center gap-2 rounded-lg border border-slate-200 bg-white p-3 shadow-lg"
        >
          <button
            type="button"
            role="radio"
            aria-checked={!value}
            onClick={() => pick('')}
            className={`h-7 rounded-full border px-3 text-xs font-semibold ${!value ? 'border-indigo-500 text-indigo-700' : 'border-slate-300 text-slate-600'}`}
          >
            Brak
          </button>
          {GROUP_COLOR_PALETTE.map((color) => (
            <button
              key={color}
              type="button"
              role="radio"
              aria-checked={value === color}
              aria-label={`Kolor ${color}`}
              onClick={() => pick(color)}
              className={`h-7 w-7 rounded-full border-2 ${value === color ? 'border-gray-900 ring-2 ring-gray-400 ring-offset-1' : 'border-white'}`}
              style={{ backgroundColor: color }}
            />
          ))}
        </div>
      )}
    </span>
  );
};

export default GroupColorPicker;
