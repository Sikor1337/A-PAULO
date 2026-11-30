import { useState } from 'react';
import { Avatar, Button, PageHeader, SearchInput } from './MockPieces';
import { mockCandidates } from './mockData';
import type { MockCandidate } from './mockData';

/**
 * Recruitment is intentionally shown AS IT IS TODAY (RecruitmentLayout + RecruitmentOnboardingPage):
 * the product owner decided to keep the current three-level navigation. Only the surrounding shell is new.
 */

type MainTab = 'surveys' | 'onboarding';
type Kind = 'recruitment' | 'beneficiary' | 'departure';
type SurveyView = 'editor' | 'responses';
type Stage = Exclude<MockCandidate['stage'], 'NEW'>;

const STAGES: { value: Stage; label: string; empty: string }[] = [
  { value: 'ONBOARDING', label: '3.1 Wdrażanie', empty: 'Obecnie nikt nie jest we wdrażaniu.' },
  { value: 'ACCEPTED', label: '3.2 Wdrożeni', empty: 'Brak wdrożonych osób.' },
  { value: 'REJECTED', label: '3.3 Odrzuceni', empty: 'Brak odrzuconych osób.' },
];

const KINDS: { value: Kind; label: string; tone: string }[] = [
  { value: 'recruitment', label: 'Wolontariusze', tone: 'border-indigo-200 bg-indigo-50 text-indigo-700' },
  { value: 'beneficiary', label: 'Podopieczni', tone: 'border-emerald-200 bg-emerald-50 text-emerald-700' },
  { value: 'departure', label: 'Odejścia', tone: 'border-indigo-200 bg-indigo-50 text-indigo-700' },
];

const Meetings = ({ done }: { done: number }) => (
  <div className="flex items-center gap-1.5" role="img" aria-label={`Obecność na ${done} z 4 spotkań`}>
    {[0, 1, 2, 3].map((index) => (
      <span key={index} className={`flex size-6 items-center justify-center rounded-full text-xs font-semibold ${index < done ? 'bg-emerald-500 text-white' : 'bg-slate-100 text-slate-500'}`}>
        {index + 1}
      </span>
    ))}
    <span className="ml-1 text-xs text-slate-600">{done}/4 spotkań</span>
  </div>
);

