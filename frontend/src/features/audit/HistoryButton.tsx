import { useMemo, useState } from 'react';
import Modal from '@/components/ui/Modal';
import HistoryFields from '@/features/audit/HistoryFields';
import type { HistoryLayout } from '@/features/audit/HistoryFields';
import { buildHistoryFields } from '@/features/audit/historyModel';
import type { CurrentValues } from '@/features/audit/historyModel';
import { useAuditHistory } from '@/hooks/useAudit';
import { useInfoHistory } from '@/hooks/useInfoHistory';

interface HistoryButtonProps {
  /** Audit log endpoint (omit for views that only show information history). */
  path?: string;
  /** Information history endpoint (previous values of free-text fields). */
  infoHistoryPath?: string;
  entityName: string;
  className?: string;
  /** Live values of info-history fields, shown as the current version. */
  currentValues?: CurrentValues;
}

interface HistoryPanelProps {
  path?: string;
  infoHistoryPath?: string;
  currentValues?: CurrentValues;
  isOpen: boolean;
  /** "split": field list beside the versions (dialog). "stacked": field chips above (narrow drawer). */
  layout?: HistoryLayout;
}

/** History grouped by field (audit merged with information history); fetches data only while open. */
export const HistoryPanel = ({ path, infoHistoryPath, currentValues, isOpen, layout = 'split' }: HistoryPanelProps) => {
  const audit = useAuditHistory(path ?? '', isOpen && Boolean(path));
  const info = useInfoHistory(infoHistoryPath, isOpen);

  const isLoading = (Boolean(path) && audit.isLoading) || (Boolean(infoHistoryPath) && info.isLoading);
  const hasUnavailableSource = (Boolean(path) && audit.isError) || (Boolean(infoHistoryPath) && info.isError);

  const fields = useMemo(
    () => buildHistoryFields(path ? (audit.data ?? []) : [], infoHistoryPath ? (info.data ?? []) : [], currentValues),
    [path, infoHistoryPath, audit.data, info.data, currentValues],
  );

  return (
    <>
      {hasUnavailableSource && (
        <div role="alert" className="mb-4 rounded bg-red-50 p-2 text-sm text-red-700">
          Część historii jest niedostępna.
        </div>
      )}

      {isLoading ? (
        <div className="text-center text-slate-600">Ładowanie...</div>
      ) : fields.length === 0 ? (
        <div className="text-center text-slate-600">Brak wpisów historii</div>
      ) : (
        <HistoryFields fields={fields} layout={layout} />
      )}
    </>
  );
};

interface HistoryDialogProps {
  path?: string;
  infoHistoryPath?: string;
  currentValues?: CurrentValues;
  entityName: string;
  isOpen: boolean;
  onClose: () => void;
}

/** Controlled history modal; fetches data only while open. */
export const HistoryDialog = ({ path, infoHistoryPath, currentValues, entityName, isOpen, onClose }: HistoryDialogProps) => {
  if (!isOpen) return null;

  return (
    <Modal onClose={onClose} maxWidth="max-w-4xl">
      <div className="mb-4 flex items-center justify-between">
        <h2 className="text-lg font-semibold">Historia: {entityName}</h2>
        <button
          type="button"
          onClick={onClose}
          aria-label="Zamknij historię"
          className="text-2xl font-bold text-slate-600 hover:text-slate-900"
        >
          ×
        </button>
      </div>
      <HistoryPanel path={path} infoHistoryPath={infoHistoryPath} currentValues={currentValues} isOpen={isOpen} />
    </Modal>
  );
};

const HistoryButton = ({ path, infoHistoryPath, currentValues, entityName, className = '' }: HistoryButtonProps) => {
  const [isOpen, setIsOpen] = useState(false);

  return (
    <>
      <button
        type="button"
        onClick={() => setIsOpen(true)}
        className={className || 'inline-flex h-6 w-6 shrink-0 items-center justify-center rounded text-slate-600 hover:bg-gray-100 hover:text-slate-900'}
        title={`Historia ${entityName}`}
        aria-label="Historia"
      >
        <svg viewBox="0 0 24 24" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <circle cx="12" cy="12" r="9" />
          <path d="M12 7v5l3 2" />
        </svg>
      </button>
      <HistoryDialog
        path={path}
        infoHistoryPath={infoHistoryPath}
        currentValues={currentValues}
        entityName={entityName}
        isOpen={isOpen}
        onClose={() => setIsOpen(false)}
      />
    </>
  );
};

export default HistoryButton;
