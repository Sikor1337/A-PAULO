import { useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import PageHeader from '@/components/layout/PageHeader';
import PageShell from '@/components/layout/PageShell';
import { useGroups, useGroupDetail } from '@/hooks/useGroups';
import { useVolunteers } from '@/hooks/useVolunteers';
import { useBeneficiaries } from '@/hooks/useBeneficiaries';
import { useHasPermission } from '@/hooks/usePermissions';
import { useUnsavedChanges } from '@/hooks/useUnsavedChanges';
import VolunteerDrawer from '@/features/volunteers/VolunteerDrawer';
import VolunteerFormPanel from '@/features/volunteers/VolunteerFormPanel';
import BeneficiaryDrawer from '@/features/beneficiaries/BeneficiaryDrawer';
import BeneficiaryFormPanel from '@/features/beneficiaries/BeneficiaryFormPanel';
import GroupColorDot from '@/components/ui/GroupColorDot';
import RowActionsMenu from '@/components/ui/RowActionsMenu';
import { appDialog } from '@/lib/appDialog';
import { GROUP_COLOR_PALETTE } from '@/lib/groupColors';
import { buildRowsFromDetail, emptyVolunteer } from '@/features/groups/groupFormTypes';
import type { BeneficiaryRow, VolunteerEntry } from '@/features/groups/groupFormTypes';
import GroupAssignments from '@/features/groups/GroupAssignments';
import GroupBoMatrix from '@/features/groups/GroupBoMatrix';
import GroupEditBar from '@/features/groups/GroupEditBar';
import GroupList from '@/features/groups/GroupList';
import type { Volunteer, Beneficiary, AssignmentInput } from '@/types';

type GroupTab = 'assignments' | 'bo';

const GroupsPage: React.FC = () => {
  const { hasPermission: canManageGroups } = useHasPermission('CAN_MANAGE_PI_GROUPS');
  const { hasPermission: canManageBeneficiaries } = useHasPermission('CAN_MANAGE_BENEFICIARIES');
  const { hasPermission: canManageVolunteers } = useHasPermission('CAN_MANAGE_VOLUNTEERS');
  const { hasPermission: canViewAttachments } = useHasPermission('CAN_VIEW_ATTACHMENTS');
  const [searchParams] = useSearchParams();
  const groupParam = Number(searchParams.get('group')) || null;
  const [selectedGroupId, setSelectedGroupId] = useState<number | null>(groupParam);
  const [prevGroupParam, setPrevGroupParam] = useState(groupParam);
  const [previousGroupId, setPreviousGroupId] = useState<number | null>(null);
  const [activeTab, setActiveTab] = useState<GroupTab>('assignments');
  const [isEditing, setIsEditing] = useState(false);
  const [formDirty, setFormDirty] = useState(false);
  const [showListOnMobile, setShowListOnMobile] = useState(false);

  const [detailBeneficiary, setDetailBeneficiary] = useState<Beneficiary | null>(null);
  const [detailVolunteer, setDetailVolunteer] = useState<Volunteer | null>(null);
  const [editingBeneficiary, setEditingBeneficiary] = useState<Beneficiary | null>(null);
  const [editingVolunteer, setEditingVolunteer] = useState<Volunteer | null>(null);

  const [benRows, setBenRows] = useState<BeneficiaryRow[]>([]);
  const [formName, setFormName] = useState('');
  const [formLeader, setFormLeader] = useState<number | ''>('');
  const [formColor, setFormColor] = useState('');

  const { groups, saveGroup, deleteGroup } = useGroups();
  const { data: volunteers, save: saveVolunteer } = useVolunteers({
    onSaved: () => {
      setEditingVolunteer(null);
      setDetailVolunteer(null);
    },
  });
  const { data: beneficiaries, save: saveBeneficiary } = useBeneficiaries({
    onSaved: () => {
      setEditingBeneficiary(null);
      setDetailBeneficiary(null);
    },
  });
  const { data: groupDetail } = useGroupDetail(selectedGroupId);
  const confirmDiscard = useUnsavedChanges(formDirty && !saveGroup.isPending);

  const isNewGroup = selectedGroupId === null;

  // Follow ?group=<id> when a group link is clicked while already on this page (e.g. from a drawer)
  if (groupParam !== prevGroupParam) {
    setPrevGroupParam(groupParam);
    if (groupParam !== null && groupParam !== selectedGroupId) {
      setSelectedGroupId(groupParam);
      setDetailBeneficiary(null);
      setDetailVolunteer(null);
      setShowListOnMobile(false);
    }
  }

  // Auto-select first group on initial load (the condition turns false once set)
  if (groups?.length && selectedGroupId === null && previousGroupId === null) {
    setSelectedGroupId(groups[0].id);
  }

  // Exit edit mode when switching groups — adjust state during render on change
  const [prevSelectedGroupId, setPrevSelectedGroupId] = useState(selectedGroupId);
  if (selectedGroupId !== prevSelectedGroupId) {
    setPrevSelectedGroupId(selectedGroupId);
    setIsEditing(false);
    setFormDirty(false);
    setActiveTab('assignments');
  }

  // Populate form from groupDetail when a new detail loads
  const [prevGroupDetail, setPrevGroupDetail] = useState(groupDetail);
  if (groupDetail && groupDetail !== prevGroupDetail) {
    setPrevGroupDetail(groupDetail);
    setFormName(groupDetail.name);
    setFormLeader(groupDetail.leader || '');
    setFormColor(groupDetail.color ?? '');
    setBenRows(buildRowsFromDetail(groupDetail));
    setFormDirty(false);
  }

  // Clear form when switching into "new group" mode
  const [prevIsNewGroup, setPrevIsNewGroup] = useState(isNewGroup);
  if (isNewGroup !== prevIsNewGroup) {
    setPrevIsNewGroup(isNewGroup);
    if (isNewGroup) {
      setFormName('');
      setFormLeader('');
      setFormColor('');
      setBenRows([]);
      setFormDirty(false);
    }
  }

  const startNewGroup = () => {
    setShowListOnMobile(false);
    setPreviousGroupId(selectedGroupId);
    setActiveTab('assignments');
    setIsEditing(false);
    setSelectedGroupId(null);
  };

  const cancelNewGroup = async () => {
    if (!await confirmDiscard()) return;
    setActiveTab('assignments');
    setIsEditing(false);
    setSelectedGroupId(previousGroupId ?? groups?.[0]?.id ?? null);
    setPreviousGroupId(null);
    setFormDirty(false);
  };

  const enterEditMode = () => {
    if (groupDetail) {
      setFormName(groupDetail.name);
      setFormLeader(groupDetail.leader || '');
      setFormColor(groupDetail.color ?? '');
      setBenRows(buildRowsFromDetail(groupDetail));
    }
    setActiveTab('assignments');
    setIsEditing(true);
    setFormDirty(false);
  };

  const handleDeleteGroup = async () => {
    if (selectedGroupId === null) return;
    const name = groups?.find((g) => g.id === selectedGroupId)?.name ?? '';
    if (await appDialog.confirm(`Usunąć grupę „${name}"? Podopieczni zostaną odłączeni, a ich przypisania wolontariuszy usunięte.`, { title: 'Usuwanie grupy', confirmLabel: 'Usuń', tone: 'error' })) {
      deleteGroup.mutate(selectedGroupId, {
        onSuccess: () => {
          setPreviousGroupId(null);
          setIsEditing(false);
          setFormDirty(false);
          setActiveTab('assignments');
          setSelectedGroupId(groups?.find((g) => g.id !== selectedGroupId)?.id ?? null);
        },
      });
    }
  };

  const handleFormSubmit = (e: React.BaseSyntheticEvent) => {
    e.preventDefault();
    const assignments: AssignmentInput[] = benRows
      .filter((row) => row.beneficiaryId !== '')
      .map((row) => {
        const vols = row.volunteers
          .filter((v) => v.volunteerId !== '')
          .map((v) => ({ id: v.volunteerId as number, volunteer_info: v.volunteerInfo }));
        const mainVol = row.volunteers.find((v) => v.isMain && v.volunteerId !== '');
        const infoChanged = row.originalCurrentInfo !== null && row.currentInfo !== row.originalCurrentInfo;
        return {
          beneficiary: row.beneficiaryId as number,
          volunteers: vols,
          main_volunteer: mainVol ? (mainVol.volunteerId as number) : null,
          ...(infoChanged ? { current_info: row.currentInfo } : {}),
        };
      });
    saveGroup.mutate(
      { id: selectedGroupId, data: { name: formName, leader: formLeader || null, color: formColor || null, assignments } },
      {
        onSuccess: (saved) => {
          setPreviousGroupId(null);
          setIsEditing(false);
          setFormDirty(false);
          setActiveTab('assignments');
          if (saved?.id) setSelectedGroupId(saved.id);
        },
      },
    );
  };

  const addVolunteer = (benId: string) => {
    setFormDirty(true);
    setBenRows((prev) => prev.map((r) => (r.localId === benId ? { ...r, volunteers: [...r.volunteers, emptyVolunteer()] } : r)));
  };

  const removeVolunteer = (benId: string, volId: string) => {
    setFormDirty(true);
    setBenRows((prev) =>
      prev.map((r) =>
        r.localId === benId
          ? { ...r, volunteers: r.volunteers.length > 1 ? r.volunteers.filter((v) => v.localId !== volId) : r.volunteers }
          : r,
      ),
    );
  };

  const removeBenRow = (benId: string) => {
    setFormDirty(true);
    setBenRows((prev) => prev.filter((r) => r.localId !== benId));
  };

  const updateCurrentInfo = (benId: string, value: string) => {
    setFormDirty(true);
    setBenRows((prev) => prev.map((r) => (r.localId === benId ? { ...r, currentInfo: value } : r)));
  };

  const updateVolunteer = (benId: string, volId: string, patch: Partial<VolunteerEntry>) => {
    setFormDirty(true);
    setBenRows((prev) =>
      prev.map((r) =>
        r.localId === benId ? { ...r, volunteers: r.volunteers.map((v) => (v.localId === volId ? { ...v, ...patch } : v)) } : r,
      ),
    );
  };

  const toggleMain = (benId: string, volId: string) => {
    setFormDirty(true);
    setBenRows((prev) =>
      prev.map((r) => {
        if (r.localId !== benId) return r;
        const nowMain = !r.volunteers.find((v) => v.localId === volId)?.isMain;
        return { ...r, volunteers: r.volunteers.map((v) => ({ ...v, isMain: v.localId === volId ? nowMain : false })) };
      }),
    );
  };

  const selectGroup = async (id: number) => {
    if (id === selectedGroupId) {
      setShowListOnMobile(false);
      return;
    }
    if (!await confirmDiscard()) return;
    setShowListOnMobile(false);
    setSelectedGroupId(id);
  };

  const showAllGroups = async () => {
    if (!await confirmDiscard()) return;
    setIsEditing(false);
    setFormDirty(false);
    setShowListOnMobile(true);
  };

  const showForm = isNewGroup || isEditing;
  // While editing/creating, the bar follows the colour currently chosen in the form.
  const headerColor = showForm ? formColor || null : (groupDetail?.color ?? null);
  const hasSelection = !isNewGroup || showForm;

  const cancelEdit = isNewGroup
    ? cancelNewGroup
    : async () => {
        if (!await confirmDiscard()) return;
        setIsEditing(false);
        setActiveTab('assignments');
        setFormDirty(false);
      };

  const assignmentsProps = {
    isEditing: showForm,
    groupDetail,
    selectedGroupId,
    beneficiaries,
    volunteers,
    benRows,
    setBenRows,
    setFormDirty,
    setDetailBeneficiary,
    setDetailVolunteer,
    addVolunteer,
    removeVolunteer,
    removeBenRow,
    updateCurrentInfo,
    updateVolunteer,
    toggleMain,
  };

  const labelClass = 'mb-1.5 ml-1 block text-xs font-semibold uppercase text-slate-600';

  return (
    <PageShell>
      <PageHeader title="Grupy" />

      <div className="flex flex-col gap-4 lg:flex-row">
        <GroupList
          groups={groups ?? []}
          selectedId={selectedGroupId}
          onSelect={selectGroup}
          onNew={canManageGroups && !isNewGroup ? startNewGroup : undefined}
          hiddenOnMobile={hasSelection && !showListOnMobile}
        />

        <form
          onSubmit={handleFormSubmit}
          onChange={() => showForm && setFormDirty(true)}
          className={`${hasSelection && !showListOnMobile ? 'flex' : 'hidden lg:flex'} min-w-0 flex-1 flex-col overflow-hidden rounded-xl border border-slate-200 bg-white`}
        >
          <div
            data-testid="group-color-bar"
            aria-hidden="true"
            className={`h-1 shrink-0 ${headerColor ? '' : 'bg-slate-100'}`}
            style={headerColor ? { backgroundColor: headerColor } : undefined}
          />

          {/* One compact row: name + leader on the left, view tabs and the menu on the right. */}
          <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2 px-4 pt-3 sm:px-6">
            <div className="flex min-w-0 flex-wrap items-center gap-x-3 gap-y-1">
              <button
                type="button"
                onClick={showAllGroups}
                className="min-h-10 rounded-lg px-2 text-sm font-semibold text-indigo-700 hover:bg-indigo-50 lg:hidden"
              >
                Wszystkie grupy
              </button>
              <h2 className="flex min-w-0 items-center gap-2 text-lg font-semibold text-slate-900">
                <GroupColorDot color={headerColor} />
                <span className="truncate">{isNewGroup ? 'Nowa grupa' : (groupDetail?.name ?? '')}</span>
              </h2>
              {!isNewGroup && groupDetail && (
                <p className="text-sm text-slate-600">Przewodnik: {groupDetail.leader_name || '—'}</p>
              )}
            </div>
            <div className="flex items-center gap-2">
              {!isNewGroup && !isEditing && (
                <div role="tablist" aria-label="Widok grupy" className="inline-flex gap-1 rounded-xl bg-slate-100 p-1">
                  {([
                    ['assignments', 'Przypisania'],
                    ...(canViewAttachments ? ([['bo', 'Karty BO']] as const) : []),
                  ] as const).map(([key, label]) => (
                    <button
                      key={key}
                      type="button"
                      role="tab"
                      aria-selected={activeTab === key}
                      onClick={() => setActiveTab(key)}
                      className={`inline-flex min-h-9 items-center gap-2 rounded-lg px-3 text-sm font-medium ${
                        activeTab === key ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-600 hover:text-slate-900'
                      }`}
                    >
                      {label}
                      {key === 'assignments' && typeof groupDetail?.volunteer_count === 'number' && (
                        <span className="rounded-full bg-indigo-50 px-2 text-xs font-semibold text-indigo-700">
                          {groupDetail.volunteer_count}
                        </span>
                      )}
                    </button>
                  ))}
                </div>
              )}
              {!showForm && selectedGroupId !== null && (
                <RowActionsMenu
                  actions={[
                    { key: 'edit', label: 'Edytuj grupę', hidden: !canManageGroups, onSelect: enterEditMode },
                  ]}
                  history={{ path: `v1/groups/${selectedGroupId}/audit`, entityName: `Grupa: ${groupDetail?.name ?? ''}` }}
                  label="Więcej o grupie"
                  triggerClassName="inline-flex h-10 w-10 items-center justify-center rounded-lg border border-slate-300 bg-white text-slate-700 hover:bg-slate-50"
                />
              )}
            </div>
          </div>

          {showForm && (
            <div className="px-4 pt-3 sm:px-6">
              <GroupEditBar
                isEditing={isEditing}
                isNew={isNewGroup}
                isDirty={formDirty}
                isPending={saveGroup.isPending}
                canManage={canManageGroups}
                onCancel={cancelEdit}
              />
            </div>
          )}

          {showForm ? (
            <div className="flex-1 overflow-y-auto p-4 sm:p-6">
              <div className="mb-6 grid grid-cols-1 gap-4 sm:grid-cols-2 sm:gap-6">
                <div>
                  <label className={labelClass}>Nazwa Grupy</label>
                  <input
                    value={formName}
                    onChange={(e) => setFormName(e.target.value)}
                    required
                    placeholder="np. GRUPA A"
                    className="h-10 w-full rounded-lg border border-slate-300 px-4 text-sm font-semibold outline-none focus:border-indigo-500"
                  />
                </div>
                <div>
                  <label className={labelClass}>Przewodnik</label>
                  <select
                    value={formLeader}
                    onChange={(e) => setFormLeader(Number(e.target.value))}
                    className="h-10 w-full rounded-lg border border-slate-300 bg-white px-4 text-sm font-semibold outline-none focus:border-indigo-500"
                  >
                    <option value="">— Wybierz —</option>
                    {volunteers?.map((v) => (
                      <option key={v.id} value={v.id}>
                        {v.full_name}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="mb-6">
                <p className={labelClass}>Kolor grupy</p>
                <div className="flex flex-wrap items-center gap-2" role="radiogroup" aria-label="Kolor grupy">
                  <button
                    type="button"
                    role="radio"
                    aria-checked={formColor === ''}
                    onClick={() => {
                      setFormColor('');
                      setFormDirty(true);
                    }}
                    className={`h-8 rounded-full border px-3 text-xs font-semibold ${formColor === '' ? 'border-indigo-500 text-indigo-700' : 'border-slate-300 text-slate-600'}`}
                  >
                    Brak
                  </button>
                  {GROUP_COLOR_PALETTE.map((color) => (
                    <button
                      key={color}
                      type="button"
                      role="radio"
                      aria-checked={formColor === color}
                      aria-label={`Kolor ${color}`}
                      onClick={() => {
                        setFormColor(color);
                        setFormDirty(true);
                      }}
                      className={`h-8 w-8 rounded-full border-2 ${formColor === color ? 'border-gray-900 ring-2 ring-gray-400 ring-offset-1' : 'border-white'}`}
                      style={{ backgroundColor: color }}
                    />
                  ))}
                </div>
              </div>

              <GroupAssignments {...assignmentsProps} />

              {!isNewGroup && (
                <div className="mt-8 border-t border-slate-200 pt-4">
                  <button
                    type="button"
                    onClick={handleDeleteGroup}
                    disabled={deleteGroup.isPending}
                    className="min-h-10 rounded-lg px-4 text-sm font-semibold text-rose-700 hover:bg-rose-50 disabled:opacity-50"
                  >
                    Usuń grupę
                  </button>
                </div>
              )}
            </div>
          ) : activeTab === 'bo' && selectedGroupId !== null ? (
            <GroupBoMatrix
              groupId={selectedGroupId}
              groupDetail={groupDetail}
              beneficiaries={beneficiaries}
              volunteers={volunteers}
              setDetailBeneficiary={setDetailBeneficiary}
              setDetailVolunteer={setDetailVolunteer}
            />
          ) : (
            <div className="flex-1 overflow-y-auto px-4 pb-4 pt-3 sm:px-6">
              <GroupAssignments {...assignmentsProps} />
            </div>
          )}
        </form>
      </div>

      {detailBeneficiary && !editingBeneficiary && (
        <BeneficiaryDrawer
          beneficiary={detailBeneficiary}
          onClose={() => setDetailBeneficiary(null)}
          onEdit={canManageBeneficiaries ? setEditingBeneficiary : undefined}
        />
      )}
      {detailVolunteer && !editingVolunteer && (
        <VolunteerDrawer
          volunteer={detailVolunteer}
          onClose={() => setDetailVolunteer(null)}
          onEdit={canManageVolunteers ? setEditingVolunteer : undefined}
        />
      )}
      {canManageBeneficiaries && editingBeneficiary && (
        <BeneficiaryFormPanel
          beneficiary={editingBeneficiary}
          onClose={() => setEditingBeneficiary(null)}
          onSave={saveBeneficiary.mutate}
          isPending={saveBeneficiary.isPending}
        />
      )}
      {canManageVolunteers && editingVolunteer && (
        <VolunteerFormPanel
          volunteer={editingVolunteer}
          onClose={() => setEditingVolunteer(null)}
          onSave={saveVolunteer.mutate}
          isPending={saveVolunteer.isPending}
        />
      )}
    </PageShell>
  );
};

export default GroupsPage;
