import type { ReactNode } from 'react';
import MoreMenu from '@/components/ui/MoreMenu';
import type { MoreMenuItem } from '@/components/ui/MoreMenu';

interface PageActionsProps {
  primaryAction?: { label: string; onClick: () => void; hidden?: boolean };
  moreActions?: MoreMenuItem[];
}

/** One primary action and a "Więcej" menu for secondary actions. */
export const PageActions = ({ primaryAction, moreActions }: PageActionsProps) => (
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
);

interface PageHeaderProps extends PageActionsProps {
  title: string;
  /** One-line context shown under the top bar (optional). */
  description?: ReactNode;
  /**
   * Show the title as a visible heading. Only for sub-pages whose name is not the top bar
   * breadcrumb (e.g. "Nowe wydarzenie"); regular pages already show their name in the top bar.
   */
  showTitle?: boolean;
}

/**
 * Standard page header. The page name lives in the top bar breadcrumb, so the `<h1>` is visually
 * hidden (kept for screen readers). Visible content is only an optional description and, when the
 * page has no filter toolbar, its actions. Pages with a `FilterBar` pass `PageActions` to it instead.
 */
const PageHeader = ({ title, description, primaryAction, moreActions, showTitle = false }: PageHeaderProps) => {
  const hasActions = Boolean(moreActions?.length) || (primaryAction !== undefined && !primaryAction.hidden);
  const heading = showTitle ? (
    <h1 className="text-lg font-semibold text-slate-900">{title}</h1>
  ) : (
    <h1 className="sr-only">{title}</h1>
  );
  if (!showTitle && !description && !hasActions) return heading;
  return (
    <div className="mb-3 flex flex-wrap items-center justify-between gap-x-4 gap-y-2">
      <div className="min-w-0">
        {heading}
        {description && <p className="text-sm text-slate-600">{description}</p>}
      </div>
      {hasActions && <PageActions primaryAction={primaryAction} moreActions={moreActions} />}
    </div>
  );
};

export default PageHeader;
