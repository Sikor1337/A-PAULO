import type { ReactNode } from 'react';
import MoreMenu from '@/components/ui/MoreMenu';
import type { MoreMenuItem } from '@/components/ui/MoreMenu';

interface PageHeaderProps {
  title: string;
  description?: ReactNode;
  primaryAction?: { label: string; onClick: () => void; hidden?: boolean };
  moreActions?: MoreMenuItem[];
}

/** Page title with one primary action and a "Więcej" menu for secondary actions. */
const PageHeader = ({ title, description, primaryAction, moreActions }: PageHeaderProps) => (
  <div className="mb-6 flex flex-wrap items-start justify-between gap-3">
    <div className="min-w-0">
      <h1 className="text-2xl font-bold text-slate-900">{title}</h1>
      {description && <p className="mt-1 text-sm text-slate-600">{description}</p>}
    </div>
    <div className="flex items-center gap-2">
      {moreActions && moreActions.length > 0 && <MoreMenu items={moreActions} />}
      {primaryAction && !primaryAction.hidden && (
        <button
          type="button"
          onClick={primaryAction.onClick}
          className="min-h-10 rounded-lg bg-indigo-600 px-4 text-sm font-semibold text-white hover:bg-indigo-700"
        >
          {primaryAction.label}
        </button>
      )}
    </div>
  </div>
);

export default PageHeader;
