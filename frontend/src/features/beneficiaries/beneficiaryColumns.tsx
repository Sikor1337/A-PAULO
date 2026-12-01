import type { Column } from '@/components/ui/DataTable';
import RowActionsMenu from '@/components/ui/RowActionsMenu';
import GroupNameCell from '@/components/ui/GroupNameCell';
import StatusBadge from '@/components/ui/StatusBadge';
import { appDialog } from '@/lib/appDialog';
import { beneficiaryStatusColor } from '@/lib/statusColors';
import type { Beneficiary } from '@/types';

interface Handlers {
  onEdit: (b: Beneficiary) => void;
  onDelete: (id: number) => void;
  canManage: boolean;
}

export function buildBeneficiaryColumns({ onEdit, onDelete, canManage }: Handlers): Column<Beneficiary>[] {
  const columns: Column<Beneficiary>[] = [
    {
      id: 'full_name',
      mobileRole: 'title',
      header: 'Imię i nazwisko',
      widthClass: 'w-[24%]',
      sortKey: 'full_name',
      cellClassName: 'font-medium text-indigo-700',
      render: (b) => b.full_name,
    },
    {
      id: 'address',
      mobileRole: 'line',
      header: 'Adres',
      widthClass: 'w-[26%]',
      sortKey: 'address',
      cellClassName: 'text-gray-500',
      render: (b) => b.address || '—',
    },
    {
      id: 'phone',
      mobileRole: 'line',
      header: 'Tel',
      widthClass: 'w-[16%]',
      sortKey: 'phone',
      cellClassName: 'text-gray-500',
      render: (b) => b.phone || '—',
    },
    {
      id: 'group_name',
      mobileRole: 'line',
      header: 'Grupa',
      widthClass: 'w-[16%]',
      align: 'center',
      sortKey: 'group_name',
      render: (b) => <GroupNameCell value={b.group_name} color={b.group_color} groupId={b.group} />,
    },
    {
      id: 'bo_enrolled',
      hideOnMobile: true,
      header: 'BO',
      widthClass: 'w-[6%]',
      align: 'center',
      sortKey: 'bo_enrolled',
      cellClassName: 'text-xs font-bold',
      render: (b) => <span className={b.bo_enrolled ? 'text-green-600' : 'text-slate-600'}>{b.bo_enrolled ? 'TAK' : 'NIE'}</span>,
    },
    {
      id: 'status',
      mobileRole: 'badge',
      header: 'Status',
      widthClass: 'w-[12%]',
      sortKey: 'status',
      render: (b) => <StatusBadge status={b.status} colorClass={beneficiaryStatusColor(b.status)} />,
    },
  ];
  if (canManage) {
    columns.push({
      id: 'actions',
      header: '',
      widthClass: 'w-12',
      cellClassName: 'px-1 py-3',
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
