import { useId, useRef, useState } from 'react';
import type { CSSProperties, ReactNode } from 'react';
import PanelResizeHandle from '@/components/ui/PanelResizeHandle';
import { useDialogBehavior } from '@/hooks/useDialogBehavior';
import { usePanelWidth } from '@/hooks/usePanelWidth';

export interface DrawerTab {
  key: string;
  label: string;
  content: ReactNode;
}

interface DrawerProps {
  title: string;
  /** Replaces the plain title text in the header (e.g. an inline editor); `title` stays the accessible name. */
  titleContent?: ReactNode;
  onClose: () => void;
  tabs: DrawerTab[];
  /** Action buttons shown in the footer (e.g. "Edytuj"). */
  actions?: ReactNode;
  /** Badges shown under the title (e.g. status, group). */
  meta?: ReactNode;
}

/** Side panel on desktop, full screen on phones. Only the active tab's content is mounted. */
const Drawer = ({ title, titleContent, onClose, tabs, actions, meta }: DrawerProps) => {
  const panelRef = useRef<HTMLDivElement>(null);
  const titleId = useId();
  const [activeKey, setActiveKey] = useState(tabs[0]?.key ?? '');
  const { width, isDragging, handleProps } = usePanelWidth(400);

  useDialogBehavior(panelRef, { onEscape: onClose });

  const active = tabs.find((tab) => tab.key === activeKey) ?? tabs[0];

  return (
    <div className="fixed inset-0 z-40 flex justify-end bg-black/40" role="presentation" onClick={onClose}>
      <div
        ref={panelRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        onClick={(event) => event.stopPropagation()}
        style={{ '--panel-width': `${width}px` } as CSSProperties} // custom property is not in CSSProperties
        className="relative flex h-dvh w-full max-w-full flex-col bg-white shadow-2xl md:w-[var(--panel-width)] md:rounded-l-2xl"
      >
        <div className="flex items-start justify-between gap-3 border-b border-slate-200 p-4">
          <div className="min-w-0">
            <h2 id={titleId} className="truncate text-lg font-semibold text-slate-900">
              {titleContent ?? title}
            </h2>
            {meta && <div className="mt-1.5 flex flex-wrap items-center gap-2">{meta}</div>}
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Zamknij panel"
            className="flex h-10 w-10 items-center justify-center rounded-lg text-2xl leading-none text-slate-600 hover:bg-slate-100"
          >
            ×
          </button>
        </div>

        {tabs.length > 1 && (
          <div role="tablist" aria-label={title} className="flex gap-1 border-b border-slate-200 px-3">
            {tabs.map((tab) => (
              <button
                key={tab.key}
                type="button"
                role="tab"
                id={`${titleId}-tab-${tab.key}`}
                aria-selected={active?.key === tab.key}
                aria-controls={`${titleId}-panel`}
                onClick={() => setActiveKey(tab.key)}
                className={`-mb-px min-h-11 border-b-2 px-3 text-sm font-medium ${
                  active?.key === tab.key
                    ? 'border-indigo-600 text-indigo-700'
                    : 'border-transparent text-slate-600 hover:text-slate-900'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>
        )}

        <div
          role={tabs.length > 1 ? 'tabpanel' : undefined}
          id={`${titleId}-panel`}
          aria-labelledby={tabs.length > 1 && active ? `${titleId}-tab-${active.key}` : undefined}
          className="flex-1 overflow-y-auto p-4"
        >
          {active?.content}
        </div>

        {actions && <div className="flex flex-wrap justify-end gap-2 border-t border-slate-200 p-4">{actions}</div>}
        <PanelResizeHandle isDragging={isDragging} {...handleProps} />
      </div>
    </div>
  );
};

export default Drawer;
