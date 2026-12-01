import { useState } from 'react';
import Modal from '@/components/ui/Modal';
import { useVolunteerList } from '@/hooks/useVolunteers';
import type { Task, TaskCreateInput } from '@/types';

interface TaskFormModalProps {
  task: Task | null;
  /** Department the task belongs to (the form is used from a department workspace). */
  departmentId: number;
  onClose: () => void;
  onSave: (args: { id?: number | null; data: TaskCreateInput }) => void;
  isPending: boolean;
}

const INPUT_CLASS =
  'w-full rounded-lg border border-gray-200 bg-gray-50 px-3 text-sm font-medium text-gray-800 outline-none placeholder:font-normal placeholder:text-gray-400 focus:border-indigo-500 focus:bg-white focus:ring-2 focus:ring-indigo-100';
const LABEL_CLASS = 'mb-1.5 block text-sm font-semibold text-gray-700';

/** Case- and diacritics-insensitive form for search matching ("Łukasz" ~ "lukasz"). */
const normalizeText = (value: string) =>
  value
    .toLowerCase()
    .replace(/ł/g, 'l')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '');

/** Create/edit form for a task: title, due date, assignees, checklist. */
const TaskFormModal = ({
  task,
  departmentId,
  onClose,
  onSave,
  isPending,
}: TaskFormModalProps) => {
  const [title, setTitle] = useState(task?.title ?? '');
  const [description, setDescription] = useState(task?.description ?? '');
  const [dueDate, setDueDate] = useState(task?.due_date ?? '');
  const [assigneeIds, setAssigneeIds] = useState<number[]>(
    task?.assignees.map((a) => a.volunteer_id) ?? [],
  );
  const [checklistItems, setChecklistItems] = useState<string[]>([]);
  const [newItem, setNewItem] = useState('');
  const [assigneeSearch, setAssigneeSearch] = useState('');

  const { data: volunteers } = useVolunteerList();

  const normalizedSearch = normalizeText(assigneeSearch.trim());
  const visibleVolunteers = volunteers?.filter(
    (volunteer) =>
      assigneeIds.includes(volunteer.id) ||
      normalizeText(volunteer.full_name).includes(normalizedSearch),
  );
  const selectedVolunteers = (volunteers ?? []).filter((volunteer) =>
    assigneeIds.includes(volunteer.id),
  );

  const addChecklistItem = () => {
    const text = newItem.trim();
    if (!text) return;
    setChecklistItems((current) => [...current, text]);
    setNewItem('');
  };

  const toggleAssignee = (volunteerId: number) => {
    setAssigneeIds((current) =>
      current.includes(volunteerId)
        ? current.filter((id) => id !== volunteerId)
        : [...current, volunteerId],
    );
  };

  const submit = (event: React.FormEvent) => {
    event.preventDefault();
    if (!title.trim()) return;
    onSave({
      id: task?.id ?? null,
      data: {
        title: title.trim(),
        description: description.trim(),
        department_id: departmentId,
        due_date: dueDate || null,
        assignee_ids: assigneeIds,
        // An item typed but not yet added with Enter/"Dodaj" is still saved.
        checklist: task ? [] : [...checklistItems, ...(newItem.trim() ? [newItem.trim()] : [])],
        ...(task && !dueDate ? { clear_due_date: true } : {}),
      } as TaskCreateInput,
    });
  };

  return (
    <Modal onClose={onClose} maxWidth="max-w-2xl">
      <div className="mb-5 flex items-start justify-between gap-4">
        <h2 className="text-lg font-semibold text-gray-900">{task ? 'Edytuj zadanie' : 'Nowe zadanie'}</h2>
        <button
          type="button"
          onClick={onClose}
          aria-label="Zamknij"
          className="-mr-2 -mt-1 flex h-9 w-9 items-center justify-center rounded-lg text-2xl leading-none text-gray-400 hover:bg-gray-100 hover:text-gray-600"
        >
          &times;
        </button>
      </div>

      <form onSubmit={submit} className="space-y-5">
        <div>
          <label htmlFor="task-title" className={LABEL_CLASS}>
            Tytuł <span className="text-red-500">*</span>
          </label>
          <input
            id="task-title"
            type="text"
            value={title}
            required
            autoFocus
            maxLength={200}
            placeholder="Np. Przygotować paczki na weekend"
            onChange={(e) => setTitle(e.target.value)}
            className={`h-11 sm:h-10 ${INPUT_CLASS}`}
          />
        </div>

        <div>
          <label htmlFor="task-description" className={LABEL_CLASS}>
            Opis <span className="font-normal text-gray-400">(opcjonalnie)</span>
          </label>
          <textarea
            id="task-description"
            value={description}
            maxLength={5000}
            placeholder="Szczegóły, wskazówki, miejsce…"
            onChange={(e) => setDescription(e.target.value)}
            className={`min-h-24 resize-y py-2 ${INPUT_CLASS}`}
          />
        </div>

        <div className="sm:max-w-xs">
          <label htmlFor="task-due" className={LABEL_CLASS}>
            Termin <span className="font-normal text-gray-400">(opcjonalnie)</span>
          </label>
          <div className="flex items-center gap-2">
            <input
              id="task-due"
              type="date"
              value={dueDate}
              onChange={(e) => setDueDate(e.target.value)}
              className={`h-11 sm:h-10 ${INPUT_CLASS}`}
            />
            {dueDate && (
              <button
                type="button"
                onClick={() => setDueDate('')}
                className="shrink-0 px-2 text-sm font-semibold text-gray-500 hover:text-gray-700"
              >
                Wyczyść
              </button>
            )}
          </div>
        </div>

        <div>
          <div className="mb-1.5 flex items-baseline justify-between gap-2">
            <p className="text-sm font-semibold text-gray-700">Przypisani wolontariusze</p>
            <span className="text-xs font-medium text-gray-500">
              {selectedVolunteers.length > 0 ? `Wybrano: ${selectedVolunteers.length}` : 'Nikt nie wybrany'}
            </span>
          </div>
          {selectedVolunteers.length > 0 && (
            <ul className="mb-2 flex flex-wrap gap-1.5">
              {selectedVolunteers.map((volunteer) => (
                <li key={volunteer.id}>
                  <button
                    type="button"
                    onClick={() => toggleAssignee(volunteer.id)}
                    aria-label={`Usuń przypisanie: ${volunteer.full_name}`}
                    className="inline-flex items-center gap-1 rounded-full bg-indigo-50 py-1 pl-3 pr-2 text-xs font-semibold text-indigo-700 hover:bg-indigo-100"
                  >
                    {volunteer.full_name}
                    <span aria-hidden="true" className="text-base leading-none">
                      &times;
                    </span>
                  </button>
                </li>
              ))}
            </ul>
          )}
          <div className="overflow-hidden rounded-lg border border-gray-200 bg-white focus-within:border-indigo-500 focus-within:ring-2 focus-within:ring-indigo-100">
            <input
              type="search"
              value={assigneeSearch}
              onChange={(e) => setAssigneeSearch(e.target.value)}
              placeholder="Szukaj po imieniu lub nazwisku…"
              aria-label="Szukaj wolontariusza"
              className="h-10 w-full border-b border-gray-200 bg-gray-50 px-3 text-sm font-medium text-gray-800 outline-none placeholder:font-normal placeholder:text-gray-400 focus:bg-white"
            />
            <div className="max-h-44 overflow-y-auto p-1">
              {visibleVolunteers?.map((volunteer) => (
                <label
                  key={volunteer.id}
                  className="flex cursor-pointer items-center gap-3 rounded-md px-2 py-2 text-sm font-medium text-gray-700 hover:bg-gray-50"
                >
                  <input
                    type="checkbox"
                    className="h-4 w-4 accent-indigo-600"
                    checked={assigneeIds.includes(volunteer.id)}
                    onChange={() => toggleAssignee(volunteer.id)}
                  />
                  {volunteer.full_name}
                </label>
              ))}
              {visibleVolunteers?.length === 0 && (
                <p className="px-2 py-3 text-center text-sm text-gray-400">
                  Brak wolontariuszy pasujących do „{assigneeSearch.trim()}”
                </p>
              )}
            </div>
          </div>
        </div>

        {!task && (
          <div>
            <label htmlFor="task-checklist" className={LABEL_CLASS}>
              Checklista <span className="font-normal text-gray-400">(opcjonalnie)</span>
            </label>
            {checklistItems.length > 0 && (
              <ol className="mb-2 space-y-1">
                {checklistItems.map((item, index) => (
                  <li
                    key={`${index}-${item}`}
                    className="flex items-center gap-2 rounded-lg border border-gray-200 bg-white py-1.5 pl-3 pr-1.5 text-sm font-medium text-gray-700"
                  >
                    <span className="w-5 shrink-0 text-xs font-bold text-gray-400">{index + 1}.</span>
                    <span className="min-w-0 flex-1 break-words">{item}</span>
                    <button
                      type="button"
                      onClick={() =>
                        setChecklistItems((current) => current.filter((_, i) => i !== index))
                      }
                      aria-label={`Usuń punkt: ${item}`}
                      className="flex h-7 w-7 shrink-0 items-center justify-center rounded text-lg leading-none text-gray-400 hover:bg-gray-100 hover:text-red-500"
                    >
                      &times;
                    </button>
                  </li>
                ))}
              </ol>
            )}
            <div className="flex gap-2">
              <input
                id="task-checklist"
                type="text"
                value={newItem}
                maxLength={200}
                placeholder="Dodaj punkt i naciśnij Enter"
                onChange={(e) => setNewItem(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') {
                    e.preventDefault();
                    addChecklistItem();
                  }
                }}
                className={`h-10 ${INPUT_CLASS}`}
              />
              <button
                type="button"
                onClick={addChecklistItem}
                disabled={!newItem.trim()}
                className="h-10 shrink-0 rounded-lg border border-indigo-200 px-4 text-sm font-bold text-indigo-600 hover:bg-indigo-50 disabled:border-gray-200 disabled:text-gray-300 disabled:hover:bg-transparent"
              >
                Dodaj
              </button>
            </div>
          </div>
        )}

        <div className="flex flex-col-reverse gap-2 border-t pt-5 sm:flex-row sm:justify-end sm:gap-3">
          <button
            type="button"
            onClick={onClose}
            className="min-h-10 rounded-lg px-4 py-2 text-sm font-bold text-gray-500 hover:bg-gray-100"
          >
            Anuluj
          </button>
          <button
            type="submit"
            disabled={isPending || !title.trim()}
            className="min-h-10 rounded-lg bg-indigo-600 px-6 py-2 text-sm font-bold text-white transition-all hover:opacity-90 disabled:bg-gray-100 disabled:text-gray-300"
          >
            {isPending ? 'Zapisywanie...' : task ? 'Zapisz zmiany' : 'Dodaj zadanie'}
          </button>
        </div>
      </form>
    </Modal>
  );
};

export default TaskFormModal;
