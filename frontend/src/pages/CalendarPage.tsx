import { useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import PageHeader, { PageActions } from '@/components/layout/PageHeader';
import PageShell from '@/components/layout/PageShell';
import FilterBar from '@/components/ui/FilterBar';
import CalendarSubscriptionModal from '@/features/calendar/CalendarSubscriptionModal';
import EventDetailModal from '@/features/calendar/EventDetailModal';
import { PAP_GOOGLE_CALENDAR_URL } from '@/features/calendar/googleCalendarUrl';
import { expandOccurrences, occurrenceDays } from '@/features/calendar/recurrence';
import { useCalendarEvents } from '@/hooks/useCalendar';
import { useHasPermission } from '@/hooks/usePermissions';
import { useUrlFilters } from '@/hooks/useUrlFilters';
import { appDialog } from '@/lib/appDialog';
import type { CalendarEvent, CalendarEventStatus, CalendarEventVisibility } from '@/types';

const weekdays = ['Pon', 'Wt', 'Śr', 'Czw', 'Pt', 'Sob', 'Nie'];

const VIEW_OPTIONS = [
  { value: 'month', label: 'Miesiąc' },
  { value: 'list', label: 'Lista' },
  { value: 'google', label: 'Kalendarz Google' },
];

const FILTER_DEFAULTS = { view: 'month', status: '', visibility: '', sort: 'asc' };
const FILTER_DEFAULTS_MOBILE = { ...FILTER_DEFAULTS, view: 'list' };
const FILTER_OPTIONS = {
  allowed: {
    view: ['month', 'list', 'google'],
    status: ['published', 'draft', 'cancelled'],
    visibility: ['organization', 'admins'],
    sort: ['asc', 'desc'],
  },
} as const;

const STATUS_LABELS: Record<CalendarEventStatus, string> = {
  published: 'Opublikowane',
  draft: 'Szkice',
  cancelled: 'Anulowane',
};

const dateKey = (date: Date) => {
  const local = new Date(date.getTime() - date.getTimezoneOffset() * 60_000);
  return local.toISOString().slice(0, 10);
};

const calendarDays = (month: Date) => {
  const first = new Date(month.getFullYear(), month.getMonth(), 1);
  const mondayOffset = (first.getDay() + 6) % 7;
  const start = new Date(first);
  start.setDate(first.getDate() - mondayOffset);
  return Array.from({ length: 42 }, (_, index) => {
    const day = new Date(start);
    day.setDate(start.getDate() + index);
    return day;
  });
};

const statusClass: Record<CalendarEventStatus, string> = {
  published: 'border-indigo-500 bg-indigo-50 text-indigo-800',
  draft: 'border-amber-500 bg-amber-50 text-amber-800',
  cancelled: 'border-gray-400 bg-gray-100 text-slate-600 line-through',
};

const eventRangeLabel = (event: CalendarEvent) => {
  const options: Intl.DateTimeFormatOptions = event.is_all_day
    ? { dateStyle: 'medium' }
    : { dateStyle: 'medium', timeStyle: 'short' };
  const formatter = new Intl.DateTimeFormat('pl-PL', options);
  return `${formatter.format(new Date(event.starts_at))} – ${formatter.format(new Date(event.ends_at))}`;
};

const isPhone = () => typeof window.matchMedia === 'function' && window.matchMedia('(max-width: 767px)').matches;

const CalendarPage = () => {
  const navigate = useNavigate();
  const [defaults] = useState(() => (isPhone() ? FILTER_DEFAULTS_MOBILE : FILTER_DEFAULTS));
  const { values: filters, setValue, setValues } = useUrlFilters(defaults, FILTER_OPTIONS);
  const view = filters.view;
  const status = filters.status as CalendarEventStatus | '';
  const visibility = filters.visibility as CalendarEventVisibility | '';
  const sort = filters.sort as 'asc' | 'desc';

  const [month, setMonth] = useState(() => new Date(new Date().getFullYear(), new Date().getMonth(), 1));
  const [listFrom, setListFrom] = useState(() => {
    const now = new Date();
    return dateKey(new Date(now.getFullYear(), now.getMonth(), 1));
  });
  const [listTo, setListTo] = useState(() => {
    const now = new Date();
    return dateKey(new Date(now.getFullYear(), now.getMonth() + 3, 0));
  });
  const [selected, setSelected] = useState<CalendarEvent | null>(null);
  const [subscriptionOpen, setSubscriptionOpen] = useState(false);
  const { hasPermission: canManage } = useHasPermission('CAN_MANAGE_EVENTS');

  const days = useMemo(() => calendarDays(month), [month]);
  const [rangeStart, rangeEnd] = useMemo(() => {
    if (view === 'list') {
      const start = new Date(`${listFrom}T00:00:00`);
      const end = new Date(`${listTo}T23:59:59`);
      // Guard an inverted range so the query stays well-formed.
      return end < start ? [start, new Date(`${listFrom}T23:59:59`)] : [start, end];
    }
    const start = days[0];
    const end = new Date(days[days.length - 1]);
    end.setHours(23, 59, 59, 999);
    return [start, end];
  }, [days, view, listFrom, listTo]);

  const eventsQuery = useCalendarEvents({
    startsFrom: rangeStart.toISOString(),
    startsTo: rangeEnd.toISOString(),
    status,
    visibility,
    sort,
  });
  const events = useMemo(() => eventsQuery.data ?? [], [eventsQuery.data]);
  const occurrences = useMemo(() => expandOccurrences(events, rangeStart, rangeEnd), [events, rangeEnd, rangeStart]);
  const eventsByDay = useMemo(() => {
    const result = new Map<string, typeof occurrences>();
    occurrences.forEach((event) => {
      occurrenceDays(event).forEach((key) => {
        result.set(key, [...(result.get(key) ?? []), event]);
      });
    });
    return result;
  }, [occurrences]);

  const openNew = (date?: Date) =>
    navigate(date ? `/calendar/events/new?date=${dateKey(date)}` : '/calendar/events/new');
  const moveMonth = (difference: number) =>
    setMonth((current) => new Date(current.getFullYear(), current.getMonth() + difference, 1));
  const monthLabel = new Intl.DateTimeFormat('pl-PL', { month: 'long', year: 'numeric' }).format(month);

  const chips = [
    status !== '' && { key: 'status', label: `Status: ${STATUS_LABELS[status]}`, onRemove: () => setValue('status', '') },
    visibility !== '' && {
      key: 'visibility',
      label: `Widoczność: ${visibility === 'organization' ? 'Organizacja' : 'Zarządzający'}`,
      onRemove: () => setValue('visibility', ''),
    },
  ].filter((chip): chip is { key: string; label: string; onRemove: () => void } => chip !== false);

  const selectClass = 'h-10 w-full rounded-lg border border-slate-300 bg-white px-3 text-sm';

  return (
    <PageShell>
      <PageHeader title="Kalendarz" />

      <FilterBar
        actions={
          <PageActions
            primaryAction={{ label: '+ Nowe wydarzenie', onClick: () => openNew(), hidden: !canManage }}
            moreActions={[{ key: 'subscribe', label: 'Subskrybuj kalendarz', onSelect: () => setSubscriptionOpen(true) }]}
          />
        }
        segmented={{ label: 'Widok', value: view, options: VIEW_OPTIONS, onChange: (value) => setValue('view', value) }}
        chips={view === 'google' ? [] : chips}
        onClearAll={() => setValues({ status: '', visibility: '' })}
      >
        {view !== 'google' && (
          <>
            <label className="block text-sm font-medium text-slate-700">
              Status
              <select value={status} onChange={(event) => setValue('status', event.target.value)} className={selectClass}>
                <option value="">Wszystkie statusy</option>
                <option value="published">Opublikowane</option>
                <option value="draft">Szkice</option>
                <option value="cancelled">Anulowane</option>
              </select>
            </label>
            <label className="block text-sm font-medium text-slate-700">
              Widoczność
              <select value={visibility} onChange={(event) => setValue('visibility', event.target.value)} className={selectClass}>
                <option value="">Każda widoczność</option>
                <option value="organization">Organizacja</option>
                {canManage && <option value="admins">Zarządzający</option>}
              </select>
            </label>
            <label className="block text-sm font-medium text-slate-700">
              Sortowanie wydarzeń
              <select value={sort} onChange={(event) => setValue('sort', event.target.value)} className={selectClass}>
                <option value="asc">Najpierw najwcześniejsze</option>
                <option value="desc">Najpierw najpóźniejsze</option>
              </select>
            </label>
          </>
        )}
      </FilterBar>

      {view === 'google' ? (
        <div className="relative overflow-hidden rounded-xl border border-slate-200 bg-[#f0f4f9]">
          <div
            data-testid="google-feedback-cover"
            aria-hidden="true"
            className="absolute right-[134px] top-[2px] z-10 hidden size-[52px] bg-[#f0f4f9] md:block"
          />
          <iframe
            title="Kalendarz PAP"
            src={PAP_GOOGLE_CALENDAR_URL}
            className="h-[calc(100dvh-10rem)] min-h-[420px] w-full"
            style={{ border: 0 }}
            frameBorder="0"
            loading="lazy"
            referrerPolicy="no-referrer"
          />
        </div>
      ) : (
        <div className="overflow-hidden rounded-xl border border-slate-200 bg-white">
          <div className="border-b px-4 py-3">
            {view === 'month' ? (
              <div className="flex items-center gap-2">
                <button type="button" onClick={() => moveMonth(-1)} className="size-10 rounded-lg border text-lg text-slate-700" aria-label="Poprzedni miesiąc">‹</button>
                <button type="button" onClick={() => setMonth(new Date(new Date().getFullYear(), new Date().getMonth(), 1))} className="min-h-10 rounded-lg border px-3 text-sm font-semibold text-slate-700">Dzisiaj</button>
                <button type="button" onClick={() => moveMonth(1)} className="size-10 rounded-lg border text-lg text-slate-700" aria-label="Następny miesiąc">›</button>
                <h2 className="ml-2 min-w-48 text-base font-semibold capitalize text-slate-900">{monthLabel}</h2>
              </div>
            ) : (
              <div className="flex flex-wrap items-center gap-2">
                <label className="flex items-center gap-1 text-xs font-semibold text-slate-600">
                  Od
                  <input type="date" value={listFrom} max={listTo} onChange={(event) => setListFrom(event.target.value)} className="h-10 rounded-lg border bg-white px-2 text-sm text-slate-700" />
                </label>
                <label className="flex items-center gap-1 text-xs font-semibold text-slate-600">
                  Do
                  <input type="date" value={listTo} min={listFrom} onChange={(event) => setListTo(event.target.value)} className="h-10 rounded-lg border bg-white px-2 text-sm text-slate-700" />
                </label>
              </div>
            )}
          </div>

          {eventsQuery.isError ? (
            <div className="p-12 text-center text-rose-700">Nie udało się pobrać wydarzeń. Spróbuj ponownie.</div>
          ) : eventsQuery.isLoading ? (
            <div className="p-16 text-center text-slate-600">Ładowanie kalendarza…</div>
          ) : view === 'month' ? (
            <div className="overflow-x-auto">
              <div className="min-w-[760px]">
                <div className="grid grid-cols-7 border-b bg-gray-50">
                  {weekdays.map((day) => <div key={day} className="px-2 py-2 text-center text-xs font-semibold uppercase text-slate-600">{day}</div>)}
                </div>
                <div className="grid auto-rows-[minmax(max(3rem,calc((100dvh-17.5rem)/6)),auto)] grid-cols-7">
                  {days.map((day) => {
                    const key = dateKey(day);
                    const isCurrentMonth = day.getMonth() === month.getMonth();
                    const isToday = key === dateKey(new Date());
                    return (
                      <div key={key} onDoubleClick={() => canManage && openNew(day)} className={`border-b border-r p-1.5 ${isCurrentMonth ? 'bg-white' : 'bg-gray-50'}`}>
                        <div className={`mb-1 flex size-7 items-center justify-center rounded-full text-xs font-bold ${isToday ? 'bg-indigo-600 text-white' : isCurrentMonth ? 'text-slate-700' : 'text-slate-500'}`}>{day.getDate()}</div>
                        <div className="space-y-1">
                          {(eventsByDay.get(key) ?? []).slice(0, 3).map((event) => (
                            <button key={`${event.occurrence_key}-${key}`} type="button" onClick={() => setSelected(event)} className={`block w-full truncate rounded border-l-4 px-2 py-1 text-left text-xs font-bold ${statusClass[event.status]}`} title={event.title}>
                              {!event.is_all_day && <span className="mr-1 font-normal">{new Intl.DateTimeFormat('pl-PL', { hour: '2-digit', minute: '2-digit' }).format(new Date(event.starts_at))}</span>}{event.title}
                            </button>
                          ))}
                          {(eventsByDay.get(key)?.length ?? 0) > 3 && <p className="px-2 text-xs font-bold text-slate-600">+ {(eventsByDay.get(key)?.length ?? 0) - 3} więcej</p>}
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>
          ) : (
            <div className="divide-y">
              {occurrences.length ? occurrences.map((event) => (
                <button key={event.occurrence_key} type="button" onClick={() => setSelected(event)} className="grid w-full gap-2 px-5 py-4 text-left hover:bg-indigo-50 sm:grid-cols-[180px_1fr_180px] sm:items-center">
                  <span className="text-sm font-bold text-indigo-700">{eventRangeLabel(event)}</span>
                  <span><span className={`block font-bold ${event.status === 'cancelled' ? 'text-slate-600 line-through' : 'text-slate-900'}`}>{event.title}</span><span className="text-xs text-slate-600">{event.location || 'Bez lokalizacji'}</span></span>
                  <span className="text-xs font-semibold text-slate-600">{event.visibility === 'organization' ? 'Organizacja' : 'Zarządzający'} · {event.status}</span>
                </button>
              )) : <p className="p-12 text-center text-slate-600">Brak wydarzeń w wybranym okresie.</p>}
            </div>
          )}
        </div>
      )}

      {selected && (
        <EventDetailModal
          event={selected}
          canManage={canManage}
          onClose={() => setSelected(null)}
          onEdit={() => navigate(`/calendar/events/${selected.id}/edit`)}
          onCancel={async () => {
            if (await appDialog.confirm('Anulować wydarzenie?', { title: 'Anulowanie wydarzenia', confirmLabel: 'Anuluj wydarzenie', tone: 'warning' })) eventsQuery.cancel.mutate(selected.id, { onSuccess: () => setSelected(null) });
          }}
          onDelete={async () => {
            if (await appDialog.confirm('Trwale usunąć wydarzenie?', { title: 'Usuwanie wydarzenia', confirmLabel: 'Usuń', tone: 'error' })) eventsQuery.remove.mutate(selected.id, { onSuccess: () => setSelected(null) });
          }}
        />
      )}
      {subscriptionOpen && <CalendarSubscriptionModal onClose={() => setSubscriptionOpen(false)} />}
    </PageShell>
  );
};

export default CalendarPage;
