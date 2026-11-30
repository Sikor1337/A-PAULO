import { useState } from 'react';
import PageHeader from '@/components/layout/PageHeader';
import PageShell from '@/components/layout/PageShell';
import FilterBar from '@/components/ui/FilterBar';
import { useUrlFilters } from '@/hooks/useUrlFilters';
import TaskFormModal from '@/features/tasks/TaskFormModal';
import { useDepartmentList } from '@/hooks/useDepartments';
import { useVolunteerList } from '@/hooks/useVolunteers';
import { useTaskActions, useTaskList } from '@/hooks/useTasks';
import { useHasPermission } from '@/hooks/usePermissions';
import { formatDate } from '@/lib/date';
import { appDialog } from '@/lib/appDialog';
import type { Task, TaskStatus } from '@/types';

const STATUS_OPTIONS: TaskStatus[] = ['DO_ZROBIENIA', 'W_TRAKCIE', 'ZROBIONE'];

const STATUS_STYLES: Record<TaskStatus, string> = {
  DO_ZROBIENIA: 'bg-blue-100 text-blue-700',
  W_TRAKCIE: 'bg-amber-100 text-amber-700',
  ZROBIONE: 'bg-emerald-100 text-emerald-700',
};

const statusLabel = (status: TaskStatus) => status.replace(/_/g, ' ');

const isNumeric = (value: string) => /^\d+$/.test(value);
const URL_DEFAULTS = { department: '', status: '', volunteer: '', event: '' };
const URL_OPTIONS = {
  allowed: { status: STATUS_OPTIONS },
  validate: { department: isNumeric, volunteer: isNumeric, event: isNumeric },
} as const;

