import MockIcon from './MockIcon';
import { Button, Note, PageHeader } from './MockPieces';
import { useMock } from './mockContext';
import { mockAttention, mockCalendarStart, mockEvents, mockTasks } from './mockData';

const TONE = {
  indigo: 'bg-indigo-50 text-indigo-600',
  amber: 'bg-amber-50 text-amber-600',
  rose: 'bg-rose-50 text-rose-600',
} as const;

const Kpi = ({ label, value, hint, to, progress }: { label: string; value: string; hint: string; to: string; progress?: number }) => {
  const { go } = useMock();
  return (
    <button
      type="button"
      onClick={() => go(to)}
      className="rounded-xl border border-slate-200 bg-white p-4 text-left shadow-sm transition-colors hover:border-indigo-300 focus-visible:outline-2 focus-visible:outline-indigo-600"
    >
      <p className="text-sm text-slate-600">{label}</p>
      <p className="mt-1 text-3xl font-semibold tracking-tight text-slate-900">{value}</p>
      {progress !== undefined && (
        <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-slate-100" role="img" aria-label={`Postęp ${progress}%`}>
          <div className="h-full rounded-full bg-indigo-500" style={{ width: `${progress}%` }} />
        </div>
      )}
      <p className="mt-2 text-xs text-slate-600">{hint}</p>
    </button>
  );
};

const MockDashboard = () => {
  const { go, device } = useMock();
  const upcoming = mockEvents.slice(0, 3).map((event) => {
    const date = new Date(mockCalendarStart);
    date.setDate(date.getDate() + event.day);
    return { ...event, label: new Intl.DateTimeFormat('pl-PL', { weekday: 'short', day: 'numeric', month: 'short' }).format(date) };
  });

  return (
    <div className="space-y-6">
      <PageHeader title="Dzień dobry, Anna" description="Poniedziałek, 30 listopada — oto, co wymaga dziś Twojej uwagi." />

      <section aria-labelledby="attention" className="relative rounded-xl border border-slate-200 bg-white shadow-sm">
        <Note n={7} className="-right-2 -top-2" />
        <h2 id="attention" className="border-b border-slate-100 px-4 py-3 text-sm font-semibold text-slate-900">
          Wymaga uwagi <span className="ml-1 rounded-full bg-rose-100 px-2 py-0.5 text-xs font-medium text-rose-700">{mockAttention.length}</span>
        </h2>
        <ul className="divide-y divide-slate-100">
          {mockAttention.map((item) => (
            <li key={item.id} className="flex items-center gap-3 px-4 py-3">
              <span className={`flex size-9 shrink-0 items-center justify-center rounded-lg ${TONE[item.tone]}`}>
                <MockIcon name="alert" size={18} />
              </span>
              <div className="min-w-0 flex-1">
                <p className="text-sm font-medium text-slate-900">{item.title}</p>
                <p className="truncate text-xs text-slate-600">{item.hint}</p>
              </div>
              {device === 'desktop' && (
                <Button variant="secondary" onClick={() => go(item.to)}>
                  {item.cta}
                </Button>
              )}
              {device === 'phone' && <MockIcon name="chevronRight" size={18} className="text-slate-400" />}
            </li>
          ))}
        </ul>
      </section>

      <div className="grid grid-cols-2 gap-3 xl:grid-cols-4">
        <Kpi label="Obecni podopieczni" value="112" hint="+2 w tym miesiącu" to="beneficiaries" />
        <Kpi label="Aktywni wolontariusze" value="74" hint="6 czeka na grupę" to="volunteers" />
        <Kpi label="Grupy" value="9" hint="1 bez przewodnika" to="groups" />
        <Kpi label="Karty BO za listopad" value="83 / 128" hint="Termin: 17 grudnia" to="bo" progress={65} />
      </div>

      <div className="grid gap-4 lg:grid-cols-2">
        <section className="rounded-xl border border-slate-200 bg-white shadow-sm" aria-labelledby="events">
          <div className="flex items-center justify-between border-b border-slate-100 px-4 py-3">
            <h2 id="events" className="text-sm font-semibold text-slate-900">Najbliższe wydarzenia</h2>
            <button type="button" onClick={() => go('calendar')} className="text-sm font-medium text-indigo-700 hover:underline">Cały kalendarz</button>
          </div>
          <ul className="divide-y divide-slate-100">
            {upcoming.map((event) => (
              <li key={event.title} className="flex items-center gap-3 px-4 py-3">
                <span className="w-16 shrink-0 text-xs font-medium capitalize text-slate-600">{event.label}</span>
                <span className="text-sm text-slate-900">{event.title}</span>
              </li>
            ))}
          </ul>
        </section>

        <section className="rounded-xl border border-slate-200 bg-white shadow-sm" aria-labelledby="my-tasks">
          <div className="flex items-center justify-between border-b border-slate-100 px-4 py-3">
            <h2 id="my-tasks" className="text-sm font-semibold text-slate-900">Moje zadania</h2>
            <button type="button" onClick={() => go('tasks')} className="text-sm font-medium text-indigo-700 hover:underline">Wszystkie zadania</button>
          </div>
          <ul className="divide-y divide-slate-100">
            {mockTasks.map((task) => (
              <li key={task.id} className="flex items-center gap-3 px-4 py-3">
                <span className={`flex size-5 shrink-0 items-center justify-center rounded border ${task.done ? 'border-emerald-500 bg-emerald-500 text-white' : 'border-slate-300'}`}>
                  {task.done && <MockIcon name="check" size={12} strokeWidth={3} />}
                </span>
                <span className={`min-w-0 flex-1 text-sm ${task.done ? 'text-slate-500 line-through' : 'text-slate-900'}`}>{task.title}</span>
                <span className="shrink-0 text-xs text-slate-600">{task.due}</span>
              </li>
            ))}
          </ul>
        </section>
      </div>
    </div>
  );
};

export default MockDashboard;
