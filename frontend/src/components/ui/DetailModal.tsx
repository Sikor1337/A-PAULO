import type { ReactNode } from 'react';
import Modal from './Modal';
import RowActionsMenu from './RowActionsMenu';
import type { RowAction } from './RowActionsMenu';

export interface DetailField {
  label: string;
  value: ReactNode;
}

interface DetailModalProps {
  title: string;
  fields: DetailField[];
  onClose: () => void;
  /** Optional colored eyebrow above the title (e.g. "Podopieczny"). */
  tag?: { text: string; className: string };
  /** Tailwind classes for each value (<dd>); defaults to bold gray. */
  valueClassName?: string;
  /** Actions shown in the three-dots menu next to the close button. */
  actions?: RowAction[];
  /** Adds a "Historia" entry to the menu. */
  history?: { path?: string; infoHistoryPath?: string; entityName: string };
}

/** Config-driven read-only details dialog (dl/dt/dd). Replaces the duplicated detail modals. */
const DetailModal = ({
  title,
  fields,
  onClose,
  tag,
  valueClassName = 'text-gray-800 font-bold',
  actions = [],
  history,
}: DetailModalProps) => (
  <Modal onClose={onClose}>
    <div className="mb-6 flex items-start justify-between gap-4">
      <div>
        {tag && <p className={`text-xs font-bold uppercase tracking-wider mb-1 ${tag.className}`}>{tag.text}</p>}
        <h2 className="break-words text-lg font-semibold text-gray-900">{title}</h2>
      </div>
      <div className="flex shrink-0 items-center gap-1">
        <RowActionsMenu actions={actions} history={history} />
        <button onClick={onClose} aria-label="Zamknij" className="text-slate-600 hover:text-slate-900 text-2xl leading-none">
          &times;
        </button>
      </div>
    </div>
    <dl className="space-y-3 text-sm">
      {fields.map(({ label, value }) => (
        <div key={label} className="min-w-0">
          <dt className="text-xs font-bold uppercase text-slate-600">{label}</dt>
          <dd className={`whitespace-pre-wrap [overflow-wrap:anywhere] ${valueClassName}`}>{value || '—'}</dd>
        </div>
      ))}
    </dl>
    <div className="mt-6 flex flex-col-reverse gap-2 border-t pt-6 sm:flex-row sm:justify-end sm:gap-3">
      <button onClick={onClose} className="px-4 py-2 text-slate-600 font-bold">
        Zamknij
      </button>
    </div>
  </Modal>
);

export default DetailModal;
