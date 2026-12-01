import { useNavigate, useParams, useSearchParams } from 'react-router-dom';
import PageHeader from '@/components/layout/PageHeader';
import PageShell from '@/components/layout/PageShell';
import EventForm from '@/features/calendar/EventForm';
import { useCalendarEvent, useCalendarEventMutations } from '@/hooks/useCalendar';
import { parseApiError } from '@/lib/errors';

const parseId = (value: string | undefined): number | null => {
  if (value === undefined) return null;
  return /^[1-9]\d*$/.test(value) ? Number(value) : null;
};

const parseDate = (value: string | null): Date | undefined => {
  if (!value || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return undefined;
  const date = new Date(`${value}T09:00:00`);
  return Number.isNaN(date.getTime()) ? undefined : date;
};

/** Full-page create/edit form for calendar events (`/calendar/events/new` and `/calendar/events/:id/edit`). */
const CalendarEventFormPage = () => {
  const navigate = useNavigate();
  const { id } = useParams();
  const [searchParams] = useSearchParams();
  const isEdit = id !== undefined;
  const eventId = parseId(id);
  const invalidId = isEdit && eventId === null;

  const eventQuery = useCalendarEvent(eventId);
  const { save } = useCalendarEventMutations();

  const goBack = () => navigate('/calendar');
  const backButton = { label: '← Wstecz', onClick: goBack };

  const renderBody = () => {
    if (invalidId) {
      return <p role="alert" className="text-sm font-semibold text-rose-700">Nieprawidłowy identyfikator wydarzenia.</p>;
    }
    if (isEdit && eventQuery.isLoading) return <p className="text-sm text-slate-600">Ładowanie wydarzenia…</p>;
    if (isEdit && (eventQuery.isError || !eventQuery.data)) {
      return (
        <p role="alert" className="text-sm font-semibold text-rose-700">
          {parseApiError(eventQuery.error, 'Nie udało się pobrać wydarzenia.')}
        </p>
      );
    }
    const event = isEdit ? (eventQuery.data ?? null) : null;
    return (
      <EventForm
        event={event}
        initialDate={parseDate(searchParams.get('date'))}
        isPending={save.isPending}
        onCancel={goBack}
        onSave={(input) => save.mutate({ event, input }, { onSuccess: goBack })}
      />
    );
  };

  return (
    <PageShell>
      <PageHeader title={isEdit ? 'Edytuj wydarzenie' : 'Nowe wydarzenie'} showTitle primaryAction={backButton} />
      {renderBody()}
    </PageShell>
  );
};

export default CalendarEventFormPage;
