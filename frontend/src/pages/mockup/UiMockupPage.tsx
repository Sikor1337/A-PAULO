import { useCallback, useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import MockBeneficiaries from './MockBeneficiaries';
import MockCalendar from './MockCalendar';
import { MockBottomNav, MockPalette, MockSidebar, MockTopBar } from './MockChrome';
import MockDashboard from './MockDashboard';
import MockGroups from './MockGroups';
import { PageHeader } from './MockPieces';
import MockRecruitment from './MockRecruitment';
import { MockContext } from './mockContext';
import type { MockDevice } from './mockContext';
import { findings } from './mockFindings';
import { allMockNavItems } from './mockNav';

const IMPLEMENTED = ['dashboard', 'beneficiaries', 'groups', 'recruitment', 'calendar'] as const;
const PRIORITY_STYLE = { P0: 'bg-rose-100 text-rose-800', P1: 'bg-amber-100 text-amber-900', P2: 'bg-sky-100 text-sky-800' } as const;

const Placeholder = ({ screen }: { screen: string }) => {
  const label = allMockNavItems.find((item) => item.key === screen)?.label ?? screen;
  return (
    <div className="space-y-4">
      <PageHeader title={label} description="Ten ekran korzysta z tego samego szablonu: nagłówek strony → pasek filtrów → lista → panel boczny." />
      <div className="rounded-xl border border-dashed border-slate-300 bg-white px-4 py-16 text-center text-sm text-slate-600">
        Poza zakresem makiety. Zobacz „Podopieczni”, „Grupy”, „Rekrutacja” i „Kalendarz”.
      </div>
    </div>
  );
};

const initialDevice = (): MockDevice => (typeof window !== 'undefined' && window.innerWidth < 900 ? 'phone' : 'desktop');

const UiMockupPage = () => {
  const [screen, setScreen] = useState<string>('dashboard');
  const [device, setDevice] = useState<MockDevice>(initialDevice);
  const [notes, setNotes] = useState(false);
  const [paletteOpen, setPaletteOpen] = useState(false);
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [overlayRoot, setOverlayRoot] = useState<HTMLElement | null>(null);

  const go = useCallback((next: string) => {
    setScreen(next);
    setDrawerOpen(false);
  }, []);

  useEffect(() => {
    document.title = 'Makieta interfejsu — A-PAULO';
    const onKey = (event: KeyboardEvent) => {
      if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === 'k') {
        event.preventDefault();
        setPaletteOpen(true);
      }
      if (event.key === 'Escape') setPaletteOpen(false);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  const context = useMemo(() => ({ notes, device, go, overlayRoot }), [notes, device, go, overlayRoot]);
  const phone = device === 'phone';

  const content = (() => {
    switch (screen) {
      case 'dashboard': return <MockDashboard />;
      case 'beneficiaries': return <MockBeneficiaries />;
      case 'groups': return <MockGroups />;
      case 'recruitment': return <MockRecruitment />;
      case 'calendar': return <MockCalendar />;
      default: return <Placeholder screen={screen} />;
    }
  })();

  return (
    <MockContext.Provider value={context}>
      <div className="min-h-dvh bg-slate-100 text-slate-900">
        <div className="mx-auto max-w-[1280px] px-3 py-4 sm:px-6 sm:py-6">
          <div className="mb-4 flex flex-col gap-3 lg:flex-row lg:items-end lg:justify-between">
            <div>
              <p className="text-xs font-semibold uppercase tracking-wide text-indigo-700">Propozycja — nie jest to działający ekran aplikacji</p>
              <h1 className="text-2xl font-semibold tracking-tight">Makieta interfejsu A-PAULO</h1>
              <p className="mt-1 max-w-2xl text-sm text-slate-600">
                Klikalna wizualizacja wniosków z review układu okien. Dane są przykładowe. Włącz „Adnotacje”, aby zobaczyć numerowane uwagi, a poniżej przeczytać ich uzasadnienie.
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <div role="group" aria-label="Urządzenie" className="inline-flex rounded-lg bg-white p-1 ring-1 ring-slate-200">
                {(['desktop', 'phone'] as const).map((value) => (
                  <button key={value} type="button" onClick={() => setDevice(value)} aria-pressed={device === value} className={`min-h-9 rounded-md px-3 text-sm font-medium ${device === value ? 'bg-indigo-600 text-white' : 'text-slate-700 hover:bg-slate-100'}`}>
                    {value === 'desktop' ? 'Komputer' : 'Telefon'}
                  </button>
                ))}
              </div>
              <label className="flex min-h-9 cursor-pointer items-center gap-2 rounded-lg bg-white px-3 text-sm font-medium text-slate-700 ring-1 ring-slate-200">
                <input type="checkbox" checked={notes} onChange={(event) => setNotes(event.target.checked)} className="size-4 accent-indigo-600" />
                Adnotacje
              </label>
              <Link to="/" className="flex min-h-9 items-center rounded-lg bg-white px-3 text-sm font-medium text-indigo-700 ring-1 ring-slate-200 hover:bg-slate-50">Wróć do aplikacji</Link>
            </div>
          </div>

          <div className="mb-3 flex flex-wrap gap-1.5" role="group" aria-label="Ekran makiety">
            {IMPLEMENTED.map((key) => {
              const item = allMockNavItems.find((entry) => entry.key === key)!;
              return (
                <button key={key} type="button" onClick={() => go(key)} aria-pressed={screen === key} className={`min-h-9 rounded-full px-3.5 text-sm font-medium ring-1 ${screen === key ? 'bg-slate-900 text-white ring-slate-900' : 'bg-white text-slate-700 ring-slate-200 hover:bg-slate-50'}`}>
                  {item.label}
                </button>
              );
            })}
          </div>

          <div className="flex justify-center">
            <div className={`relative flex h-[min(780px,calc(100dvh-9rem))] min-h-[560px] w-full overflow-hidden bg-slate-50 shadow-xl ring-1 ring-slate-300 ${phone ? 'max-w-[390px] rounded-[2rem] ring-4 ring-slate-800' : 'rounded-xl'}`}>
              {!phone && <div className="w-60 shrink-0"><MockSidebar active={screen} onSelect={go} /></div>}
              <div className="relative flex min-w-0 flex-1 flex-col">
                <MockTopBar active={screen} onMenu={() => setDrawerOpen(true)} onSearch={() => setPaletteOpen(true)} />
                <main className="flex-1 overflow-y-auto" id="mock-main">
                  <div className={phone ? 'p-4' : 'mx-auto max-w-5xl p-6'}>{content}</div>
                </main>
                {phone && <MockBottomNav active={screen} onSelect={go} onMore={() => setDrawerOpen(true)} />}
                <div ref={setOverlayRoot} className="pointer-events-none absolute inset-0 z-40 [&>*]:pointer-events-auto" />
              </div>
              {phone && drawerOpen && (
                <div className="absolute inset-0 z-50 flex bg-slate-900/50" onClick={() => setDrawerOpen(false)} role="presentation">
                  <div className="h-full w-64 shadow-2xl" onClick={(event) => event.stopPropagation()}><MockSidebar active={screen} onSelect={go} /></div>
                </div>
              )}
              {paletteOpen && <MockPalette onClose={() => setPaletteOpen(false)} onSelect={go} />}
            </div>
          </div>

          <section className="mt-10" aria-labelledby="findings-title">
            <h2 id="findings-title" className="text-xl font-semibold tracking-tight">Wnioski z review, do których odnoszą się numery</h2>
            <p className="mt-1 text-sm text-slate-600">P0 — szybkie poprawki o dużym wpływie · P1 — wspólne komponenty układu · P2 — przebudowa ekranów. Pełny opis: <code>docs/technical/frontend/ui-layout-review.md</code>.</p>
            <ol className="mt-4 grid gap-3 md:grid-cols-2">
              {findings.map((finding) => (
                <li key={finding.n} className="rounded-xl bg-white p-4 shadow-sm ring-1 ring-slate-200">
                  <div className="flex items-start gap-3">
                    <span className="flex size-6 shrink-0 items-center justify-center rounded-full bg-amber-400 text-xs font-bold text-amber-950">{finding.n}</span>
                    <div className="min-w-0">
                      <p className="flex flex-wrap items-center gap-2 text-xs text-slate-600">
                        {finding.area}
                        <span className={`rounded-full px-2 py-0.5 font-semibold ${PRIORITY_STYLE[finding.priority]}`}>{finding.priority}</span>
                      </p>
                      <h3 className="mt-0.5 text-sm font-semibold text-slate-900">{finding.title}</h3>
                      <p className="mt-2 text-sm text-slate-700"><span className="font-semibold">Dziś: </span>{finding.now}</p>
                      <p className="mt-2 text-sm text-slate-700"><span className="font-semibold text-emerald-800">Propozycja: </span>{finding.proposal}</p>
                    </div>
                  </div>
                </li>
              ))}
            </ol>
          </section>
        </div>
      </div>
    </MockContext.Provider>
  );
};

export default UiMockupPage;
