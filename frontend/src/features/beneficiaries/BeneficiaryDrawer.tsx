import { useState } from 'react';
import InlineEditableName from '@/components/ui/InlineEditableName';
import DetailFieldList from '@/components/ui/DetailFieldList';
import Drawer from '@/components/ui/Drawer';
import GroupNameCell from '@/components/ui/GroupNameCell';
import StatusBadge from '@/components/ui/StatusBadge';
import { beneficiaryStatusColor } from '@/lib/statusColors';
import { beneficiaryDetailFields } from '@/features/beneficiaries/beneficiaryDetail';
import { HistoryPanel } from '@/features/audit/HistoryButton';
import type { Beneficiary } from '@/types';

/** Shown in the drawer header instead of the field list. */
const DRAWER_HIDDEN_FIELDS = ['Nr', 'Grupa', 'Status'];

interface Props {
  beneficiary: Beneficiary;
  onClose: () => void;
  /** When provided, an "Edytuj" button is rendered. */
  onEdit?: (beneficiary: Beneficiary) => void;
  /** When provided, the name can be changed in place with a double click. */
  onRename?: (name: string) => Promise<unknown>;
}

/** Beneficiary details drawer. Shared by BeneficiariesPage and GroupsPage. */
const BeneficiaryDrawer = ({ beneficiary, onClose, onEdit, onRename }: Props) => {
  // The parent may hold a stale copy of the beneficiary, so keep the saved name locally.
  const [renamed, setRenamed] = useState<string | null>(null);
  const name = renamed ?? beneficiary.full_name;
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
          <StatusBadge status={beneficiary.status} colorClass={beneficiaryStatusColor(beneficiary.status)} />
          {beneficiary.group_name && (
            <GroupNameCell value={beneficiary.group_name} color={beneficiary.group_color} groupId={beneficiary.group} />
          )}
        </>
      }
      tabs={[
        {
          key: 'details',
          label: 'Szczegóły',
          content: (
            <DetailFieldList
              fields={beneficiaryDetailFields(beneficiary).filter((f) => !DRAWER_HIDDEN_FIELDS.includes(f.label))}
            />
          ),
        },
        {
          key: 'history',
          label: 'Historia',
          content: (
            <HistoryPanel
              layout="stacked"
              path={`v1/beneficiaries/${beneficiary.id}/audit`}
              infoHistoryPath={`v1/beneficiaries/${beneficiary.id}/info-history`}
              isOpen
            />
          ),
        },
      ]}
      actions={
        onEdit && (
          <button
            type="button"
            onClick={() => onEdit(beneficiary)}
            className="min-h-10 rounded-lg bg-indigo-600 px-4 text-sm font-semibold text-white hover:bg-indigo-700"
          >
            Edytuj
          </button>
        )
      }
    />
  );
};

export default BeneficiaryDrawer;
