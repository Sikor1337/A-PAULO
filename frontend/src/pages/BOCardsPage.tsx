import { useCallback, useEffect, useMemo, useState } from 'react';
import PageHeader, { PageActions } from '@/components/layout/PageHeader';
import PageShell from '@/components/layout/PageShell';
import FilterBar from '@/components/ui/FilterBar';
import { useUrlFilters } from '@/hooks/useUrlFilters';
import { useBOCardOverview, useBOCardOverviewActions } from '@/hooks/useAttachments';
import { useGroupList } from '@/hooks/useGroups';
import { useHasPermission } from '@/hooks/usePermissions';
import { useUnsavedChanges } from '@/hooks/useUnsavedChanges';
import { formatDate } from '@/lib/date';
import { parseApiError } from '@/lib/errors';
import RowActionsMenu from '@/components/ui/RowActionsMenu';
import { appDialog } from '@/lib/appDialog';
import { attachmentService } from '@/services/attachmentService';
import type {
  BOCardOverviewAttachment,
  BOCardOverviewFilters,
  BOCardSortKey,
  SortDirection,
} from '@/types';

const PAGE_SIZE_OPTIONS = [10, 25, 50, 100];

const URL_FILTER_DEFAULTS = { group: '' };
const URL_FILTER_OPTIONS = { validate: { group: (value: string) => /^\d+$/.test(value) } } as const;

const SORT_OPTIONS: Array<{
  value: string;
  label: string;
  sortBy: BOCardSortKey;
  sortDirection: SortDirection;
}> = [
  { value: 'created_at-desc', label: 'Najnowsze dodane', sortBy: 'created_at', sortDirection: 'desc' },
  { value: 'created_at-asc', label: 'Najstarsze dodane', sortBy: 'created_at', sortDirection: 'asc' },
  { value: 'period-desc', label: 'Okres: najnowszy', sortBy: 'period', sortDirection: 'desc' },
  { value: 'period-asc', label: 'Okres: najstarszy', sortBy: 'period', sortDirection: 'asc' },
  { value: 'group_name-asc', label: 'Grupa A-Z', sortBy: 'group_name', sortDirection: 'asc' },
  { value: 'beneficiary_name-asc', label: 'Podopieczny A-Z', sortBy: 'beneficiary_name', sortDirection: 'asc' },
  { value: 'volunteer_name-asc', label: 'Wolontariusz A-Z', sortBy: 'volunteer_name', sortDirection: 'asc' },
  { value: 'size_bytes-desc', label: 'Największe pliki', sortBy: 'size_bytes', sortDirection: 'desc' },
];

const formatSize = (sizeBytes: number) => {
  if (sizeBytes < 1024 * 1024) return `${Math.max(1, Math.round(sizeBytes / 1024))} KB`;
  return `${(sizeBytes / (1024 * 1024)).toFixed(1)} MB`;
};

const displayValue = (value?: string | null) => value || '—';

interface CommentEditorProps {
  attachment: BOCardOverviewAttachment;
  disabled: boolean;
  onSave: (attachment: BOCardOverviewAttachment, description: string) => void;
  onDirtyChange: (attachmentId: number, dirty: boolean) => void;
}

