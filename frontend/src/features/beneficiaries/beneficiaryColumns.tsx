import type { Column } from '@/components/ui/DataTable';
import RowActionsMenu from '@/components/ui/RowActionsMenu';
import GroupNameCell from '@/components/ui/GroupNameCell';
import StatusBadge from '@/components/ui/StatusBadge';
import { appDialog } from '@/lib/appDialog';
import { beneficiaryStatusColor } from '@/lib/statusColors';
import type { Beneficiary } from '@/types';

interface Handlers {
  onSelect: (b: Beneficiary) => void;
  onEdit: (b: Beneficiary) => void;
  onDelete: (id: number) => void;
  canManage: boolean;
}

export function buildBeneficiaryColumns({ onSelect, onEdit, onDelete, canManage }: Handlers): Column<Beneficiary>[] {
  const columns: Column<Beneficiary>[] = [
    {
      id: 'id',
      header: 'Nr',
      widthClass: 'w-[6%]',
      align: 'center',
      sortKey: 'id',
      cellClassName: 'text-gray-500 font-mono text-xs',
      render: (b) => b.id,
    },
    {
      id: 'full_name',
      header: 'Imię i nazwisko',
      widthClass: 'w-[20%]',
      sortKey: 'full_name',
      cellClassName: 'font-medium text-indigo-700 cursor-pointer hover:underline',
      onClick: onSelect,
      render: (b) => b.full_name,
    },
    {
      id: 'address',
      header: 'Adres',
      widthClass: 'w-[22%]',
      sortKey: 'address',
      cellClassName: 'text-gray-500',
      render: (b) => b.address || '—',
    },
    {
      id: 'phone',
      header: 'Tel',
      widthClass: 'w-[14%]',
      sortKey: 'phone',
      cellClassName: 'text-gray-500',
      render: (b) => b.phone || '—',
    },
    {
      id: 'group_name',
      header: 'Grupa',
      widthClass: 'w-[14%]',
      align: 'center',
      sortKey: 'group_name',
      render: (b) => <GroupNameCell value={b.group_name} color={b.group_color} />,
    },
    {
      id: 'bo_enrolled',
      header: 'BO',
      widthClass: 'w-[5%]',
      align: 'center',
      sortKey: 'bo_enrolled',
      cellClassName: 'text-xs font-bold',
      render: (b) => <span className={b.bo_enrolled ? 'text-green-600' : 'text-gray-400'}>{b.bo_enrolled ? 'TAK' : 'NIE'}</span>,
    },
    {
      id: 'status',
      header: 'Status',
      widthClass: 'w-[10%]',
      sortKey: 'status',
      render: (b) => <StatusBadge status={b.status} colorClass={beneficiaryStatusColor(b.status)} />,
    },
  ];
  if (canManage) {
    columns.push({
      id: 'actions',
      header: 'Akcje',
      widthClass: 'w-[10%] min-w-[100px]',
      align: 'center',
      render: (b) => (
        <RowActionsMenu
          history={{
            path: `v1/beneficiaries/${b.id}/audit`,
            infoHistoryPath: `v1/beneficiaries/${b.id}/info-history`,
            entityName: b.full_name,
          }}
          actions={[
            { key: 'edit', label: 'Edytuj', onSelect: () => onEdit(b) },
            {
              key: 'delete',
              label: 'Usuń',
              tone: 'danger',
              onSelect: async () => {
                if (await appDialog.confirm('Usunąć tego podopiecznego?', { title: 'Usuwanie podopiecznego', confirmLabel: 'Usuń', tone: 'error' })) onDelete(b.id);
              },
            },
          ]}
        />
      ),
    });
  }
  return columns;
}
