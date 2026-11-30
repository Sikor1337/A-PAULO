import { useState } from 'react';
import { useAuditHistory } from '@/hooks/useAudit';
import { useInfoHistory } from '@/hooks/useInfoHistory';
import type { AuditEvent, InfoHistoryEntry } from '@/types';

interface HistoryButtonProps {
  /** Audit log endpoint (omit for views that only show information history). */
  path?: string;
  /** Information history endpoint (previous values of free-text fields). */
  infoHistoryPath?: string;
  entityName: string;
  className?: string;
}

type HistoryItem =
  | { kind: 'audit'; id: number; created_at: string; event: AuditEvent }
  | { kind: 'info'; id: number; created_at: string; entry: InfoHistoryEntry };

const newestFirst = (a: HistoryItem, b: HistoryItem) => {
  const byDate = new Date(b.created_at).getTime() - new Date(a.created_at).getTime();
  return byDate !== 0 ? byDate : b.id - a.id;
};

interface HistoryDialogProps {
  path?: string;
  infoHistoryPath?: string;
  entityName: string;
  isOpen: boolean;
  onClose: () => void;
}

/** Controlled history modal; fetches data only while open. */
export const HistoryDialog = ({ path, infoHistoryPath, entityName, isOpen, onClose }: HistoryDialogProps) => {
  const audit = useAuditHistory(path ?? '', isOpen && Boolean(path));
  const info = useInfoHistory(infoHistoryPath, isOpen);

  const isLoading = (Boolean(path) && audit.isLoading) || (Boolean(infoHistoryPath) && info.isLoading);
  const hasUnavailableSource = (Boolean(path) && audit.isError) || (Boolean(infoHistoryPath) && info.isError);

  const items: HistoryItem[] = [
    ...(path && audit.data
      ? audit.data.map((event): HistoryItem => ({ kind: 'audit', id: event.id, created_at: event.created_at, event }))
      : []),
    ...(infoHistoryPath && info.data
      ? info.data.map((entry): HistoryItem => ({ kind: 'info', id: entry.id, created_at: entry.created_at, entry }))
      : []),
  ].sort(newestFirst);

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleString('pl-PL');
  };

  const formatAction = (action: string) => {
    const map: Record<string, string> = {
      CREATE: 'Utworzono',
      UPDATE: 'Zaktualizowano',
      DELETE: 'Usunięto',
    };
    return map[action] || action;
  };

  const formatValue = (value: unknown): string => {
    if (value === null || value === undefined || value === '') return '—';
    if (typeof value === 'boolean') return value ? 'tak' : 'nie';
    if (Array.isArray(value)) return value.length ? value.map(formatValue).join(', ') : '—';
    if (typeof value === 'object') return JSON.stringify(value);
    return String(value);
  };

  const renderAuditEvent = (event: AuditEvent) => (
    <div className="border-l-4 border-blue-500 bg-gray-50 p-4 dark:bg-slate-700">
      <div className="mb-2 flex items-center justify-between">
        <span className="font-semibold text-blue-700 dark:text-blue-400">{formatAction(event.action)}</span>
        <span className="text-sm text-gray-600 dark:text-gray-400">{formatDate(event.created_at)}</span>
      </div>
      <div className="mb-2 text-sm text-gray-700 dark:text-gray-300">
        Wykonane przez: <span className="font-medium">{event.actor_display_name || event.actor_id}</span>
      </div>
      {Object.keys(event.changes).length > 0 && (
        <div className="mt-2 space-y-1 rounded bg-gray-100 p-2 text-sm dark:bg-slate-600">
          {Object.entries(event.changes)
            .filter(([, change]) => {
              if (typeof change === 'object' && change !== null && 'old' in change && 'new' in change) {
                return formatValue(change.old) !== formatValue(change.new);
              }
              return true;
            })
            .map(([field, change]) => (
              <div key={field} className="text-gray-700 dark:text-gray-300">
                <span className="font-medium">{field}:</span>
                {typeof change === 'object' && change !== null && 'old' in change && 'new' in change ? (
                  <span>
                    {' '}
                    <span className="text-red-600 dark:text-red-400">{formatValue(change.old)}</span> →{' '}
                    <span className="text-green-600 dark:text-green-400">{formatValue(change.new)}</span>
                  </span>
                ) : (
                  <span className="text-gray-600 dark:text-gray-400"> {formatValue(change)}</span>
                )}
              </div>
            ))}
        </div>
      )}
    </div>
  );

  const renderInfoEntry = (entry: InfoHistoryEntry) => (
    <div className="border-l-4 border-amber-500 bg-amber-50 p-4 dark:bg-slate-700">
      <div className="mb-2 flex items-center justify-between">
        <span className="font-semibold text-amber-700 dark:text-amber-400">Poprzednia wartość</span>
        <span className="text-sm text-gray-600 dark:text-gray-400">{formatDate(entry.created_at)}</span>
      </div>
      <div className="mb-2 whitespace-pre-wrap text-sm text-gray-800 dark:text-gray-200">
        Poprzednia wartość: {formatValue(entry.previous_value)}
      </div>
      <div className="text-sm text-gray-700 dark:text-gray-300">
        Zmienione przez: <span className="font-medium">{entry.author_display_name || '—'}</span>
      </div>
    </div>
  );

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black bg-opacity-50 p-4">
      <div className="max-h-[90vh] w-full max-w-3xl overflow-auto rounded-lg bg-white p-6 dark:bg-slate-800">
        <div className="mb-4 flex items-center justify-between">
          <h2 className="text-xl font-bold">Historia: {entityName}</h2>
          <button
            type="button"
            onClick={onClose}
            className="text-2xl font-bold text-gray-500 hover:text-gray-700 dark:text-gray-400 dark:hover:text-gray-300"
          >
            ×
          </button>
        </div>

        {hasUnavailableSource && (
          <div role="alert" className="mb-4 rounded bg-red-50 p-2 text-sm text-red-700">
            Część historii jest niedostępna.
          </div>
        )}

        {isLoading ? (
          <div className="text-center text-gray-600 dark:text-gray-400">Ładowanie...</div>
        ) : items.length === 0 ? (
          <div className="text-center text-gray-600 dark:text-gray-400">Brak wpisów historii</div>
        ) : (
          <div className="space-y-4">
            {items.map((item) => (
              <div key={`${item.kind}-${item.id}`} data-testid="history-item">
                {item.kind === 'audit' ? renderAuditEvent(item.event) : renderInfoEntry(item.entry)}
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};

const HistoryButton = ({ path, infoHistoryPath, entityName, className = '' }: HistoryButtonProps) => {
  const [isOpen, setIsOpen] = useState(false);

  return (
    <>
      <button
        type="button"
        onClick={() => setIsOpen(true)}
        className={className || 'inline-flex h-6 w-6 shrink-0 items-center justify-center rounded text-gray-400 hover:bg-gray-100 hover:text-gray-600'}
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
        entityName={entityName}
        isOpen={isOpen}
        onClose={() => setIsOpen(false)}
      />
    </>
  );
};

export default HistoryButton;
