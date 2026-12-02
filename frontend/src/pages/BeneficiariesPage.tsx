import { useState } from 'react';
import PageHeader, { PageActions } from '@/components/layout/PageHeader';
import PageShell from '@/components/layout/PageShell';
import DataTable from '@/components/ui/DataTable';
import FilterBar from '@/components/ui/FilterBar';
import { useBeneficiaries } from '@/hooks/useBeneficiaries';
import { useGroupList } from '@/hooks/useGroups';
import { useColumnVisibility } from '@/hooks/useColumnVisibility';
import { useTableControls } from '@/hooks/useTableControls';
import { useHasPermission } from '@/hooks/usePermissions';
import { useUrlFilters } from '@/hooks/useUrlFilters';
import { compareById, compareByStatusThenName } from '@/features/beneficiaries/beneficiarySort';
import { buildBeneficiaryColumns } from '@/features/beneficiaries/beneficiaryColumns';
import BeneficiaryDrawer from '@/features/beneficiaries/BeneficiaryDrawer';
import BeneficiaryFormPanel from '@/features/beneficiaries/BeneficiaryFormPanel';
import CsvImportModal from '@/features/imports/CsvImportModal';
import { exportRowsToCsv } from '@/lib/csv';
import type { Beneficiary } from '@/types';

const FILTER_DEFAULTS = { group: '', bo: '', status: 'wszyscy' };
const FILTER_OPTIONS = {
  allowed: { bo: ['yes', 'no'], status: ['obecni', 'pozostali', 'wszyscy'] },
  validate: { group: (value: string) => /^\d+$/.test(value) },
} as const;

const STATUS_SEGMENTS = [
  { value: 'wszyscy', label: 'Wszyscy' },
  { value: 'obecni', label: 'Obecni' },
  { value: 'pozostali', label: 'Pozostali' },
];

const BeneficiariesPage: React.FC = () => {
  const { hasPermission: canManage } = useHasPermission('CAN_MANAGE_BENEFICIARIES');
  const [editing, setEditing] = useState<Beneficiary | null>(null);
  const [detailsId, setDetailsId] = useState<number | null>(null);
  const [isAdding, setIsAdding] = useState(false);
  const [isImporting, setIsImporting] = useState(false);
  const { values: filters, setValue, clear } = useUrlFilters(FILTER_DEFAULTS, FILTER_OPTIONS);

  const closeForm = () => {
    setEditing(null);
    setIsAdding(false);
  };
  // After a successful save the details drawer closes too; cancelling the form still returns to it.
  const { data, isLoading, save, remove } = useBeneficiaries({
    onSaved: () => {
      closeForm();
      setDetailsId(null);
    },
  });
  const { data: groups } = useGroupList();
  const details = data?.find((b) => b.id === detailsId) ?? null;

  const { search, setSearch, toggleSort, sortIcon, rows } = useTableControls(data, {
    searchFields: ['full_name', 'address', 'phone', 'status'],
    initialSort: 'status',
    comparators: {
      status: compareByStatusThenName,
      id: compareById,
      bo_enrolled: (a, b) => (a.bo_enrolled ? 1 : 0) - (b.bo_enrolled ? 1 : 0),
    },
    filterPredicate: (b) => {
      if (filters.group !== '' && b.group !== Number(filters.group)) return false;
      if (filters.bo === 'yes' && b.bo_enrolled !== true) return false;
      if (filters.bo === 'no' && b.bo_enrolled) return false;
      if (filters.status === 'obecni' && b.status !== 'OBECNY') return false;
      if (filters.status === 'pozostali' && b.status === 'OBECNY') return false;
      return true;
    },
  });

  const allColumns = buildBeneficiaryColumns({
    onEdit: setEditing,
    onDelete: remove.mutate,
    canManage,
  });
  const { visibleColumns: columns, options: columnOptions, toggle: toggleColumn } = useColumnVisibility('beneficiaries', allColumns);

  const exportBeneficiaries = () => {
    exportRowsToCsv(
      'podopieczni.csv',
      [
        { header: 'Nr', value: (b) => b.id },
        { header: 'Imię i nazwisko', value: (b) => b.full_name },
        { header: 'Adres', value: (b) => b.address },
        { header: 'Telefon', value: (b) => b.phone },
        { header: 'Telefon do rodziny', value: (b) => b.family_phone },
        { header: 'Grupa', value: (b) => b.group_name },
        { header: 'BO', value: (b) => (b.bo_enrolled ? 'TAK' : 'NIE') },
        { header: 'Status', value: (b) => b.status },
      ],
      rows,
    );
  };

  const groupName = groups?.find((g) => String(g.id) === filters.group)?.name ?? `#${filters.group}`;
  const statusLabel = STATUS_SEGMENTS.find((segment) => segment.value === filters.status)?.label;
  const chips = [
    filters.status !== FILTER_DEFAULTS.status && {
      key: 'status',
      label: `Status: ${statusLabel ?? filters.status}`,
      onRemove: () => setValue('status', FILTER_DEFAULTS.status),
    },
    filters.group !== '' && { key: 'group', label: `Grupa: ${groupName}`, onRemove: () => setValue('group', '') },
    filters.bo !== '' && {
      key: 'bo',
      label: `BO: ${filters.bo === 'yes' ? 'TAK' : 'NIE'}`,
      onRemove: () => setValue('bo', ''),
    },
  ].filter((chip): chip is { key: string; label: string; onRemove: () => void } => chip !== false);

  const filterSelectClass = 'h-10 w-full rounded-lg border border-slate-300 bg-white px-3 text-sm';

  return (
    <PageShell>
      <PageHeader title="Podopieczni" />

      <FilterBar
        actions={
          <PageActions
            primaryAction={{ label: '+ Dodaj', onClick: () => setIsAdding(true) }}
            moreActions={[
              { key: 'export', label: 'Eksport CSV', onSelect: exportBeneficiaries, hidden: !canManage },
              { key: 'import', label: 'Import CSV', onSelect: () => setIsImporting(true), hidden: !canManage },
            ]}
          />
        }
        search={{ value: search, onChange: setSearch, placeholder: 'Szukaj po nazwisku, adresie, telefonie...' }}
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
              <option key={g.id} value={g.id}>
                {g.name}
              </option>
            ))}
          </select>
        </label>
        <label className="block text-sm font-medium text-slate-700">
          BO
          <select value={filters.bo} onChange={(e) => setValue('bo', e.target.value)} className={filterSelectClass}>
            <option value="">BO: Wszystkie</option>
            <option value="yes">BO: TAK</option>
            <option value="no">BO: NIE</option>
          </select>
        </label>
      </FilterBar>

      <DataTable
        columns={columns}
        rows={rows}
        isLoading={isLoading}
        getRowKey={(b) => b.id}
        toggleSort={toggleSort}
        sortIcon={sortIcon}
        onRowClick={(b) => setDetailsId(b.id)}
      />

      {/* The edit panel takes the drawer's place; cancelling returns to the details, saving closes both. */}
      {details && !editing && (
        <BeneficiaryDrawer
          beneficiary={details}
          onClose={() => setDetailsId(null)}
          onEdit={canManage ? setEditing : undefined}
        />
      )}

      {canManage && (editing || isAdding) && (
        <BeneficiaryFormPanel beneficiary={editing} onClose={closeForm} onSave={save.mutate} isPending={save.isPending} />
      )}

      {canManage && isImporting && (
        <CsvImportModal entity="beneficiaries" entityLabel="podopiecznych" onClose={() => setIsImporting(false)} />
      )}
    </PageShell>
  );
};

export default BeneficiariesPage;