const CommentEditor = ({ attachment, disabled, onSave, onDirtyChange }: CommentEditorProps) => {
  const [isEditing, setIsEditing] = useState(false);
  const [value, setValue] = useState(attachment.description);

  const normalizedValue = value.trim();
  const isDirty = isEditing && normalizedValue !== attachment.description;

  useEffect(() => {
    onDirtyChange(attachment.id, isDirty);
    return () => onDirtyChange(attachment.id, false);
  }, [attachment.id, isDirty, onDirtyChange]);

  const cancel = () => {
    setValue(attachment.description);
    setIsEditing(false);
  };

  if (!isEditing) {
    return (
      <div className="flex min-w-[220px] items-start justify-between gap-2">
        <p
          className={`min-w-0 flex-1 whitespace-pre-wrap break-words text-sm leading-snug line-clamp-2 ${
            attachment.description ? 'text-gray-700' : 'text-slate-600'
          }`}
          title={attachment.description || undefined}
        >
          {displayValue(attachment.description)}
        </p>
        <button
          type="button"
          disabled={disabled}
          onClick={() => setIsEditing(true)}
          aria-label={`Edytuj komentarz: ${attachment.display_name}`}
          title="Edytuj komentarz"
          className="flex h-8 w-8 shrink-0 items-center justify-center rounded-md text-slate-500 hover:bg-slate-100 hover:text-indigo-700 focus-visible:text-indigo-700 disabled:opacity-40"
        >
          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
            <path d="M12 20h9" />
            <path d="M16.5 3.5a2.12 2.12 0 0 1 3 3L7 19l-4 1 1-4Z" />
          </svg>
        </button>
      </div>
    );
  }

  return (
    <div className="min-w-[220px] space-y-2">
      <textarea
        autoFocus
        disabled={disabled}
        value={value}
        maxLength={1000}
        onChange={(event) => setValue(event.target.value)}
        onKeyDown={(event) => {
          if (event.key === 'Escape') {
            event.stopPropagation();
            cancel();
          }
        }}
        placeholder="Komentarz"
        aria-label={`Komentarz: ${attachment.display_name}`}
        className="min-h-16 w-full resize-y rounded-lg border border-gray-200 bg-white px-3 py-2 text-sm leading-snug text-gray-700 outline-none focus:border-indigo-500 disabled:bg-gray-100"
      />
      <div className="flex items-center justify-between gap-2">
        <span className="text-xs font-bold text-slate-600">{value.length}/1000</span>
        <div className="flex gap-2">
          <button
            type="button"
            onClick={cancel}
            className="min-h-8 rounded-md px-3 text-xs font-bold text-slate-700 hover:bg-slate-100"
          >
            Anuluj
          </button>
          <button
            type="button"
            disabled={!isDirty || disabled}
            onClick={() => onSave(attachment, normalizedValue)}
            className="min-h-8 rounded-md bg-indigo-600 px-3 text-xs font-bold text-white transition-colors hover:bg-indigo-700 disabled:bg-gray-100 disabled:text-slate-600"
          >
            Zapisz
          </button>
        </div>
      </div>
    </div>
  );
};

