import type { Column } from '@/components/ui/DataTable';
import RowActionsMenu from '@/components/ui/RowActionsMenu';
import GroupNameCell from '@/components/ui/GroupNameCell';
import StatusBadge from '@/components/ui/StatusBadge';
import { appDialog } from '@/lib/appDialog';
import { volunteerStatusColor } from '@/lib/statusColors';
import type { Volunteer } from '@/types';

interface Handlers {
  onEdit: (v: Volunteer) => void;
  onDelete: (id: number) => void;
  canManage: boolean;
}

const splitGroups = (groups: unknown) =>
  (typeof groups === 'string' ? groups : '')
    .split(',')
    .map((group) => group.trim())
    .filter(Boolean);

const uniqueGroups = (v: Volunteer) =>
  Array.from(new Set([...splitGroups(v.assigned_groups), v.led_group].filter((group): group is string => Boolean(group))));

const renderFunctionList = (functions: string[]) => {
  if (functions.length === 0) return <span className="text-slate-600">—</span>;

  return (
    <div className="flex flex-col gap-1">
      {functions.map((label) => (
        <span
          key={label}
          className="bg-gray-100 text-gray-700 text-xs px-2 py-0.5 rounded font-semibold leading-snug"
          title={label}
        >
          {label}
        </span>
      ))}
    </div>
  );
};

const renderBeneficiaries = (v: Volunteer) => {
  const names = v.assigned_beneficiaries ?? [];
  if (names.length > 0) {
    return (
      <div className="flex flex-col gap-1">
        {names.map((name) => (
          <span key={name} className="text-xs font-medium text-gray-700">
            {name}
          </span>
        ))}
      </div>
    );
  }
  if (v.readiness === 'GOTOWY') {
    return <span className="rounded bg-green-100 px-2 py-0.5 text-xs font-semibold text-green-700">Gotowy na podopiecznego</span>;
  }
  if (v.readiness === 'NIE_CHCE') {
    return <span className="rounded bg-red-100 px-2 py-0.5 text-xs font-semibold text-red-700">Nie chce podopiecznego</span>;
  }
  return <span className="text-slate-600">—</span>;
};

export function buildVolunteerColumns({ onEdit, onDelete, canManage }: Handlers): Column<Volunteer>[] {
  const columns: Column<Volunteer>[] = [
    {
      id: 'full_name',
      mobileRole: 'title',
      header: 'Imię i nazwisko',
      widthClass: 'w-[17%]',
      sortKey: 'full_name',
      cellClassName: 'font-medium text-indigo-700',
      render: (v) => v.full_name,
    },
    {
      id: 'email',
      mobileRole: 'line',
      header: 'Email',
      widthClass: 'w-[17%]',
      sortKey: 'email',
      cellClassName: 'text-gray-500',
      render: (v) => v.email || '—',
    },
    {
      id: 'phone',
      mobileRole: 'line',
      header: 'Tel',
      widthClass: 'w-[11%]',
      sortKey: 'phone',
      cellClassName: 'text-gray-500',
      render: (v) => v.phone || '—',
    },
    {
      id: 'assigned_groups',
      mobileRole: 'line',
      header: 'Grupa',
      widthClass: 'w-[12%]',
      align: 'center',
      sortKey: 'assigned_groups',
      render: (v) => <GroupNameCell value={uniqueGroups(v)} />,
    },
    {
      id: 'beneficiaries',
      mobileRole: 'line',
      header: 'Podopieczny',
      widthClass: 'w-[13%]',
      render: renderBeneficiaries,
    },
    {
      id: 'functions',
      hideOnMobile: true,
      header: 'Funkcje',
      widthClass: 'w-[20%]',
      sortKey: 'functions',
      render: (v) => renderFunctionList(v.functions ?? []),
    },
    {
      id: 'status',
      mobileRole: 'badge',
      header: 'Status',
      widthClass: 'w-[10%]',
      sortKey: 'status',
      render: (v) => <StatusBadge status={v.status} colorClass={volunteerStatusColor(v.status)} />,
    },
  ];
  if (canManage) {
    columns.push({
      id: 'actions',
      header: '',
      widthClass: 'w-12',
      cellClassName: 'px-1 py-3',
      align: 'center',
      render: (v) => (
        <RowActionsMenu
          history={{ path: `v1/volunteers/${v.id}/audit`, entityName: v.full_name }}
          actions={[
            { key: 'edit', label: 'Edytuj', onSelect: () => onEdit(v) },
            {
              key: 'delete',
              label: 'Usuń',
              tone: 'danger',
              hidden: v.status === 'Były',
              onSelect: async () => {
                if (await appDialog.confirm('Usunąć tego wolontariusza?', { title: 'Usuwanie wolontariusza', confirmLabel: 'Usuń', tone: 'error' })) onDelete(v.id);
              },
            },
          ]}
        />
      ),
    });
  }
  return columns;
}
