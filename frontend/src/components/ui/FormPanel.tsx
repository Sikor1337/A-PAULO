import { useId, useRef } from 'react';
import type { CSSProperties, FormEventHandler, ReactNode } from 'react';
import PanelResizeHandle from '@/components/ui/PanelResizeHandle';
import { useDialogBehavior } from '@/hooks/useDialogBehavior';
import { usePanelWidth } from '@/hooks/usePanelWidth';
import { useUnsavedChanges } from '@/hooks/useUnsavedChanges';
import { formTabId, formTabPanelId } from './formTabIds';

export interface FormPanelTab {
  key: string;
  label: string;
  /** Marks the tab when a field inside it has an error. */
  hasError?: boolean;
}

interface FormPanelProps {
  /** Optional tabs under the header. All tab contents stay mounted in `children`; the caller hides inactive ones. */
  tabs?: FormPanelTab[];
  activeTab?: string;
  onTabChange?: (key: string) => void;
  title: string;
  /** Small line above the title, e.g. "Edytujesz podopiecznego". */
  kicker?: string;
  /** Badges shown under the title (status, group). */
  meta?: ReactNode;
  onClose: () => void;
  onSubmit: FormEventHandler<HTMLFormElement>;
  isPending: boolean;
  /** True when the form differs from its saved values. */
  isDirty: boolean;
  /** Disable the submit button until something changes (use for editing existing records). */
  requireChanges?: boolean;
  submitLabel?: string;
  children: ReactNode;
}

/**
 * Side-panel form: same shape as `Drawer` (side panel on desktop, full screen on phones),
 * with a pinned header and a pinned footer so Save is always visible.
 */
const FormPanel = ({
  tabs,
  activeTab,
  onTabChange,
  title,
  kicker,
  meta,
  onClose,
  onSubmit,
  isPending,
  isDirty,
  requireChanges = false,
  submitLabel = 'Zapisz zmiany',
  children,
}: FormPanelProps) => {
  const panelRef = useRef<HTMLFormElement>(null);
  const titleId = useId();
  const { width, isDragging, handleProps } = usePanelWidth(480);
  const confirmDiscard =useUnsavedChanges(isDirty && !isPending);
  const close = async () => {
    if (await confirmDiscard()) onClose();
  };

  useDialogBehavior(panelRef, { onEscape: () => void close() });

  const stateText = isPending ? 'Zapisywanie…' : isDirty ? 'Niezapisane zmiany' : requireChanges ? 'Brak zmian' : '';

  return (
    <div className="fixed inset-0 z-50 flex justify-end bg-black/40" role="presentation" onClick={() => void close()}>
      <form
        ref={panelRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        onSubmit={onSubmit}
        onClick={(event) => event.stopPropagation()}
        noValidate
        style={{ '--panel-width': `${width}px` } as CSSProperties} // custom property is not in CSSProperties
        className="relative flex h-dvh w-full max-w-full flex-col bg-white shadow-2xl md:w-[var(--panel-width)] md:rounded-l-2xl"
      >
        <div className="flex items-start justify-between gap-3 border-b border-slate-200 px-4 py-3">
          <div className="min-w-0">
            {(kicker || meta) && (
              <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
                {kicker && <p className="text-xs font-semibold text-slate-500">{kicker}</p>}
                {meta}
              </div>
            )}
            <h2 id={titleId} className="break-words text-lg font-semibold text-slate-900">
              {title}
            </h2>
          </div>
          <button
            type="button"
            onClick={() => void close()}
            aria-label="Zamknij panel"
            className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg text-2xl leading-none text-slate-600 hover:bg-slate-100"
          >
            ×
          </button>
        </div>

        {tabs && tabs.length > 1 && (
          <div role="tablist" aria-label={title} className="flex gap-1 border-b border-slate-200 px-3">
            {tabs.map((tab) => {
              const selected = tab.key === activeTab;
              return (
                <button
                  key={tab.key}
                  type="button"
                  role="tab"
                  id={formTabId(tab.key)}
                  aria-selected={selected}
                  aria-controls={formTabPanelId(tab.key)}
                  onClick={() => onTabChange?.(tab.key)}
                  className={`-mb-px flex min-h-11 items-center gap-1.5 border-b-2 px-3 text-sm font-medium ${
                    selected ? 'border-indigo-600 text-indigo-700' : 'border-transparent text-slate-600 hover:text-slate-900'
                  }`}
                >
                  {tab.label}
                  {tab.hasError && (
                    <span className="h-2 w-2 rounded-full bg-red-500">
                      <span className="sr-only">Błąd w tej zakładce</span>
                    </span>
                  )}
                </button>
              );
            })}
          </div>
        )}

        <div className="flex-1 overflow-y-auto px-4 py-4 sm:px-5">{children}</div>

        <div className="flex flex-wrap items-center gap-3 border-t border-slate-200 bg-white p-4 pb-[max(1rem,env(safe-area-inset-bottom))]">
          <p
            aria-live="polite"
            className={`mr-auto flex items-center gap-2 text-sm ${isDirty ? 'font-semibold text-amber-700' : 'text-slate-500'}`}
          >
            {stateText && (
              <>
                <span className={`h-2 w-2 rounded-full ${isDirty ? 'bg-amber-500' : 'bg-slate-300'}`} aria-hidden="true" />
                {stateText}
              </>
            )}
          </p>
          <button
            type="button"
            onClick={() => void close()}
            className="min-h-11 sm:min-h-10 rounded-lg border border-slate-300 px-4 text-sm font-semibold text-slate-700 hover:bg-slate-50"
          >
            Anuluj
          </button>
          <button
            type="submit"
            disabled={isPending || (requireChanges && !isDirty)}
            className="min-h-11 sm:min-h-10 rounded-lg bg-indigo-600 px-5 text-sm font-semibold text-white hover:bg-indigo-700 disabled:cursor-not-allowed disabled:opacity-50"
          >
            {submitLabel}
          </button>
        </div>
        <PanelResizeHandle isDragging={isDragging} {...handleProps} />
      </form>
    </div>
  );
};

export default FormPanel;
