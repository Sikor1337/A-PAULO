import SurveyFieldBuilder from '@/features/surveys/SurveyFieldBuilder';
import { useRecruitmentAccessLink, useRecruitmentFields } from '@/hooks/useRecruitment';
import { useHasPermission } from '@/hooks/usePermissions';

const RecruitmentFormBuilderPage = () => {
  const { hasPermission: canManage } = useHasPermission('CAN_MANAGE_RECRUITMENT');
  const { data = [], isLoading, save } = useRecruitmentFields();
  const accessLink = useRecruitmentAccessLink();
  const applicationUrl = accessLink.data ? `${window.location.origin}${accessLink.data}` : '';

  return (
    <SurveyFieldBuilder
      title="Pytania w formularzu rekrutacyjnym"
      description="Formularz, który wypełniają kandydaci na wolontariuszy."
      fields={data}
      isLoading={isLoading}
      isSaving={save.isPending}
      canManage={canManage}
      onSave={(draft, onSuccess) => save.mutate(draft, { onSuccess })}
      shareLink={{
        heading: 'Jeden stały link dla wszystkich kandydatów',
        description: 'Po zalogowaniu każda osoba widzi własną ankietę.',
        url: applicationUrl,
        isLoading: accessLink.isLoading,
      }}
    />
  );
};

export default RecruitmentFormBuilderPage;
