import { useState } from 'react';
import CandidateDrawer from '@/features/recruitment/CandidateDrawer';
import CandidatesTable from '@/features/recruitment/CandidatesTable';
import { candidateStages, matchesCandidateSearch } from '@/features/recruitment/candidateProgress';
import FilterBar from '@/components/ui/FilterBar';
import { useRecruitmentSubmissions } from '@/hooks/useRecruitment';
import { useHasPermission } from '@/hooks/usePermissions';
import { appDialog } from '@/lib/appDialog';
import type { RecruitmentStatus, RecruitmentSubmission } from '@/types';

type TransitionAction = 'start-onboarding' | 'return' | 'accept' | 'reject' | 'restore-onboarding';

const targetStage: Record<TransitionAction, RecruitmentStatus> = {
  'start-onboarding': 'ONBOARDING',
  return: 'RETURNED',
  accept: 'ACCEPTED',
  reject: 'REJECTED',
  'restore-onboarding': 'ONBOARDING',
};

const RecruitmentCandidatesPage = () => {
  const { hasPermission: canManage } = useHasPermission('CAN_MANAGE_RECRUITMENT');
  const { data = [], isLoading, action, meeting } = useRecruitmentSubmissions();
  const [stageChoice, setStageChoice] = useState<RecruitmentStatus | null>(null);
  const [search, setSearch] = useState('');
  const [selectedId, setSelectedId] = useState<number | null>(null);

  const countByStage = (status: RecruitmentStatus) => data.filter((submission) => submission.status === status).length;
  // New submissions need a decision, so they are the default view whenever any exist.
  const stage = stageChoice ?? (countByStage('SUBMITTED') > 0 ? 'SUBMITTED' : 'ONBOARDING');
  const currentStage = candidateStages.find((item) => item.status === stage) ?? candidateStages[1]!;
  const visible = data.filter((submission) => submission.status === stage && matchesCandidateSearch(submission, search));
  const selected = data.find((submission) => submission.id === selectedId) ?? null;

  const transition = (submission: RecruitmentSubmission, nextAction: TransitionAction, note?: string) => {
    action.mutate(
      { id: submission.id, action: nextAction, ...(note !== undefined ? { note } : {}) },
      { onSuccess: () => setStageChoice(targetStage[nextAction]) },
    );
  };

  const returnSubmission = async (submission: RecruitmentSubmission) => {
    const note = await appDialog.prompt('Co kandydat ma poprawić?', { title: 'Zwróć formularz', confirmLabel: 'Zwróć' });
    if (note !== null) transition(submission, 'return', note);
  };

  const decide = async (submission: RecruitmentSubmission, nextAction: 'accept' | 'reject') => {
    const label = nextAction === 'accept' ? 'przyjęcia' : 'odrzucenia';
    const note = await appDialog.prompt(`Komentarz do ${label} (opcjonalnie):`, { title: 'Decyzja rekrutacyjna' });
    if (note !== null) transition(submission, nextAction, note);
  };

  const restore = async (submission: RecruitmentSubmission) => {
    if (!await appDialog.confirm(`Cofnąć ${submission.full_name} do etapu wdrażania?`, { title: 'Przywróć kandydata' })) return;
    transition(submission, 'restore-onboarding');
  };

  return (
    <section>
      <FilterBar
        search={{ value: search, onChange: setSearch, placeholder: 'Szukaj: imię, e-mail lub telefon' }}
        segmented={{
          label: 'Etap rekrutacji',
          value: stage,
          options: candidateStages.map(({ status, label }) => ({ value: status, label: `${label} (${countByStage(status)})` })),
          onChange: (value) => setStageChoice(value as RecruitmentStatus),
        }}
        chips={[]}
        onClearAll={() => setSearch('')}
      />

      <CandidatesTable
        submissions={visible}
        isLoading={isLoading}
        emptyText={search.trim() ? 'Nikt nie pasuje do wyszukiwania.' : currentStage.empty}
        selectedId={selectedId}
        onSelect={(submission) => setSelectedId(submission.id)}
      />

      {selected && (
        <CandidateDrawer
          submission={selected}
          canManage={canManage}
          pendingMeeting={meeting.isPending ? meeting.variables : undefined}
          onClose={() => setSelectedId(null)}
          onAttendanceChange={(submission, meetingType, attended) => meeting.mutate({ id: submission.id, meetingType, attended })}
          onStartOnboarding={(submission) => transition(submission, 'start-onboarding')}
          onAccept={(submission) => decide(submission, 'accept')}
          onReject={(submission) => decide(submission, 'reject')}
          onReturn={returnSubmission}
          onRestore={restore}
        />
      )}
    </section>
  );
};

export default RecruitmentCandidatesPage;
