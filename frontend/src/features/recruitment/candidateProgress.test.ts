import { describe, expect, it } from 'vitest';
import type { RecruitmentSubmission } from '@/types';
import { completedMeetingsCount, isReadyToAccept, matchesCandidateSearch, missingMeetingLabels } from './candidateProgress';

const base: RecruitmentSubmission = {
  id: 1, user_id: 1, full_name: 'Łukasz Żółć', email: 'lz@example.com', phone: '500600700',
  social_link: '', availability: '', answers: [], status: 'ONBOARDING', return_reason: null,
  decision_comment: null, volunteer_id: null, submitted_at: '2026-07-01T10:00:00Z',
  status_changed_at: '2026-07-01T10:00:00Z', created_at: '2026-07-01T10:00:00Z', updated_at: '2026-07-01T10:00:00Z',
  onboarding_meetings: [
    { meeting_type: 'CHARISM', attended_at: '2026-07-02T10:00:00Z' },
    { meeting_type: 'COMMUNITY', attended_at: null },
  ],
};

describe('candidateProgress', () => {
  it('counts only meetings with an attendance date', () => {
    expect(completedMeetingsCount(base)).toBe(1);
    expect(completedMeetingsCount({ ...base, onboarding_meetings: [] })).toBe(0);
  });

  it('lists missing meetings and flags ready candidates', () => {
    expect(missingMeetingLabels(base)).toEqual(['Wspólnota', 'Administracja', 'Działanie']);
    const ready = {
      ...base,
      onboarding_meetings: (['CHARISM', 'COMMUNITY', 'ADMINISTRATION', 'ACTIVITY'] as const)
        .map((meeting_type) => ({ meeting_type, attended_at: '2026-07-02T10:00:00Z' })),
    };
    expect(isReadyToAccept(ready)).toBe(true);
    expect(missingMeetingLabels(ready)).toEqual([]);
  });

  it('is never ready to accept outside onboarding', () => {
    expect(isReadyToAccept({ ...base, status: 'SUBMITTED' as const })).toBe(false);
  });

  it('searches name, e-mail and phone case-insensitively with Polish letters', () => {
    expect(matchesCandidateSearch(base, 'łUKASZ')).toBe(true);
    expect(matchesCandidateSearch(base, 'LZ@EXAMPLE')).toBe(true);
    expect(matchesCandidateSearch(base, '600')).toBe(true);
    expect(matchesCandidateSearch(base, 'nikt')).toBe(false);
    expect(matchesCandidateSearch(base, '   ')).toBe(true);
  });
});
