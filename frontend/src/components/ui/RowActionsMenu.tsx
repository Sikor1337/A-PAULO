import { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { HistoryDialog } from '@/features/audit/HistoryButton';

export interface RowAction {
  key: string;
  label: string;
  onSelect: () => void;
  tone?: 'default' | 'success' | 'danger';
  disabled?: boolean;
  /** Skip the action entirely (handy for permission checks). */
  hidden?: boolean;
}

interface RowActionsMenuProps {
  actions: RowAction[];
  /** Adds a "Historia" action that opens the history dialog. */
  history?: { path?: string; infoHistoryPath?: string; entityName: string };
  /** Accessible label of the trigger. */
  label?: string;
  /** Replaces the default (compact, borderless) trigger classes. */
  triggerClassName?: string;
}

const toneClass: Record<NonNullable<RowAction['tone']>, string> = {
  default: 'text-gray-700 hover:bg-gray-100',
  success: 'text-emerald-700 hover:bg-emerald-50',
  danger: 'text-rose-600 hover:bg-rose-50',
};

const MENU_WIDTH = 192;

/** Three-dots trigger that opens an actions menu. Rendered in a portal so table overflow never clips it. */
const RowActionsMenu = ({ actions, history, label = 'Czynności', triggerClassName }: RowActionsMenuProps) => {
  const [isOpen, setIsOpen] = useState(false);
  const [isHistoryOpen, setIsHistoryOpen] = useState(false);
  const [position, setPosition] = useState<{ top: number; left: number } | null>(null);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const menuRef = useRef<HTMLDivElement>(null);

  const items: RowAction[] = [
    ...(history
      ? [{ key: '__history', label: 'Historia', onSelect: () => setIsHistoryOpen(true) } satisfies RowAction]
      : []),
    ...actions.filter((action) => !action.hidden),
  ];

  const close = useCallback(() => setIsOpen(false), []);

  useLayoutEffect(() => {
    if (!isOpen || !triggerRef.current) return;
    const rect = triggerRef.current.getBoundingClientRect();
    const menuHeight = menuRef.current?.offsetHeight ?? 0;
    const openUp = rect.bottom + menuHeight + 8 > window.innerHeight && rect.top > menuHeight;
    setPosition({
      top: openUp ? rect.top - menuHeight - 4 : rect.bottom + 4,
      left: Math.max(8, Math.min(rect.right - MENU_WIDTH, window.innerWidth - MENU_WIDTH - 8)),
    });
  }, [isOpen, items.length]);

  useEffect(() => {
    if (!isOpen) return;
    const onPointerDown = (event: MouseEvent) => {
      const target = event.target as Node; // DOM event targets are always Nodes here
      if (menuRef.current?.contains(target) || triggerRef.current?.contains(target)) return;
      close();
    };
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        close();
        triggerRef.current?.focus();
      }
    };
    document.addEventListener('mousedown', onPointerDown);
    document.addEventListener('keydown', onKeyDown);
    window.addEventListener('resize', close);
    window.addEventListener('scroll', close, true);
    return () => {
      document.removeEventListener('mousedown', onPointerDown);
      document.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('resize', close);
      window.removeEventListener('scroll', close, true);
    };
  }, [isOpen, close]);

  if (items.length === 0) return null;

  return (
    <>
      <button
        ref={triggerRef}
        type="button"
        aria-label={label}
        aria-haspopup="menu"
        aria-expanded={isOpen}
        title={label}
        onClick={(event) => {
          event.stopPropagation();
          setPosition(null);
          setIsOpen((open) => !open);
        }}
        className={
          triggerClassName ??
          'inline-flex h-8 w-8 items-center justify-center rounded-md text-gray-500 transition-colors hover:bg-gray-100 hover:text-gray-800 focus:outline-none focus-visible:ring-2 focus-visible:ring-indigo-400'
        }
      >
        <svg viewBox="0 0 24 24" className="h-5 w-5" fill="currentColor" aria-hidden="true">
          <circle cx="5" cy="12" r="1.6" />
          <circle cx="12" cy="12" r="1.6" />
          <circle cx="19" cy="12" r="1.6" />
        </svg>
      </button>

      {isOpen &&
        createPortal(
          <div
            ref={menuRef}
            role="menu"
            style={{
              position: 'fixed',
              top: position?.top ?? 0,
              left: position?.left ?? 0,
              width: MENU_WIDTH,
              visibility: position ? 'visible' : 'hidden',
            }}
            className="z-[60] rounded-lg border border-gray-200 bg-white py-1 text-left shadow-lg"
          >
            {items.map((action) => (
              <button
                key={action.key}
                type="button"
                role="menuitem"
                disabled={action.disabled}
                onClick={() => {
                  close();
                  triggerRef.current?.focus();
                  action.onSelect();
                }}
                className={`block w-full px-3 py-2 text-left text-sm font-semibold transition-colors disabled:cursor-not-allowed disabled:opacity-40 ${
                  toneClass[action.tone ?? 'default']
                }`}
              >
                {action.label}
              </button>
            ))}
          </div>,
          document.body,
        )}

      {history && (
        <HistoryDialog
          path={history.path}
          infoHistoryPath={history.infoHistoryPath}
          entityName={history.entityName}
          isOpen={isHistoryOpen}
          onClose={() => setIsHistoryOpen(false)}
        />
      )}
    </>
  );
};

export default RowActionsMenu;
