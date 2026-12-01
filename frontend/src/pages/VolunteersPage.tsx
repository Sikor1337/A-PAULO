import { useState } from 'react';
import PageHeader from '@/components/layout/PageHeader';
import PageShell from '@/components/layout/PageShell';
import DataTable from '@/components/ui/DataTable';
import DetailFieldList from '@/components/ui/DetailFieldList';
import Drawer from '@/components/ui/Drawer';
import StatusBadge from '@/components/ui/StatusBadge';
import { volunteerStatusColor } from '@/lib/statusColors';
import FilterBar from '@/components/ui/FilterBar';
import { useVolunteers } from '@/hooks/useVolunteers';
import { useGroupList } from '@/hooks/useGroups';
import { useColumnVisibility } from '@/hooks/useColumnVisibility';
import { useTableControls } from '@/hooks/useTableControls';
import { useHasPermission } from '@/hooks/usePermissions';
import { useUrlFilters } from '@/hooks/useUrlFilters';
import { buildVolunteerColumns } from '@/features/volunteers/volunteerColumns';
import { volunteerDetailFields } from '@/features/volunteers/volunteerDetail';
import VolunteerFormModal from '@/features/volunteers/VolunteerFormModal';
import { HistoryPanel } from '@/features/audit/HistoryButton';
import CsvImportModal from '@/features/imports/CsvImportModal';
import { exportRowsToCsv } from '@/lib/csv';
import type { Volunteer } from '@/types';

const FILTER_DEFAULTS = { group: '', status: '' };
const STATUS_SEGMENTS = [
  { value: '', label: 'Wszyscy' },
  { value: 'Nowy', label: 'Nowi' },
  { value: 'Aktywny', label: 'Aktywni' },
  { value: 'Były', label: 'Byli' },
];
const FILTER_OPTIONS = { allowed: { status: ['Nowy', 'Aktywny', 'Były'] } } as const;

