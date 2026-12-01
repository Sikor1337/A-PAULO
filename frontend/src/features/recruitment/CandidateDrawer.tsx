import Drawer from '@/components/ui/Drawer';
import type { DrawerTab } from '@/components/ui/Drawer';
import StatusBadge from '@/components/ui/StatusBadge';
import {
  attendanceDate,
  completedMeetingsCount,
  isReadyToAccept,
  missingMeetingLabels,
  onboardingMeetings,
} from './candidateProgress';
import { formatRecruitmentDate, recruitmentStatusClass, recruitmentStatusLabel } from './recruitmentStatus';
import type { OnboardingMeetingType, RecruitmentSubmission } from '@/types';

export interface CandidateDrawerActions {
  onAttendanceChange: (submission: RecruitmentSubmission, meetingType: OnboardingMeetingType, attended: boolean) => void;
  onStartOnboarding: (submission: RecruitmentSubmission) => void;
  onAccept: (submission: RecruitmentSubmission) => void;
  onReject: (submission: RecruitmentSubmission) => void;
  onReturn: (submission: RecruitmentSubmission) => void;
  onRestore: (submission: RecruitmentSubmission) => void;
}

interface CandidateDrawerProps extends CandidateDrawerActions {
  submission: RecruitmentSubmission;
  canManage: boolean;
  pendingMeeting?: { id: number; meetingType: OnboardingMeetingType } | undefined;
  onClose: () => void;
}

const formatAttendanceDate = (value: string) => new Intl.DateTimeFormat('pl-PL', {
  day: '2-digit', month: '2-digit', year: 'numeric',
}).format(new Date(value));

const formatAnswer = (value: unknown) => {
  if (typeof value === 'boolean') return value ? 'Tak' : 'Nie';
  if (Array.isArray(value)) return value.join(', ');
  return value === null || value === undefined || value === '' ? '—' : String(value);
};

const Notices = ({ submission }: { submission: RecruitmentSubmission }) => (
  <>
    {submission.return_reason && (
      <div className="rounded-lg border border-violet-200 bg-violet-50 p-3">
        <p className="text-xs font-semibold uppercase text-violet-700">Powód ostatniego zwrotu</p>
        <p className="mt-1 whitespace-pre-wrap text-sm text-violet-900">{submission.return_reason}</p>
      </div>
    )}
    {submission.decision_comment && (
      <div className="rounded-lg border border-blue-200 bg-blue-50 p-3">
        <p className="text-xs font-semibold uppercase text-blue-700">Komentarz do decyzji</p>
        <p className="mt-1 whitespace-pre-wrap text-sm text-blue-950">{submission.decision_comment}</p>
      </div>
    )}
  </>
);

const AnswersTab = ({ submission }: { submission: RecruitmentSubmission }) => (
  <div className="space-y-4">
    <Notices submission={submission} />
    {submission.answers.length === 0 ? (
      <p className="text-sm text-slate-600">Brak zapisanych odpowiedzi.</p>
    ) : (
      <dl className="space-y-3">
        {submission.answers.map((answer) => (
          <div key={answer.key} className="border-b border-slate-100 pb-3 last:border-b-0">
            <dt className="text-xs font-semibold text-slate-600">{answer.label}</dt>
            <dd className="mt-0.5 whitespace-pre-wrap break-words text-sm text-slate-900">{formatAnswer(answer.value)}</dd>
          </div>
        ))}
      </dl>
    )}
  </div>
);

interface ProgressTabProps extends Pick<CandidateDrawerProps, 'submission' | 'canManage' | 'pendingMeeting' | 'onAttendanceChange'> {
  isLocked: boolean;
}

