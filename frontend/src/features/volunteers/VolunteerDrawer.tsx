import { useState } from 'react';
import InlineEditableName from '@/components/ui/InlineEditableName';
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
  /** When provided, the name can be changed in place with a double click. */
  onRename?: (name: string) => Promise<unknown>;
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
const VolunteerDrawer = ({ volunteer, onClose, onEdit, onRename }: Props) => {
  // The parent may hold a stale copy of the volunteer, so keep the saved name locally.
  const [renamed, setRenamed] = useState<string | null>(null);
  const name = renamed ?? volunteer.full_name;
  return (
  <Drawer
    title={name}
    titleContent={
      onRename && (
        <InlineEditableName
          text={name}
          canEdit
          label="Imię i nazwisko"
          onSave={async (value) => {
            await onRename(value);
            setRenamed(value);
          }}
        />
      )
    }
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
};

export default VolunteerDrawer;