const VolunteersPage: React.FC = () => {
  const { hasPermission: canManage } = useHasPermission('CAN_MANAGE_VOLUNTEERS');
  const [editing, setEditing] = useState<Volunteer | null>(null);
  const [detailsId, setDetailsId] = useState<number | null>(null);
  const [isAdding, setIsAdding] = useState(false);
  const [isImporting, setIsImporting] = useState(false);
  const { values: filters, setValue, clear } = useUrlFilters(FILTER_DEFAULTS, FILTER_OPTIONS);

  const closeForm = () => {
    setEditing(null);
    setIsAdding(false);
  };
  const { data, isLoading, save, remove } = useVolunteers({ onSaved: closeForm });
  const { data: groups } = useGroupList();
  const details = data?.find((v) => v.id === detailsId) ?? null;

  const { search, setSearch, toggleSort, sortIcon, rows } = useTableControls(data, {
    searchFields: ['full_name', 'email', 'phone', 'functions', 'status'],
    initialSort: 'full_name',
    filterPredicate: (v) => {
      const assignedGroups = typeof v.assigned_groups === 'string' ? v.assigned_groups : '';
      if (filters.group && !(v.led_group === filters.group || assignedGroups.split(', ').includes(filters.group))) return false;
      if (filters.status && v.status !== filters.status) return false;
      return true;
    },
  });

  const allColumns = buildVolunteerColumns({
    onEdit: setEditing,
    onDelete: remove.mutate,
    canManage,
  });
  const { visibleColumns: columns, options: columnOptions, toggle: toggleColumn } = useColumnVisibility('volunteers', allColumns);

  const exportVolunteers = () => {
    exportRowsToCsv(
      'wolontariusze.csv',
      [
        { header: 'Imię i nazwisko', value: (v) => v.full_name },
        { header: 'Email', value: (v) => v.email },
        { header: 'Telefon', value: (v) => v.phone },
        { header: 'Grupa', value: (v) => [v.assigned_groups, v.led_group].filter(Boolean).join(', ') },
        { header: 'Funkcje', value: (v) => v.functions?.join(', ') },
        { header: 'Status', value: (v) => v.status },
        { header: 'Data przystąpienia', value: (v) => v.join_date ?? '' },
      ],
      rows,
    );
  };

  const statusLabel = STATUS_SEGMENTS.find((segment) => segment.value === filters.status)?.label;
  const chips = [
    filters.status !== '' && {
      key: 'status',
      label: `Status: ${statusLabel ?? filters.status}`,
      onRemove: () => setValue('status', ''),
    },
    filters.group !== '' && { key: 'group', label: `Grupa: ${filters.group}`, onRemove: () => setValue('group', '') },
  ].filter((chip): chip is { key: string; label: string; onRemove: () => void } => chip !== false);

  const filterSelectClass = 'h-10 w-full rounded-lg border border-slate-300 bg-white px-3 text-sm';

  return (
    <PageShell>
      <PageHeader
        title="Wolontariusze"
        primaryAction={{ label: '+ Dodaj', onClick: () => setIsAdding(true), hidden: !canManage }}
        moreActions={[
          { key: 'export', label: 'Eksport CSV', onSelect: exportVolunteers },
          { key: 'import', label: 'Import CSV', onSelect: () => setIsImporting(true), hidden: !canManage },
        ]}
      />

      <FilterBar
        search={{ value: search, onChange: setSearch, placeholder: 'Szukaj po nazwisku, emailu, telefonie...' }}
        columns={{ options: columnOptions, onToggle: toggleColumn }}
        chips={chips}
        onClearAll={clear}
      >
        <label className="block text-sm font-medium text-slate-700">
          Status
          <select value={filters.status} onChange={(e) => setValue('status', e.target.value)} className={filterSelectClass}>
            {STATUS_SEGMENTS.map((segment) => (
              <option key={segment.value} value={segment.value}>
                {segment.label}
              </option>
            ))}
          </select>
        </label>
        <label className="block text-sm font-medium text-slate-700">
          Grupa
          <select value={filters.group} onChange={(e) => setValue('group', e.target.value)} className={filterSelectClass}>
            <option value="">Wszystkie grupy</option>
            {groups?.map((g) => (
              <option key={g.id} value={g.name}>
                {g.name}
              </option>
            ))}
          </select>
        </label>
      </FilterBar>

      <DataTable
        columns={columns}
        rows={rows}
        isLoading={isLoading}
        getRowKey={(v) => v.id}
        toggleSort={toggleSort}
        sortIcon={sortIcon}
        onRowClick={(v) => setDetailsId(v.id)}
      />

      {details && (
        <Drawer
          title={details.full_name}
          onClose={() => setDetailsId(null)}
          meta={<StatusBadge status={details.status} colorClass={volunteerStatusColor(details.status)} />}
          tabs={[
            {
              key: 'details',
              label: 'Szczegóły',
              content: <DetailFieldList fields={volunteerDetailFields(details).filter((f) => f.label !== 'Status')} />,
            },
            {
              key: 'history',
              label: 'Historia',
              content: <HistoryPanel path={`v1/volunteers/${details.id}/audit`} isOpen />,
            },
          ]}
          actions={
            canManage && (
              <button
                type="button"
                onClick={() => setEditing(details)}
                className="min-h-10 rounded-lg bg-indigo-600 px-4 text-sm font-semibold text-white hover:bg-indigo-700"
              >
                Edytuj
              </button>
            )
          }
        />
      )}

      {canManage && (editing || isAdding) && (
        <VolunteerFormModal volunteer={editing} onClose={closeForm} onSave={save.mutate} isPending={save.isPending} />
      )}

      {canManage && isImporting && (
        <CsvImportModal entity="volunteers" entityLabel="wolontariuszy" onClose={() => setIsImporting(false)} />
      )}
    </PageShell>
  );
};

export default VolunteersPage;
