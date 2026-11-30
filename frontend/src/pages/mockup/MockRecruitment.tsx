import { useState } from 'react';
import MockIcon from './MockIcon';
import { Avatar, Button, MoreMenu, Note, PageHeader, SearchInput, Segmented } from './MockPieces';
import { mockCandidates } from './mockData';
import type { MockCandidate } from './mockData';

type Stage = MockCandidate['stage'];

const STAGES: { value: Stage; label: string; empty: string }[] = [
  { value: 'NEW', label: 'Zgłoszenia', empty: 'Brak nowych zgłoszeń.' },
  { value: 'ONBOARDING', label: 'Wdrażanie', empty: 'Obecnie nikt nie jest we wdrażaniu.' },
  { value: 'ACCEPTED', label: 'Wdrożeni', empty: 'Brak wdrożonych osób.' },
  { value: 'REJECTED', label: 'Odrzuceni', empty: 'Brak odrzuconych osób.' },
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
  const [stage, setStage] = useState<Stage>('NEW');
  const [query, setQuery] = useState('');
  const counts = (value: Stage) => mockCandidates.filter((item) => item.stage === value).length;
  const needle = query.trim().toLocaleLowerCase('pl');
  const rows = mockCandidates.filter((item) => item.stage === stage && (!needle || `${item.name} ${item.email}`.toLocaleLowerCase('pl').includes(needle)));
  const current = STAGES.find((item) => item.value === stage)!;

  return (
    <div className="space-y-4">
      <PageHeader
        title="Rekrutacja"
        description="Kandydaci na wolontariuszy — od zgłoszenia do wdrożenia."
        actions={
          <MoreMenu
            label="Ankiety"
            items={[
              { label: 'Ankieta wolontariuszy — edytor', icon: 'edit' },
              { label: 'Ankieta wolontariuszy — odpowiedzi', icon: 'group' },
              { label: 'Ankieta podopiecznych', icon: 'heart' },
              { label: 'Ankieta odejścia', icon: 'logout' },
            ]}
          />
        }
      />

      <div className="relative">
        <Note n={9} className="-left-3 -top-3" />
        <Segmented<Stage>
          label="Etap rekrutacji"
          value={stage}
          onChange={setStage}
          options={STAGES.map((item) => ({ value: item.value, label: item.label, count: counts(item.value) }))}
        />
      </div>

      <SearchInput value={query} onChange={setQuery} placeholder="Szukaj po imieniu, e-mailu lub telefonie" />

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
            <div className="flex items-center gap-2">
              {stage === 'NEW' && <Button variant="primary" icon="check">Przyjmij do wdrażania</Button>}
              {stage === 'ONBOARDING' && <Button variant="primary" disabled={candidate.meetings < 4} title={candidate.meetings < 4 ? 'Wymagane 4 spotkania wdrożeniowe' : undefined}>Wdroż</Button>}
              {stage === 'ACCEPTED' && <Button variant="secondary" icon="history">Cofnij do wdrażania</Button>}
              {stage === 'REJECTED' && <Button variant="secondary" icon="history">Przywróć</Button>}
              {(stage === 'NEW' || stage === 'ONBOARDING') && (
                <MoreMenu label="" items={[{ label: 'Zobacz zgłoszenie', icon: 'search' }, { label: 'Zwróć do poprawy', icon: 'edit' }, { label: 'Odrzuć', icon: 'close', danger: true }]} />
              )}
              <MockIcon name="chevronRight" size={16} className="hidden text-slate-400 md:block" />
            </div>
          </li>
        ))}
      </ul>
    </div>
  );
};

export default MockRecruitment;
