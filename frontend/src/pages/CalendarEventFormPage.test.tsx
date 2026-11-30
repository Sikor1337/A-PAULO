import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { MemoryRouter, Route, Routes, useLocation } from 'react-router-dom';
import { afterEach, describe, expect, it, vi } from 'vitest';
import CalendarEventFormPage from './CalendarEventFormPage';
import { calendarService } from '@/services/calendarService';

vi.mock('@/components/layout/PageShell', () => ({ default: ({ children }: { children: React.ReactNode }) => <div>{children}</div> }));
vi.mock('@/hooks/useUnsavedChanges', () => ({ useUnsavedChanges: () => async () => true }));

const Where = () => <p data-testid="where">{useLocation().pathname}</p>;

const renderAt = (url: string) =>
  render(
    <QueryClientProvider client={new QueryClient({ defaultOptions: { queries: { retry: false } } })}>
      <MemoryRouter initialEntries={['/calendar', url]} initialIndex={1}>
        <Routes>
          <Route path="/calendar" element={<Where />} />
          <Route path="/calendar/events/new" element={<CalendarEventFormPage />} />
          <Route path="/calendar/events/:id/edit" element={<CalendarEventFormPage />} />
        </Routes>
      </MemoryRouter>
    </QueryClientProvider>,
  );

const event = {
  id: 5,
  uid: 'e5',
  title: 'Dyżur',
  description: '',
  starts_at: '2026-07-10T10:00:00Z',
  ends_at: '2026-07-10T11:00:00Z',
  timezone: 'Europe/Warsaw',
  is_all_day: false,
  location: '',
  recurrence_rule: null,
  status: 'published',
  visibility: 'organization',
  author_id: 1,
  author_name: 'Anna',
  sequence: 0,
  created_at: '2026-07-01T00:00:00Z',
  updated_at: '2026-07-01T00:00:00Z',
};

describe('CalendarEventFormPage', () => {
  afterEach(() => vi.restoreAllMocks());

  it('test_event_form_page_back_button_navigates_back', async () => {
    const getEvent = vi.spyOn(calendarService, 'getEvent').mockResolvedValue(event as never);
    renderAt('/calendar/events/5/edit');
    expect(await screen.findByDisplayValue('Dyżur')).toBeInTheDocument();
    expect(getEvent).toHaveBeenCalledWith(5);
    fireEvent.click(screen.getByRole('button', { name: /Wstecz/ }));
    await waitFor(() => expect(screen.getByTestId('where')).toHaveTextContent('/calendar'));
  });

  it('shows an error without calling the API for a non-numeric id', () => {
    const getEvent = vi.spyOn(calendarService, 'getEvent');
    renderAt('/calendar/events/abc/edit');
    expect(screen.getByRole('alert')).toHaveTextContent('Nieprawidłowy identyfikator');
    expect(getEvent).not.toHaveBeenCalled();
  });

  it('renders an empty form for a new event', () => {
    renderAt('/calendar/events/new?date=2026-07-10');
    expect(screen.getByRole('heading', { level: 1, name: 'Nowe wydarzenie' })).toBeInTheDocument();
    expect(screen.getByLabelText('Tytuł')).toHaveValue('');
  });
});
