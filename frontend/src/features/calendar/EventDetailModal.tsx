import { useNavigate } from 'react-router-dom';
import Modal from '@/components/ui/Modal';
import RowActionsMenu from '@/components/ui/RowActionsMenu';
import { calendarService } from '@/services/calendarService';
import { useHasPermission } from '@/hooks/usePermissions';
import type { CalendarEvent } from '@/types';

interface Props {
  event: CalendarEvent;
  canManage: boolean;
  onClose: () => void;
  onEdit: () => void;
  onCancel: () => void;
  onDelete: () => void;
}

const dateLabel = (event: CalendarEvent) => {
  const options: Intl.DateTimeFormatOptions = event.is_all_day
    ? { dateStyle: 'full' }
    : { dateStyle: 'full', timeStyle: 'short' };
  return `${new Intl.DateTimeFormat('pl-PL', options).format(new Date(event.starts_at))} – ${new Intl.DateTimeFormat('pl-PL', options).format(new Date(event.ends_at))}`;
};

const EventDetailModal = ({ event, canManage, onClose, onEdit, onCancel, onDelete }: Props) => {
  const navigate = useNavigate();
  const { hasPermission: canViewTasks } = useHasPermission('CAN_VIEW_TASKS');

  return (
  <Modal onClose={onClose} maxWidth="max-w-xl">
    <div className="flex items-start justify-between gap-4">
      <div>
        <p className="text-xs font-bold uppercase tracking-wider text-indigo-600">Wydarzenie</p>
        <h2 className={`mt-1 text-2xl font-bold ${event.status === 'cancelled' ? 'text-gray-400 line-through' : 'text-gray-900'}`}>{event.title}</h2>
      </div>
      <div className="flex shrink-0 items-center gap-1">
        <RowActionsMenu
          actions={[
            { key: 'tasks', label: 'Zadania wydarzenia', hidden: !canViewTasks, onSelect: () => navigate(`/tasks?event=${event.id}`) },
            { key: 'ics', label: 'Pobierz .ics', onSelect: () => calendarService.downloadEvent(event) },
            { key: 'edit', label: 'Edytuj', hidden: !canManage, onSelect: onEdit },
            { key: 'cancel', label: 'Anuluj wydarzenie', hidden: !canManage || event.status === 'cancelled', onSelect: onCancel },
            { key: 'delete', label: 'Usuń', tone: 'danger', hidden: !canManage, onSelect: onDelete },
          ]}
        />
        <button onClick={onClose} className="text-2xl text-gray-400" aria-label="Zamknij">×</button>
      </div>
    </div>
    <dl className="mt-6 grid gap-4 text-sm">
      <div><dt className="font-bold text-gray-500">Termin</dt><dd className="mt-1 text-gray-800">{dateLabel(event)}</dd></div>
      <div><dt className="font-bold text-gray-500">Lokalizacja</dt><dd className="mt-1 text-gray-800">{event.location || '—'}</dd></div>
      <div><dt className="font-bold text-gray-500">Opis</dt><dd className="mt-1 whitespace-pre-wrap text-gray-800">{event.description || '—'}</dd></div>
      <div className="grid grid-cols-2 gap-3">
        <div><dt className="font-bold text-gray-500">Status</dt><dd>{event.status === 'published' ? 'Opublikowane' : event.status === 'draft' ? 'Szkic' : 'Anulowane'}</dd></div>
        <div><dt className="font-bold text-gray-500">Widoczność</dt><dd>{event.visibility === 'organization' ? 'Organizacja' : 'Zarządzający'}</dd></div>
      </div>
      <div><dt className="font-bold text-gray-500">Strefa czasowa</dt><dd>{event.timezone}</dd></div>
      <div><dt className="font-bold text-gray-500">Autor</dt><dd>{event.author_name}</dd></div>
      {event.recurrence_rule && <div><dt className="font-bold text-gray-500">Cykliczność</dt><dd>{event.recurrence_rule}</dd></div>}
    </dl>
    <p className="mt-6 border-t pt-4 text-right text-xs text-gray-500">Pojedynczy plik .ics tworzy kopię wydarzenia i nie synchronizuje późniejszych zmian.</p>
  </Modal>
  );
};

export default EventDetailModal;
