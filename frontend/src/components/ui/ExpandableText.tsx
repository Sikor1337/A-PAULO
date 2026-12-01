import { useCallback, useEffect, useRef, useState } from 'react';
import { NavIcon } from '@/components/icons/NavIcons';

interface ExpandableTextProps {
  text: string;
  className?: string;
  /** Shown instead of the text when it is empty. */
  emptyLabel?: string;
}

/**
 * Wraps long text (also unbroken strings) and clamps it to two lines. When something is cut off, a
 * small chevron button expands the full text and collapses it again.
 */
const ExpandableText = ({ text, className = '', emptyLabel = '—' }: ExpandableTextProps) => {
  const textRef = useRef<HTMLSpanElement>(null);
  const [expanded, setExpanded] = useState(false);
  const [overflowing, setOverflowing] = useState(false);

  const measure = useCallback(() => {
    const element = textRef.current;
    if (!element || expanded) return;
    setOverflowing(element.scrollHeight > element.clientHeight + 1);
  }, [expanded]);

  useEffect(() => {
    measure();
    const element = textRef.current;
    if (!element || typeof ResizeObserver === 'undefined') return;
    const observer = new ResizeObserver(measure);
    observer.observe(element);
    return () => observer.disconnect();
  }, [measure, text]);

  if (!text) return <span className={className}>{emptyLabel}</span>;

  return (
    <span className="flex min-w-0 items-start gap-1">
      <span
        ref={textRef}
        className={`min-w-0 flex-1 [overflow-wrap:anywhere] ${expanded ? '' : 'line-clamp-2'} ${className}`}
      >
        {text}
      </span>
      {(overflowing || expanded) && (
        <button
          type="button"
          aria-expanded={expanded}
          aria-label={expanded ? 'Zwiń tekst' : 'Pokaż cały tekst'}
          title={expanded ? 'Zwiń' : 'Pokaż całość'}
          onClick={() => setExpanded((value) => !value)}
          className="mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded text-slate-500 hover:bg-slate-200 hover:text-slate-800"
        >
          <NavIcon name="chevronDown" size={14} className={expanded ? 'rotate-180' : ''} />
        </button>
      )}
    </span>
  );
};

export default ExpandableText;