const ProgressTab = ({ submission, canManage, pendingMeeting, onAttendanceChange, isLocked }: ProgressTabProps) => {
  const completed = completedMeetingsCount(submission);
  return (
    <div className="space-y-4">
      <Notices submission={submission} />
      <div className="flex items-baseline justify-between">
        <h3 className="text-sm font-semibold text-slate-900">Spotkania wdrożeniowe</h3>
        <span className="text-xs font-semibold text-slate-600">{completed} z {onboardingMeetings.length}</span>
      </div>
      <div className="space-y-2">
        {onboardingMeetings.map(({ type, label }) => {
          const attendedAt = attendanceDate(submission, type);
          const pending = pendingMeeting?.id === submission.id && pendingMeeting.meetingType === type;
          const disabled = !canManage || isLocked || pending;
          return (
            <label
              key={type}
              className={`flex min-h-12 items-center gap-3 rounded-lg border px-3 py-2 ${attendedAt ? 'border-transparent bg-emerald-50' : 'border-slate-200 bg-white'} ${disabled ? 'opacity-80' : 'cursor-pointer hover:border-indigo-300'}`}
            >
              <input
                type="checkbox"
                name={`meeting-${type}`}
                checked={attendedAt !== null}
                disabled={disabled}
                onChange={(event) => onAttendanceChange(submission, type, event.target.checked)}
                className="size-5 shrink-0 accent-indigo-600"
              />
              <span className="min-w-0 flex-1 text-sm font-semibold text-slate-900">{label}</span>
              <span className={`shrink-0 text-xs ${attendedAt ? 'font-semibold text-emerald-700' : 'text-slate-500'}`}>
                {pending ? 'Zapisywanie…' : attendedAt ? formatAttendanceDate(attendedAt) : 'Brak obecności'}
              </span>
            </label>
          );
        })}
      </div>
    </div>
  );
};

const buttonBase = 'min-h-10 rounded-lg px-4 text-sm font-semibold';
const secondary = `${buttonBase} border border-slate-300 bg-white text-slate-800 hover:bg-slate-50`;
const primary = `${buttonBase} bg-indigo-600 text-white hover:bg-indigo-700 disabled:cursor-not-allowed disabled:bg-slate-200 disabled:text-slate-500`;
const danger = `${buttonBase} border border-rose-200 bg-white text-rose-700 hover:bg-rose-50`;

const DrawerActions = ({ submission, ...handlers }: CandidateDrawerActions & { submission: RecruitmentSubmission }) => {
  switch (submission.status) {
    case 'SUBMITTED':
      return (
        <>
          <button type="button" className={secondary} onClick={() => handlers.onReturn(submission)}>Zwróć do poprawy</button>
          <button type="button" className={primary} onClick={() => handlers.onStartOnboarding(submission)}>Przenieś do wdrażania</button>
        </>
      );
    case 'ONBOARDING': {
      const ready = isReadyToAccept(submission);
      return (
        <>
          <button type="button" className={danger} onClick={() => handlers.onReject(submission)}>Odrzuć</button>
          <button type="button" className={secondary} onClick={() => handlers.onReturn(submission)}>Zwróć do poprawy</button>
          <button
            type="button"
            className={primary}
            disabled={!ready}
            title={ready ? undefined : `Do przyjęcia brakuje: ${missingMeetingLabels(submission).join(', ')}`}
            onClick={() => handlers.onAccept(submission)}
          >
            Przyjmij jako wolontariusza
          </button>
        </>
      );
    }
    case 'ACCEPTED':
    case 'REJECTED':
      return <button type="button" className={secondary} onClick={() => handlers.onRestore(submission)}>Cofnij do wdrażania</button>;
    case 'RETURNED':
      return null;
  }
};

/** Candidate details in a side panel: progress (when relevant), answers, and one primary action. */
const CandidateDrawer = ({ submission, canManage, pendingMeeting, onClose, ...handlers }: CandidateDrawerProps) => {
  const hasProgress = submission.status === 'ONBOARDING' || submission.status === 'ACCEPTED';
  const answers: DrawerTab = { key: 'answers', label: 'Odpowiedzi', content: <AnswersTab submission={submission} /> };
  const progress: DrawerTab = {
    key: 'progress',
    label: 'Postęp',
    content: (
      <ProgressTab
        submission={submission}
        canManage={canManage}
        pendingMeeting={pendingMeeting}
        onAttendanceChange={handlers.onAttendanceChange}
        isLocked={submission.status === 'ACCEPTED'}
      />
    ),
  };

  return (
    <Drawer
      title={submission.full_name}
      onClose={onClose}
      tabs={hasProgress ? [progress, answers] : [answers]}
      meta={(
        <>
          <StatusBadge status={recruitmentStatusLabel[submission.status]} colorClass={recruitmentStatusClass[submission.status]} />
          <span className="text-xs text-slate-600">Wysłano {formatRecruitmentDate(submission.submitted_at)}</span>
        </>
      )}
      actions={canManage && submission.status !== 'RETURNED' ? <DrawerActions submission={submission} {...handlers} /> : undefined}
    />
  );
};

export default CandidateDrawer;
