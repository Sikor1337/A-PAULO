import type { OnboardingMeetingType, RecruitmentStatus, RecruitmentSubmission } from '@/types';

export const onboardingMeetings: ReadonlyArray<{ type: OnboardingMeetingType; label: string }> = [
  { type: 'CHARISM', label: 'Charyzmat' },
  { type: 'COMMUNITY', label: 'Wspólnota' },
  { type: 'ADMINISTRATION', label: 'Administracja' },
  { type: 'ACTIVITY', label: 'Działanie' },
];

export const candidateStages: ReadonlyArray<{ status: RecruitmentStatus; label: string; empty: string }> = [
  { status: 'SUBMITTED', label: 'Nowe', empty: 'Brak nowych zgłoszeń.' },
  { status: 'ONBOARDING', label: 'Wdrażanie', empty: 'Obecnie nikt nie jest we wdrażaniu.' },
  { status: 'ACCEPTED', label: 'Wdrożeni', empty: 'Brak wdrożonych osób.' },
  { status: 'REJECTED', label: 'Odrzuceni', empty: 'Brak odrzuconych osób.' },
  { status: 'RETURNED', label: 'Zwrócone', empty: 'Brak formularzy zwróconych do poprawy.' },
];

export const attendanceDate = (submission: RecruitmentSubmission, type: OnboardingMeetingType) => (
  (submission.onboarding_meetings ?? []).find((meeting) => meeting.meeting_type === type)?.attended_at ?? null
);

export const completedMeetingsCount = (submission: RecruitmentSubmission) => (
  onboardingMeetings.filter(({ type }) => attendanceDate(submission, type) !== null).length
);

export const missingMeetingLabels = (submission: RecruitmentSubmission) => (
  onboardingMeetings.filter(({ type }) => attendanceDate(submission, type) === null).map(({ label }) => label)
);

export const isReadyToAccept = (submission: RecruitmentSubmission) => (
  submission.status === 'ONBOARDING' && completedMeetingsCount(submission) === onboardingMeetings.length
);

/** Search by name, e-mail or phone (case and diacritics aware for Polish). */
export const matchesCandidateSearch = (submission: RecruitmentSubmission, search: string) => {
  const query = search.trim().toLocaleLowerCase('pl');
  if (!query) return true;
  return submission.full_name.toLocaleLowerCase('pl').includes(query)
    || submission.email.toLocaleLowerCase('pl').includes(query)
    || submission.phone.includes(query);
};
