import { useState } from 'react';
import MockIcon from './MockIcon';
import { Button, Chip, MoreMenu, Note, PageHeader, Segmented } from './MockPieces';
import { useMock } from './mockContext';
import { mockCalendarStart, mockEvents } from './mockData';

type CalendarView = 'month' | 'list' | 'google';

const TONE = {
  indigo: 'bg-indigo-50 text-indigo-800 border-indigo-400',
  amber: 'bg-amber-50 text-amber-900 border-amber-400',
  emerald: 'bg-emerald-50 text-emerald-800 border-emerald-400',
} as const;

const BAR = { indigo: 'bg-indigo-400', amber: 'bg-amber-400', emerald: 'bg-emerald-400' } as const;

const dayDate = (offset: number) => {
  const date = new Date(mockCalendarStart);
  date.setDate(date.getDate() + offset);
  return date;
};

const MockCalendar = () => {
  const { device } = useMock();
  const [view, setView] = useState<CalendarView>(device === 'phone' ? 'list' : 'month');
  const [filters, setFilters] = useState(['Opublikowane']);

  const fmt = (date: Date, options: Intl.DateTimeFormatOptions) => new Intl.DateTimeFormat('pl-PL', options).format(date);

  return (
    <div className="space-y-4">
      <PageHeader
        title="Kalendarz"
        description="Wydarzenia całej organizacji."
        actions={
          <>
            <MoreMenu items={[{ label: 'Subskrybuj kalendarz (.ics)', icon: 'calendar' }, { label: 'Otwórz w Google', icon: 'externalLink' }]} />
            <Button variant="primary" icon="plus">Nowe wydarzenie</Button>
          </>
        }
      />

      <div className="relative flex flex-wrap items-center justify-between gap-3">
        <Note n={10} className="-left-3 -top-3" />
        <Segmented<CalendarView>
          label="Widok kalendarza"
          value={view}
          onChange={setView}
          options={[
            { value: 'month', label: 'Miesiąc' },
            { value: 'list', label: 'Lista' },
            { value: 'google', label: 'Kalendarz Google' },
          ]}
        />
        {view !== 'google' && (
          <div className="flex flex-wrap items-center gap-2">
            {filters.map((filter) => <Chip key={filter} onRemove={() => setFilters(filters.filter((item) => item !== filter))}>{filter}</Chip>)}
            <MoreMenu label="Filtry" items={[{ label: 'Status: szkice', icon: 'filter', onSelect: () => setFilters(['Szkice']) }, { label: 'Status: opublikowane', icon: 'filter', onSelect: () => setFilters(['Opublikowane']) }, { label: 'Widoczność: zarządzający', icon: 'filter', onSelect: () => setFilters(['Zarządzający']) }]} />
          </div>
        )}
      </div>

      {view === 'month' && (
        <div className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm">
          <div className="flex items-center gap-2 border-b border-slate-200 px-3 py-2">
            <button type="button" className="flex size-10 items-center justify-center rounded-lg text-slate-600 hover:bg-slate-100" aria-label="Poprzedni miesiąc"><MockIcon name="chevronLeft" /></button>
            <button type="button" className="flex size-10 items-center justify-center rounded-lg text-slate-600 hover:bg-slate-100" aria-label="Następny miesiąc"><MockIcon name="chevronRight" /></button>
            <h2 className="text-base font-semibold text-slate-900">Grudzień 2026</h2>
            <Button variant="ghost" className="ml-auto">Dzisiaj</Button>
          </div>
          <div className="grid grid-cols-7 border-b border-slate-200 bg-slate-50 text-center text-xs font-semibold text-slate-600">
            {['Pon', 'Wt', 'Śr', 'Czw', 'Pt', 'Sob', 'Nie'].map((day) => <div key={day} className="py-2">{day}</div>)}
          </div>
          <div className="grid grid-cols-7">
            {Array.from({ length: 35 }, (_, index) => {
              const date = dayDate(index);
              const outside = date.getMonth() !== 11;
              const events = mockEvents.filter((event) => event.day === index);
              return (
                <div key={index} className={`min-h-20 border-b border-r border-slate-100 p-1.5 ${outside ? 'bg-slate-50/70' : ''}`}>
                  <span className={`text-xs font-medium ${outside ? 'text-slate-400' : 'text-slate-700'} ${index === 0 ? 'rounded-full bg-indigo-600 px-1.5 py-0.5 text-white' : ''}`}>{date.getDate()}</span>
                  {events.map((event) => (
                    <p key={event.title} className={`mt-1 truncate rounded border-l-2 px-1.5 py-0.5 text-[11px] font-medium ${TONE[event.tone]}`}>{event.title}</p>
                  ))}
                </div>
              );
            })}
          </div>
        </div>
      )}

      {view === 'list' && (
        <ul className="divide-y divide-slate-100 overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm">
          {mockEvents.map((event) => {
            const date = dayDate(event.day);
            return (
              <li key={event.title} className="flex items-center gap-4 px-4 py-3">
                <div className="w-12 shrink-0 text-center">
                  <p className="text-lg font-semibold leading-none text-slate-900">{date.getDate()}</p>
                  <p className="text-xs uppercase text-slate-600">{fmt(date, { month: 'short' })}</p>
                </div>
                <span className={`h-9 w-1 shrink-0 rounded-full ${BAR[event.tone]}`} aria-hidden="true" />
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-medium text-slate-900">{event.title}</p>
                  <p className="text-xs capitalize text-slate-600">{fmt(date, { weekday: 'long' })} · cała organizacja</p>
                </div>
                <MockIcon name="chevronRight" size={16} className="text-slate-400" />
              </li>
            );
          })}
        </ul>
      )}

      {view === 'google' && (
        <div className="flex h-72 flex-col items-center justify-center gap-2 rounded-xl border border-dashed border-slate-300 bg-white text-center">
          <MockIcon name="calendar" size={28} className="text-slate-400" />
          <p className="text-sm font-medium text-slate-900">Tu wyświetla się osadzony kalendarz Google organizacji</p>
          <p className="text-xs text-slate-600">Obecny iframe z „Kalendarza PAP” — jako jeden z widoków, a nie osobna pozycja menu.</p>
        </div>
      )}
    </div>
  );
};

export default MockCalendar;