const BOCardsPage: React.FC = () => {
  const { hasPermission: canManage } = useHasPermission('CAN_MANAGE_ATTACHMENTS');
  const [searchInput, setSearchInput] = useState('');
  const [search, setSearch] = useState('');
  const [periodFrom, setPeriodFrom] = useState('');
  const [periodTo, setPeriodTo] = useState('');
  const [hasComment, setHasComment] = useState<'' | 'yes' | 'no'>('');
  const [sortValue, setSortValue] = useState(SORT_OPTIONS[0].value);
  const [limit, setLimit] = useState(25);
  const [page, setPage] = useState(1);
  const [dirtyComments, setDirtyComments] = useState<Set<number>>(() => new Set());

  const { values: urlFilters, setValue: setUrlFilter, clear: clearUrlFilters } = useUrlFilters(URL_FILTER_DEFAULTS, URL_FILTER_OPTIONS);
  const groupId: number | '' = urlFilters.group === '' ? '' : Number(urlFilters.group);
  const { data: groups } = useGroupList();
  const selectedSort = SORT_OPTIONS.find((option) => option.value === sortValue) ?? SORT_OPTIONS[0];

  useEffect(() => {
    const timeoutId = window.setTimeout(() => {
      setSearch(searchInput.trim());
      setPage(1);
    }, 350);
    return () => window.clearTimeout(timeoutId);
  }, [searchInput]);

  const filters: BOCardOverviewFilters = useMemo(
    () => ({
      search,
      groupId,
      periodFrom,
      periodTo,
      hasComment,
      sortBy: selectedSort.sortBy,
      sortDirection: selectedSort.sortDirection,
      page,
      limit,
    }),
    [groupId, hasComment, limit, page, periodFrom, periodTo, search, selectedSort.sortBy, selectedSort.sortDirection],
  );

  const { data, error, isError, isFetching, isLoading } = useBOCardOverview(filters);
  const { updateAttachment, deleteAttachment, downloadArchive } = useBOCardOverviewActions(filters);
  useUnsavedChanges(dirtyComments.size > 0 && !updateAttachment.isPending);
  const setCommentDirty = useCallback((attachmentId: number, dirty: boolean) => {
    setDirtyComments((current) => {
      const next = new Set(current);
      if (dirty) next.add(attachmentId);
      else next.delete(attachmentId);
      return next;
    });
  }, []);
  const items = data?.items ?? [];
  const total = data?.total ?? 0;
  const totalPages = Math.max(1, Math.ceil(total / limit));
  const start = total === 0 ? 0 : (page - 1) * limit + 1;
  const end = Math.min(page * limit, total);

  const setFirstPage = () => setPage(1);

  const resetFilters = () => {
    setSearchInput('');
    setSearch('');
    clearUrlFilters();
    setPeriodFrom('');
    setPeriodTo('');
    setHasComment('');
    setSortValue(SORT_OPTIONS[0].value);
    setLimit(25);
    setPage(1);
  };

  const saveComment = (attachment: BOCardOverviewAttachment, description: string) => {
    updateAttachment.mutate({ id: attachment.id, data: { description } });
  };

  const openAttachment = async (attachment: BOCardOverviewAttachment) => {
    try {
      await attachmentService.openContent(attachment);
    } catch {
      appDialog.error('Nie udało się otworzyć pliku.');
    }
  };

  const removeAttachment = async (attachment: BOCardOverviewAttachment) => {
    if (!await appDialog.confirm(`Usunąć plik „${attachment.display_name}”?`, { title: 'Usuwanie pliku', confirmLabel: 'Usuń', tone: 'error' })) return;
    deleteAttachment.mutate(attachment.id, {
      onSuccess: () => {
        if (items.length === 1 && page > 1) setPage((current) => current - 1);
      },
    });
  };

  const actionDisabled = !canManage || updateAttachment.isPending || deleteAttachment.isPending;

  return (
    <PageShell>
      <PageHeader title="Karty BO" />

      <FilterBar
        resultsLabel={isFetching ? 'Odświeżanie...' : undefined}
        actions={
          <PageActions
            primaryAction={{
              label: downloadArchive.isPending ? 'Pobieranie...' : 'Pobierz ZIP',
              onClick: () => downloadArchive.mutate(),
              hidden: total === 0 || downloadArchive.isPending,
            }}
          />
        }
        search={{ value: searchInput, onChange: setSearchInput, placeholder: 'Szukaj pliku, osoby, grupy, komentarza...' }}
        chips={[
          ...(groupId !== ''
            ? [
                {
                  key: 'group',
                  label: `Grupa: ${groups?.find((group) => group.id === groupId)?.name ?? `#${groupId}`}`,
                  onRemove: () => {
                    setUrlFilter('group', '');
                    setFirstPage();
                  },
                },
              ]
            : []),
          ...(hasComment !== ''
            ? [
                {
                  key: 'comment',
                  label: hasComment === 'yes' ? 'Z komentarzem' : 'Bez komentarza',
                  onRemove: () => {
                    setHasComment('');
                    setFirstPage();
                  },
                },
              ]
            : []),
          ...(periodFrom !== ''
            ? [{ key: 'from', label: `Od: ${periodFrom}`, onRemove: () => { setPeriodFrom(''); setFirstPage(); } }]
            : []),
          ...(periodTo !== ''
            ? [{ key: 'to', label: `Do: ${periodTo}`, onRemove: () => { setPeriodTo(''); setFirstPage(); } }]
            : []),
        ]}
        onClearAll={resetFilters}
      >
        <label className="block text-sm font-medium text-slate-700">
          Grupa
          <select
            value={groupId}
            onChange={(event) => {
              setUrlFilter('group', event.target.value);
              setFirstPage();
            }}
            className="h-10 w-full rounded-lg border border-slate-300 bg-white px-3 text-sm"
          >
            <option value="">Wszystkie grupy</option>
            {groups?.map((group) => (
              <option key={group.id} value={group.id}>
                {group.name}
              </option>
            ))}
          </select>
        </label>
        <label className="block text-sm font-medium text-slate-700">
          Okres od
          <input
            type="month"
            value={periodFrom}
            onChange={(event) => {
              setPeriodFrom(event.target.value);
              setFirstPage();
            }}
            className="h-10 w-full rounded-lg border border-slate-300 bg-white px-3 text-sm"
          />
        </label>
        <label className="block text-sm font-medium text-slate-700">
          Okres do
          <input
            type="month"
            value={periodTo}
            onChange={(event) => {
              setPeriodTo(event.target.value);
              setFirstPage();
            }}
            className="h-10 w-full rounded-lg border border-slate-300 bg-white px-3 text-sm"
          />
        </label>
        <label className="block text-sm font-medium text-slate-700">
          Komentarz
          <select
            value={hasComment}
            onChange={(event) => {
              setHasComment(event.target.value as '' | 'yes' | 'no');
              setFirstPage();
            }}
            className="h-10 w-full rounded-lg border border-slate-300 bg-white px-3 text-sm"
          >
            <option value="">Komentarz: wszystkie</option>
            <option value="yes">Z komentarzem</option>
            <option value="no">Bez komentarza</option>
          </select>
        </label>
        <label className="block text-sm font-medium text-slate-700">
          Sortowanie
          <select
            value={sortValue}
            onChange={(event) => {
              setSortValue(event.target.value);
              setFirstPage();
            }}
            className="h-10 w-full rounded-lg border border-slate-300 bg-white px-3 text-sm"
          >
            {SORT_OPTIONS.map((option) => (
              <option key={option.value} value={option.value}>
                {option.label}
              </option>
            ))}
          </select>
        </label>
        <label className="block text-sm font-medium text-slate-700">
          Na stronie
          <select
            value={limit}
            onChange={(event) => {
              setLimit(Number(event.target.value));
              setFirstPage();
            }}
            className="h-10 w-full rounded-lg border border-slate-300 bg-white px-3 text-sm"
          >
            {PAGE_SIZE_OPTIONS.map((option) => (
              <option key={option} value={option}>
                {option}/str.
              </option>
            ))}
          </select>
        </label>
      </FilterBar>

      {isError && (
        <div className="mb-4 rounded-lg border border-rose-100 bg-rose-50 px-4 py-3 text-sm font-semibold text-rose-700">
          {parseApiError(error)}
        </div>
      )}

      <div className="space-y-3 md:hidden">
        {isLoading ? (
          <div className="rounded-lg border border-gray-200 p-8 text-center text-sm font-medium text-slate-600">Ładowanie...</div>
        ) : items.length === 0 ? (
          <div className="rounded-lg border border-gray-200 p-8 text-center text-sm font-medium text-slate-600">Brak kart BO</div>
        ) : (
          items.map((attachment) => (
            <article key={attachment.id} className="rounded-lg border border-gray-200 bg-white p-4 shadow-sm">
              <div className="mb-3 flex items-start justify-between gap-3">
                <div className="min-w-0">
                  <p className="truncate text-sm font-bold text-gray-900">{attachment.display_name}</p>
                  <p className="mt-1 text-xs font-semibold text-slate-600">
                    {displayValue(attachment.period)} · {formatSize(attachment.size_bytes)}
                  </p>
                </div>
                <span className="rounded-md bg-indigo-50 px-2 py-1 text-xs font-bold text-indigo-600">
                  {displayValue(attachment.group_name)}
                </span>
              </div>

              <dl className="grid grid-cols-[100px_1fr] gap-x-3 gap-y-2 text-sm">
                <dt className="text-xs font-bold uppercase text-slate-600">Podopieczny</dt>
                <dd className="min-w-0 font-semibold text-gray-700">{displayValue(attachment.beneficiary_name)}</dd>
                <dt className="text-xs font-bold uppercase text-slate-600">Wolontariusz</dt>
                <dd className="min-w-0 font-semibold text-gray-700">{displayValue(attachment.volunteer_name)}</dd>
                <dt className="text-xs font-bold uppercase text-slate-600">Dodano</dt>
                <dd className="font-semibold text-gray-500">{formatDate(attachment.created_at)}</dd>
              </dl>

              <div className="mt-4">
                <CommentEditor
                  key={`${attachment.id}-${attachment.description}`}
                  attachment={attachment}
                  disabled={actionDisabled}
                  onSave={saveComment}
                  onDirtyChange={setCommentDirty}
                />
              </div>

              <div className="mt-4 flex justify-end border-t border-gray-100 pt-3">
                <RowActionsMenu
                  actions={[
                    { key: 'preview', label: 'Podgląd', onSelect: () => openAttachment(attachment) },
                    { key: 'delete', label: 'Usuń', tone: 'danger', disabled: actionDisabled, onSelect: () => removeAttachment(attachment) },
                  ]}
                />
              </div>
            </article>
          ))
        )}
      </div>

      <div className="hidden overflow-x-auto rounded-xl border border-slate-300 shadow-sm md:block">
        <table className="w-full min-w-[1180px] border-collapse text-left text-sm">
          <thead className="[&_th]:border-b [&_th]:border-slate-300">
            <tr className="border-b border-slate-200 bg-slate-100 text-xs font-semibold uppercase tracking-wide text-slate-700">
              <th className="w-[20%] border-r border-slate-200 px-3 py-2">Karta</th>
              <th className="w-[14%] border-r border-slate-200 px-3 py-2">Grupa</th>
              <th className="w-[17%] border-r border-slate-200 px-3 py-2">Podopieczny</th>
              <th className="w-[17%] border-r border-slate-200 px-3 py-2">Wolontariusz</th>
              <th className="w-[8%] border-r border-slate-200 px-3 py-2">Okres</th>
              <th className="w-[19%] border-r border-slate-200 px-3 py-2">Komentarz</th>
              <th className="w-[8%] px-3 py-2 text-center">Akcje</th>
            </tr>
          </thead>
          <tbody>
            {isLoading ? (
              <tr>
                <td colSpan={7} className="p-10 text-center text-slate-600">Ładowanie...</td>
              </tr>
            ) : items.length === 0 ? (
              <tr>
                <td colSpan={7} className="p-10 text-center text-slate-600">Brak kart BO</td>
              </tr>
            ) : (
              items.map((attachment) => (
                <tr key={attachment.id} className="border-b border-gray-100 align-top last:border-0 hover:bg-amber-50/40">
                  <td className="border-r border-gray-100 px-3 py-2">
                    <p className="font-bold leading-tight text-gray-900">{attachment.display_name}</p>
                    <p className="mt-1 text-xs font-semibold text-slate-600">{attachment.original_filename}</p>
                    <p className="mt-2 text-xs font-semibold text-slate-600">
                      {formatSize(attachment.size_bytes)} · {formatDate(attachment.created_at)}
                    </p>
                  </td>
                  <td className="border-r border-gray-100 px-3 py-2 font-semibold text-gray-700">{displayValue(attachment.group_name)}</td>
                  <td className="border-r border-gray-100 px-3 py-2 font-semibold text-indigo-700">{displayValue(attachment.beneficiary_name)}</td>
                  <td className="border-r border-gray-100 px-3 py-2 font-semibold text-gray-700">{displayValue(attachment.volunteer_name)}</td>
                  <td className="border-r border-gray-100 px-3 py-2 font-bold text-gray-600">{displayValue(attachment.period)}</td>
                  <td className="border-r border-gray-100 px-3 py-2">
                    <CommentEditor
                      key={`${attachment.id}-${attachment.description}`}
                      attachment={attachment}
                      disabled={actionDisabled}
                      onSave={saveComment}
                      onDirtyChange={setCommentDirty}
                    />
                  </td>
                  <td className="px-3 py-2">
                    <div className="flex justify-center">
                      <RowActionsMenu
                        actions={[
                          { key: 'preview', label: 'Podgląd', onSelect: () => openAttachment(attachment) },
                          { key: 'delete', label: 'Usuń', tone: 'danger', disabled: actionDisabled, onSelect: () => removeAttachment(attachment) },
                        ]}
                      />
                    </div>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      <div className="mt-4 flex flex-col gap-3 border-t pt-4 sm:flex-row sm:items-center sm:justify-between">
        <p className="text-sm font-semibold text-slate-600">
          {start}-{end} z {total}
        </p>
        <div className="grid grid-cols-2 gap-2 sm:flex sm:items-center">
          <button
            type="button"
            disabled={page <= 1}
            onClick={() => setPage((current) => Math.max(1, current - 1))}
            className="min-h-10 rounded-lg border border-gray-200 px-4 text-sm font-bold text-gray-600 transition-colors hover:bg-gray-50 disabled:text-slate-600"
          >
            Poprzednia
          </button>
          <span className="flex min-h-10 items-center justify-center rounded-lg bg-gray-50 px-4 text-sm font-bold text-gray-500">
            {page} / {totalPages}
          </span>
          <button
            type="button"
            disabled={page >= totalPages}
            onClick={() => setPage((current) => Math.min(totalPages, current + 1))}
            className="min-h-10 rounded-lg border border-gray-200 px-4 text-sm font-bold text-gray-600 transition-colors hover:bg-gray-50 disabled:text-slate-600"
          >
            Następna
          </button>
        </div>
      </div>
    </PageShell>
  );
};

export default BOCardsPage;
