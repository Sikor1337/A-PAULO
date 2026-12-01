import { completedMeetingsCount, onboardingMeetings } from './candidateProgress';
import { formatRecruitmentShortDate } from './recruitmentStatus';
import type { RecruitmentSubmission } from '@/types';

interface CandidatesTableProps {
  submissions: RecruitmentSubmission[];
  isLoading: boolean;
  emptyText: string;
  selectedId: number | null;
  onSelect: (submission: RecruitmentSubmission) => void;
}

const columns = 'md:grid-cols-[minmax(0,1.6fr)_9rem_7rem_1.5rem]';

const MeetingDots = ({ submission }: { submission: RecruitmentSubmission }) => {
  const completed = completedMeetingsCount(submission);
  return (
    <span className="inline-flex items-center gap-1.5" role="img" aria-label={`Spotkania: ${completed} z ${onboardingMeetings.length}`}>
      {onboardingMeetings.map(({ type }, index) => (
        <span
          key={type}
          className={`size-3 rounded-full border-2 ${index < completed ? 'border-green-600 bg-green-600' : 'border-slate-300'}`}
        />
      ))}
      <span className="ml-1 text-xs font-semibold text-slate-600">{completed}/{onboardingMeetings.length}</span>
    </span>
  );
};

/** Dense candidate list; one row per person, details open in a side drawer. */
const CandidatesTable = ({ submissions, isLoading, emptyText, selectedId, onSelect }: CandidatesTableProps) => {
  if (isLoading) return <div className="rounded-xl border border-slate-200 p-10 text-center text-slate-500">Ładowanie…</div>;
  if (!submissions.length) {
    return <div className="rounded-xl border border-dashed border-slate-300 p-10 text-center text-slate-600">{emptyText}</div>;
  }

  return (
    <div className="overflow-hidden rounded-xl border border-slate-200 bg-white">
      <div className={`hidden gap-4 border-b border-slate-200 bg-slate-100 px-4 py-2 text-xs font-semibold uppercase tracking-wide text-slate-700 md:grid ${columns}`}>
        <span>Kandydat</span><span>Spotkania</span><span>Wysłano</span><span aria-hidden="true" />
      </div>
      <ul className="divide-y divide-slate-100">
        {submissions.map((submission) => {
          const showProgress = submission.status === 'ONBOARDING' || submission.status === 'ACCEPTED';
          return (
            <li key={submission.id}>
              <button
                type="button"
                onClick={() => onSelect(submission)}
                aria-label={`Otwórz kandydata ${submission.full_name}`}
                aria-current={selectedId === submission.id}
                className={`grid w-full gap-1 px-4 py-3 text-left transition-colors hover:bg-indigo-50 focus-visible:outline focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-indigo-600 md:items-center md:gap-4 ${columns} ${selectedId === submission.id ? 'bg-indigo-50' : ''}`}
              >
                <span className="min-w-0">
                  <span className="block truncate font-semibold text-slate-900">{submission.full_name}</span>
                  <span className="block truncate text-xs text-slate-600">{submission.email}</span>
                </span>
                <span>{showProgress ? <MeetingDots submission={submission} /> : <span className="text-slate-400" aria-hidden="true">—</span>}</span>
                <span className="text-xs text-slate-600">{formatRecruitmentShortDate(submission.submitted_at)}</span>
                <span className="hidden text-slate-400 md:block" aria-hidden="true">›</span>
              </button>
            </li>
          );
        })}
      </ul>
    </div>
  );
};

export default CandidatesTable;
