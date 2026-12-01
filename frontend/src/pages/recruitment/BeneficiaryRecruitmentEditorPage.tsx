import SurveyFieldBuilder from '@/features/surveys/SurveyFieldBuilder';
import {
  useBeneficiaryRecruitmentAccessLink,
  useBeneficiaryRecruitmentFields,
} from '@/hooks/useBeneficiaryRecruitment';
import { useHasPermission } from '@/hooks/usePermissions';
import { parseApiError } from '@/lib/errors';

const BeneficiaryRecruitmentEditorPage = () => {
  const { hasPermission: canManage } = useHasPermission('CAN_MANAGE_RECRUITMENT');
  const fields = useBeneficiaryRecruitmentFields();
  const link = useBeneficiaryRecruitmentAccessLink();
  const publicUrl = link.data ? `${window.location.origin}${link.data}` : '';

  return (
    <SurveyFieldBuilder
      title="Ankieta rekrutacji podopiecznych"
      description="Pytania widoczne w publicznym formularzu zgłoszeniowym."
      fields={fields.data ?? []}
      isLoading={fields.isLoading}
      isSaving={fields.save.isPending}
      canManage={canManage}
      onSave={(draft, onSuccess) => fields.save.mutate(draft, { onSuccess })}
      error={fields.isError ? <p className="mb-3 rounded-lg bg-rose-50 p-3 text-sm text-rose-700">{parseApiError(fields.error)}</p> : undefined}
      systemFieldHelp="To pole jest potrzebne do automatycznego utworzenia podopiecznego. Możesz zmienić jego etykietę i podpowiedź."
      shareLink={{
        heading: 'Publiczny link do ankiety podopiecznych',
        description: 'Link nie wymaga logowania. Udostępniaj go tylko osobom i instytucjom zgłaszającym.',
        url: publicUrl,
        isLoading: link.isLoading,
      }}
    />
  );
};

export default BeneficiaryRecruitmentEditorPage;
