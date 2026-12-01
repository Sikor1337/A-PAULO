import Avatar from '@/components/ui/Avatar';
import DetailFieldList from '@/components/ui/DetailFieldList';
import Drawer from '@/components/ui/Drawer';
import GroupNameCell from '@/components/ui/GroupNameCell';
import StatusBadge from '@/components/ui/StatusBadge';
import { volunteerStatusColor } from '@/lib/statusColors';
import { volunteerAssignmentFields, volunteerDetailFields, volunteerGroupNames } from '@/features/volunteers/volunteerDetail';
import { useVolunteerPhoto } from '@/hooks/useVolunteerPhoto';
import { HistoryPanel } from '@/features/audit/HistoryButton';
import type { Volunteer } from '@/types';

interface Props {
  volunteer: Volunteer;
  onClose: () => void;
  /** When provided, an "Edytuj" button is rendered. */
  onEdit?: (volunteer: Volunteer) => void;
}

const VolunteerPhoto = ({ volunteer }: { volunteer: Volunteer }) => {
  const { url } = useVolunteerPhoto(volunteer);
  return (
    <div className="mb-4">
      <Avatar name={volunteer.full_name} src={url} size="lg" />
    </div>
  );
};

/** Volunteer details drawer. Shared by VolunteersPage and GroupsPage. */
const VolunteerDrawer = ({ volunteer, onClose, onEdit }: Props) => (
  <Drawer
    title={volunteer.full_name}
    onClose={onClose}
    meta={
      <>
        <StatusBadge status={volunteer.status} colorClass={volunteerStatusColor(volunteer.status)} />
        {volunteerGroupNames(volunteer).length > 0 && <GroupNameCell value={volunteerGroupNames(volunteer)} />}
      </>
    }
    tabs={[
      {
        key: 'details',
        label: 'Szczegóły',
        content: (
          <>
            <VolunteerPhoto volunteer={volunteer} />
            <DetailFieldList fields={volunteerDetailFields(volunteer)} />
          </>
        ),
      },
      {
        key: 'assignments',
        label: 'Funkcje',
        content: <DetailFieldList fields={volunteerAssignmentFields(volunteer)} />,
      },
      {
        key: 'history',
        label: 'Historia',
        content: <HistoryPanel path={`v1/volunteers/${volunteer.id}/audit`} layout="stacked" isOpen />,
      },
    ]}
    actions={
      onEdit && (
        <button
          type="button"
          onClick={() => onEdit(volunteer)}
          className="min-h-10 rounded-lg bg-indigo-600 px-4 text-sm font-semibold text-white hover:bg-indigo-700"
        >
          Edytuj
        </button>
      )
    }
  />
);

export default VolunteerDrawer;
