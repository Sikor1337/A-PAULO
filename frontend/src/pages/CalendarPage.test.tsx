import { fireEvent, render, screen, within } from '@testing-library/react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { MemoryRouter } from 'react-router-dom';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import CalendarPage from './CalendarPage';
import { PAP_GOOGLE_CALENDAR_URL } from '@/features/calendar/googleCalendarUrl';
import { calendarService } from '@/services/calendarService';

let canManage = true;

vi.mock('@/components/layout/PageShell', () => ({ default: ({ children }: { children: React.ReactNode }) => <div>{children}</div> }));
vi.mock('@/hooks/usePermissions', () => ({ useHasPermission: () => ({ hasPermission: canManage }) }));
vi.mock('@/features/calendar/CalendarSubscriptionModal', () => ({ default: () => <div>Subskrypcja okno</div> }));

const now = new Date();
const event = {
  id: 1,
  uid: 'e1@a-paulo',
  title: 'Spotkanie organizacyjne',
  description: '',
  starts_at: now.toISOString(),
  ends_at: new Date(now.getTime() + 3_600_000).toISOString(),
  timezone: 'Europe/Warsaw',
  is_all_day: false,
  location: 'Biuro',
  recurrence_rule: null,
  status: 'published',
  visibility: 'organization',
  author_id: 1,
  author_name: 'Anna',
  sequence: 0,
  created_at: now.toISOString(),
  updated_at: now.toISOString(),
};

const renderAt = (url = '/calendar') =>
  render(
    <QueryClientProvider client={new QueryClient({ defaultOptions: { queries: { retry: false } } })}>
      <MemoryRouter initialEntries={[url]}>
        <CalendarPage />
      </MemoryRouter>
    </QueryClientProvider>,
  );

const stubMatchMedia = (matches: boolean) =>
  vi.stubGlobal('matchMedia', (query: string) => ({ matches, media: query, addEventListener: vi.fn(), removeEventListener: vi.fn() }));

describe('CalendarPage', () => {
  beforeEach(() => {
    canManage = true;
    stubMatchMedia(false);
    vi.spyOn(calendarService, 'getEvents').mockResolvedValue([event] as never);
  });
  afterEach(() => {
    vi.restoreAllMocks();
    vi.unstubAllGlobals();
  });

  it('test_calendar_page_has_three_views', async () => {
    renderAt();
    expect(await screen.findByRole('button', { name: /Spotkanie organizacyjne/ })).toBeInTheDocument();
    for (const name of ['Miesiąc', 'Lista', 'Kalendarz Google']) {
      expect(screen.getByRole('button', { name })).toBeInTheDocument();
    }
    fireEvent.click(screen.getByRole('button', { name: 'Kalendarz Google' }));
    const frame = screen.getByTitle('Kalendarz PAP');
    expect(frame).toHaveAttribute('src', PAP_GOOGLE_CALENDAR_URL);
    expect(screen.getByTestId('google-feedback-cover')).toHaveAttribute('aria-hidden', 'true');
    for (const param of ['showPrint=0', 'showCalendars=0', 'showTz=0']) {
      expect(PAP_GOOGLE_CALENDAR_URL).toContain(param);
    }
    expect(frame).toHaveAttribute('referrerPolicy', 'no-referrer');
  });

  it('test_calendar_default_view_list_on_mobile', async () => {
    stubMatchMedia(true);
    renderAt();
    expect(screen.getByRole('button', { name: 'Lista' })).toHaveAttribute('aria-pressed', 'true');
    expect(await screen.findByRole('button', { name: /Spotkanie organizacyjne/ })).toBeInTheDocument();
  });

  it('lets the view query parameter override the mobile default', () => {
    stubMatchMedia(true);
    renderAt('/calendar?view=month');
    expect(screen.getByRole('button', { name: 'Miesiąc' })).toHaveAttribute('aria-pressed', 'true');
  });

  it('falls back for an unknown view value', () => {
    renderAt('/calendar?view=bogus');
    expect(screen.getByRole('button', { name: 'Miesiąc' })).toHaveAttribute('aria-pressed', 'true');
  });

  it('test_calendar_filters_popover_closes_on_escape_and_returns_focus', () => {
    renderAt();
    const trigger = screen.getByRole('button', { name: 'Filtry' });
    fireEvent.click(trigger);
    expect(screen.getByLabelText('Status')).toBeInTheDocument();
    fireEvent.keyDown(document, { key: 'Escape' });
    expect(screen.queryByLabelText('Status')).toBeNull();
    expect(trigger).toHaveFocus();
  });

  it('test_calendar_subscribe_in_more_menu', () => {
    renderAt();
    fireEvent.click(screen.getByRole('button', { name: 'Więcej' }));
    fireEvent.click(screen.getByRole('menuitem', { name: 'Subskrybuj kalendarz' }));
    expect(screen.getByText('Subskrypcja okno')).toBeInTheDocument();
  });

  it('hides the new-event action without manage permission', () => {
    canManage = false;
    renderAt();
    expect(screen.queryByRole('button', { name: '+ Nowe wydarzenie' })).toBeNull();
    expect(within(document.body).getByRole('heading', { level: 1, name: 'Kalendarz' })).toBeInTheDocument();
  });

  it('clear-all removes status and visibility chips together and keeps the view', async () => {
    renderAt('/calendar?view=list&status=draft&visibility=organization');
    expect(screen.getByText('Status: Szkice')).toBeInTheDocument();
    expect(screen.getByText('Widoczność: Organizacja')).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'Wyczyść filtry' }));
    expect(screen.queryByText('Status: Szkice')).toBeNull();
    expect(screen.queryByText('Widoczność: Organizacja')).toBeNull();
    expect(screen.getByRole('button', { name: 'Lista' })).toHaveAttribute('aria-pressed', 'true');
  });
});