const MockRecruitment = () => {
  const [main, setMain] = useState<MainTab>('surveys');
  const [kind, setKind] = useState<Kind>('recruitment');
  const [view, setView] = useState<SurveyView>('editor');
  const [stage, setStage] = useState<Stage>('ONBOARDING');
  const [query, setQuery] = useState('');

  const needle = query.trim().toLocaleLowerCase('pl');
  const rows = mockCandidates.filter((item) => item.stage === stage && (!needle || `${item.name} ${item.email}`.toLocaleLowerCase('pl').includes(needle)));
  const current = STAGES.find((item) => item.value === stage)!;
  const kindLabel = KINDS.find((item) => item.value === kind)!.label;

  return (
    <div className="space-y-4">
      <PageHeader title="Rekrutacja" description="Ankiety kandydatów, odejścia i proces wdrażania." note={null} />
      <p className="-mt-2 text-xs text-slate-600">Układ Rekrutacji bez zmian względem obecnej aplikacji — zmienia się tylko powłoka (menu, nagłówek).</p>

      <nav className="flex gap-1 overflow-x-auto rounded-xl bg-gray-100 p-1" aria-label="Główne sekcje rekrutacji">
        {([['surveys', 'Ankiety'], ['onboarding', 'Wdrażanie']] as const).map(([value, label]) => (
          <button key={value} type="button" onClick={() => setMain(value)} aria-current={main === value ? 'page' : undefined} className={`min-w-max flex-1 rounded-lg px-4 py-2.5 text-center text-sm font-bold transition-colors ${main === value ? 'bg-white text-indigo-700 shadow-sm' : 'text-gray-500 hover:text-gray-900'}`}>
            {label}
          </button>
        ))}
      </nav>

      {main === 'surveys' ? (
        <>
          <nav className="grid gap-2 sm:grid-cols-3" aria-label="Rodzaj ankiety">
            {KINDS.map((item) => (
              <button key={item.value} type="button" onClick={() => setKind(item.value)} className={`rounded-xl border px-4 py-3 text-center text-sm font-bold ${kind === item.value ? item.tone : 'text-gray-500 hover:bg-gray-50'}`}>
                {item.label}
              </button>
            ))}
          </nav>
          <nav className="flex gap-1 border-b" aria-label="Widok ankiety">
            {([['editor', 'Edycja'], ['responses', 'Odpowiedzi']] as const).map(([value, label]) => (
              <button key={value} type="button" onClick={() => setView(value)} className={`border-b-2 px-5 py-3 text-sm font-bold ${view === value ? 'border-indigo-600 text-indigo-700' : 'border-transparent text-gray-500'}`}>
                {label}
              </button>
            ))}
          </nav>
          <div className="rounded-xl border border-dashed border-slate-300 bg-white px-4 py-14 text-center text-sm text-slate-600">
            {view === 'editor' ? 'Edytor ankiety' : 'Odpowiedzi'}: {kindLabel.toLocaleLowerCase('pl')} — bez zmian.
          </div>
        </>
      ) : (
        <section>
          <div className="mb-4">
            <h2 className="text-xl font-bold text-gray-900">Wdrażanie wolontariuszy</h2>
            <p className="text-sm text-gray-500">Zaznacz obecność na czterech wymaganych spotkaniach. Data zapisze się automatycznie.</p>
          </div>
          <div className="mb-5 grid grid-cols-1 gap-2 sm:grid-cols-3">
            {STAGES.map((item) => (
              <button key={item.value} type="button" onClick={() => setStage(item.value)} className={`rounded-xl border px-4 py-3 text-sm font-bold transition-colors ${stage === item.value ? 'border-indigo-600 bg-indigo-600 text-white' : 'border-gray-200 bg-white text-gray-600 hover:bg-gray-50'}`}>
                {item.label}
              </button>
            ))}
          </div>
          <div className="mb-4"><SearchInput value={query} onChange={setQuery} placeholder="Szukaj po imieniu, e-mailu lub telefonie…" /></div>
          <ul className="space-y-3">
            {rows.length === 0 && <li className="rounded-xl border border-dashed border-slate-300 px-4 py-10 text-center text-sm text-slate-600">{current.empty}</li>}
            {rows.map((candidate) => (
              <li key={candidate.id} className="flex flex-col gap-3 rounded-xl border border-slate-200 bg-white p-4 shadow-sm md:flex-row md:items-center">
                <div className="flex min-w-0 flex-1 items-center gap-3">
                  <Avatar name={candidate.name} size="size-10" />
                  <div className="min-w-0">
                    <p className="truncate text-sm font-semibold text-slate-900">{candidate.name}</p>
                    <p className="truncate text-xs text-slate-600">{candidate.email} · zgłoszenie z {candidate.submitted}</p>
                  </div>
                </div>
                {stage === 'ONBOARDING' && <Meetings done={candidate.meetings} />}
                <div className="flex flex-wrap items-center gap-2">
                  {stage === 'ONBOARDING' && (<><Button variant="primary" disabled={candidate.meetings < 4} title={candidate.meetings < 4 ? 'Wymagane 4 spotkania wdrożeniowe' : undefined}>Wdroż</Button><Button>Zwróć</Button><Button variant="danger">Odrzuć</Button></>)}
                  {stage !== 'ONBOARDING' && <Button>Cofnij do wdrażania</Button>}
                </div>
              </li>
            ))}
          </ul>
        </section>
      )}
    </div>
  );
};

export default MockRecruitment;