const TasksPage: React.FC = () => {
  const { hasPermission: canManage } = useHasPermission('CAN_MANAGE_TASKS');
  const { values: filters, setValue, clear } = useUrlFilters(URL_DEFAULTS, URL_OPTIONS);
  const toId = (value: string): number | '' => (value === '' ? '' : Number(value));
  const filterDepartment = toId(filters.department);
  const filterEvent = toId(filters.event);
  const filterVolunteer = toId(filters.volunteer);
  const filterStatus = filters.status as '' | TaskStatus;
  const [editing, setEditing] = useState<Task | null>(null);
  const [isAdding, setIsAdding] = useState(false);
  const [newItemDrafts, setNewItemDrafts] = useState<Record<number, string>>({});

  const closeForm = () => {
    setEditing(null);
    setIsAdding(false);
  };
  const { data: departments } = useDepartmentList();
  const { data: volunteers } = useVolunteerList();
  const { data: tasks, isLoading } = useTaskList({
    departmentId: filterDepartment,
    eventId: filterEvent,
    status: filterStatus,
    volunteerId: filterVolunteer,
  });
  const { save, remove, addItem, updateItem, removeItem } = useTaskActions({ onSaved: closeForm });

  const submitNewItem = (task: Task) => {
    const label = (newItemDrafts[task.id] ?? '').trim();
    if (!label) return;
    addItem.mutate(
      { taskId: task.id, label },
      { onSuccess: () => setNewItemDrafts((current) => ({ ...current, [task.id]: '' })) },
    );
  };

  return (
    <PageShell>
      <PageHeader
        title="Zadania"
        primaryAction={{ label: '+ Dodaj zadanie', onClick: () => setIsAdding(true), hidden: !canManage }}
      />

      <FilterBar
        chips={[
          ...(filterDepartment !== ''
            ? [
                {
                  key: 'department',
                  label: `Dział: ${departments?.find((d) => d.id === filterDepartment)?.name ?? `#${filterDepartment}`}`,
                  onRemove: () => setValue('department', ''),
                },
              ]
            : []),
          ...(filterStatus !== ''
            ? [{ key: 'status', label: `Status: ${statusLabel(filterStatus)}`, onRemove: () => setValue('status', '') }]
            : []),
          ...(filterVolunteer !== ''
            ? [
                {
                  key: 'volunteer',
                  label: `Wolontariusz: ${volunteers?.find((v) => v.id === filterVolunteer)?.full_name ?? `#${filterVolunteer}`}`,
                  onRemove: () => setValue('volunteer', ''),
                },
              ]
            : []),
          ...(filterEvent !== ''
            ? [{ key: 'event', label: `Wydarzenie #${filterEvent}`, onRemove: () => setValue('event', '') }]
            : []),
        ]}
        onClearAll={clear}
      >
        <label className="block text-sm font-medium text-slate-700">
          Dział
          <select
            value={filterDepartment}
            onChange={(e) => setValue('department', e.target.value)}
            className="h-10 w-full rounded-lg border border-slate-300 bg-white px-3 text-sm"
          >
            <option value="">Wszystkie działy</option>
            {departments?.map((department) => (
              <option key={department.id} value={department.id}>
                {department.icon} {department.name}
              </option>
            ))}
          </select>
        </label>
        <label className="block text-sm font-medium text-slate-700">
          Status
          <select
            value={filterStatus}
            onChange={(e) => setValue('status', e.target.value)}
            className="h-10 w-full rounded-lg border border-slate-300 bg-white px-3 text-sm"
          >
            <option value="">Wszystkie statusy</option>
            {STATUS_OPTIONS.map((status) => (
              <option key={status} value={status}>
                {statusLabel(status)}
              </option>
            ))}
          </select>
        </label>
        <label className="block text-sm font-medium text-slate-700">
          Wolontariusz
          <select
            value={filterVolunteer}
            onChange={(e) => setValue('volunteer', e.target.value)}
            className="h-10 w-full rounded-lg border border-slate-300 bg-white px-3 text-sm"
          >
            <option value="">Wszyscy wolontariusze</option>
            {volunteers?.map((volunteer) => (
              <option key={volunteer.id} value={volunteer.id}>
                {volunteer.full_name}
              </option>
            ))}
          </select>
        </label>
      </FilterBar>

      {isLoading ? (
        <p className="rounded-lg border border-gray-200 p-8 text-center text-sm font-medium text-slate-600">Ładowanie...</p>
      ) : !tasks?.length ? (
        <p className="rounded-lg border border-gray-200 p-8 text-center text-sm font-medium text-slate-600">Brak zadań</p>
      ) : (
        <div className="space-y-3">
          {tasks.map((task) => {
            const progress = task.checklist_total
              ? Math.round((task.checklist_done / task.checklist_total) * 100)
              : null;
            return (
              <div key={task.id} className="rounded-lg border border-gray-200 p-4">
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div className="min-w-0">
                    <p className="font-bold text-gray-900">{task.title}</p>
                    <p className="mt-1 text-xs font-medium text-slate-600">
                      🗂️ {task.department_name ?? '—'}
                      {task.event_title && <> · 📅 {task.event_title}</>}
                      {task.due_date && <> · ⏰ termin: {formatDate(task.due_date)}</>}
                      {task.completed_at && <> · ✅ wykonano: {formatDate(task.completed_at)}</>}
                    </p>
                  </div>
                  <div className="flex items-center gap-2">
                    {canManage ? (
                      <select
                        value={task.status}
                        disabled={save.isPending}
                        onChange={(e) => save.mutate({ id: task.id, data: { status: e.target.value as TaskStatus } })}
                        className="h-9 rounded-lg border border-gray-200 bg-gray-50 px-2 text-xs font-bold text-gray-600 outline-none focus:border-indigo-500"
                      >
                        {STATUS_OPTIONS.map((status) => (
                          <option key={status} value={status}>
                            {statusLabel(status)}
                          </option>
                        ))}
                      </select>
                    ) : (
                      <span className={`rounded px-2 py-0.5 text-xs font-bold ${STATUS_STYLES[task.status]}`}>
                        {statusLabel(task.status)}
                      </span>
                    )}
                    {canManage && (
                      <>
                        <button
                          type="button"
                          onClick={() => setEditing(task)}
                          className="min-h-9 rounded-md bg-indigo-50 px-3 text-xs font-bold text-indigo-700 transition-colors hover:bg-indigo-100"
                        >
                          ✏️
                        </button>
                        <button
                          type="button"
                          disabled={remove.isPending}
                          onClick={async () => {
                            if (!await appDialog.confirm(`Usunąć zadanie „${task.title}”?`, { title: 'Usuwanie zadania', confirmLabel: 'Usuń', tone: 'error' })) return;
                            remove.mutate(task.id);
                          }}
                          className="min-h-9 rounded-md bg-rose-50 px-3 text-xs font-bold text-rose-700 transition-colors hover:bg-rose-100 disabled:opacity-50"
                        >
                          🗑️
                        </button>
                      </>
                    )}
                  </div>
                </div>

                {task.description && (
                  <p className="mt-2 whitespace-pre-wrap text-sm font-medium text-gray-700">{task.description}</p>
                )}

                {!!task.assignees.length && (
                  <div className="mt-2 flex flex-wrap gap-1">
                    {task.assignees.map((assignee) => (
                      <span key={assignee.volunteer_id} className="rounded bg-indigo-50 px-2 py-0.5 text-xs font-bold text-indigo-700">
                        🙋 {assignee.full_name}
                      </span>
                    ))}
                  </div>
                )}

                {progress !== null && (
                  <div className="mt-3">
                    <div className="mb-1 flex items-center justify-between text-xs font-bold text-gray-500">
                      <span>Postęp: {task.checklist_done}/{task.checklist_total}</span>
                      <span>{progress}%</span>
                    </div>
                    <div className="h-2 overflow-hidden rounded-full bg-gray-100">
                      <div className="h-full rounded-full bg-indigo-600 transition-all" style={{ width: `${progress}%` }} />
                    </div>
                  </div>
                )}

                {(task.checklist.length > 0 || canManage) && (
                  <div className="mt-3 space-y-1">
                    {task.checklist.map((item) => (
                      <div key={item.id} className="flex items-center gap-2 text-sm">
                        <input
                          type="checkbox"
                          checked={item.is_done}
                          disabled={!canManage || updateItem.isPending}
                          onChange={(e) =>
                            updateItem.mutate({ taskId: task.id, itemId: item.id, data: { is_done: e.target.checked } })
                          }
                        />
                        <span className={`flex-1 font-medium ${item.is_done ? 'text-slate-600 line-through' : 'text-gray-700'}`}>
                          {item.label}
                        </span>
                        {canManage ? (
                          <select
                            value={item.volunteer_id ?? ''}
                            disabled={updateItem.isPending}
                            onChange={(e) =>
                              updateItem.mutate({
                                taskId: task.id,
                                itemId: item.id,
                                data:
                                  e.target.value === ''
                                    ? { clear_volunteer: true }
                                    : { volunteer_id: Number(e.target.value) },
                              })
                            }
                            className="h-7 max-w-[160px] rounded border border-gray-200 bg-gray-50 px-1 text-xs font-bold text-gray-500 outline-none focus:border-indigo-500"
                            aria-label="Osoba odpowiedzialna za punkt"
                          >
                            <option value="">— nikt —</option>
                            {volunteers?.map((volunteer) => (
                              <option key={volunteer.id} value={volunteer.id}>
                                {volunteer.full_name}
                              </option>
                            ))}
                          </select>
                        ) : (
                          item.volunteer_name && (
                            <span className="rounded bg-indigo-50 px-1.5 py-0.5 text-xs font-bold text-indigo-700">
                              🙋 {item.volunteer_name}
                            </span>
                          )
                        )}
                        {item.done_at && <span className="text-xs font-medium text-slate-600">{formatDate(item.done_at)}</span>}
                        {canManage && (
                          <button
                            type="button"
                            onClick={() => removeItem.mutate({ taskId: task.id, itemId: item.id })}
                            className="px-1 text-gray-300 hover:text-rose-500"
                            aria-label="Usuń punkt"
                          >
                            &times;
                          </button>
                        )}
                      </div>
                    ))}
                    {canManage && (
                      <div className="flex gap-2 pt-1">
                        <input
                          type="text"
                          maxLength={300}
                          placeholder="Nowy punkt checklisty..."
                          value={newItemDrafts[task.id] ?? ''}
                          onChange={(e) => setNewItemDrafts((current) => ({ ...current, [task.id]: e.target.value }))}
                          onKeyDown={(e) => {
                            if (e.key === 'Enter') {
                              e.preventDefault();
                              submitNewItem(task);
                            }
                          }}
                          className="h-9 flex-1 rounded-lg border border-gray-200 bg-gray-50 px-3 text-sm font-medium outline-none focus:border-indigo-500 focus:bg-white"
                        />
                        <button
                          type="button"
                          disabled={addItem.isPending || !(newItemDrafts[task.id] ?? '').trim()}
                          onClick={() => submitNewItem(task)}
                          className="min-h-9 rounded-lg bg-indigo-600 px-3 text-xs font-bold text-white transition-all hover:opacity-90 disabled:bg-gray-100 disabled:text-gray-300"
                        >
                          Dodaj
                        </button>
                      </div>
                    )}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}

      {canManage && (editing || isAdding) && (
        <TaskFormModal
          task={editing}
          initialEventId={filterEvent === '' ? null : filterEvent}
          onClose={closeForm}
          onSave={save.mutate}
          isPending={save.isPending}
        />
      )}
    </PageShell>
  );
};

export default TasksPage;
