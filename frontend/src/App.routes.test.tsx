import { render, screen } from '@testing-library/react';
import { RouterProvider, createMemoryRouter, createRoutesFromElements, useLocation } from 'react-router-dom';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { buildRoutes } from './routes';
import { useAuthStore } from '@/stores/authStore';
import type { PermissionCode } from '@/types';

let permissions: PermissionCode[] = [];

vi.mock('@/hooks/usePermissions', () => ({
  useMyPermissions: () => ({ data: { permissions }, isLoading: false, isError: false }),
  useHasPermission: (code: PermissionCode) => ({ hasPermission: permissions.includes(code) }),
}));
vi.mock('./components/BackendWakeupPopup', () => ({ default: () => null }));
vi.mock('./components/VolunteerProfilePrompt', () => ({ default: () => null }));
vi.mock('@/services/authService', () => ({ authService: { getUserProfile: () => new Promise(() => undefined) } }));
vi.mock('./pages/LoginPage', () => ({ default: () => <p>Strona logowania</p> }));
vi.mock('./pages/RegisterPage', () => ({ default: () => null }));
vi.mock('./pages/DashboardPage', () => ({ default: () => <p>Pulpit</p> }));
vi.mock('./pages/CalendarPage', () => ({ default: () => <PathProbe label="Kalendarz" /> }));
vi.mock('./pages/CalendarEventFormPage', () => ({ default: () => <PathProbe label="Formularz wydarzenia" /> }));

function PathProbe({ label }: { label: string }) {
  return <p>{`${label}:${useLocation().pathname}`}</p>;
}

const renderAt = (path: string) => {
  const router = createMemoryRouter(createRoutesFromElements(buildRoutes()), { initialEntries: [path] });
  render(<RouterProvider router={router} />);
};

describe('App routes', () => {
  beforeEach(() => {
    useAuthStore.setState({
      isAuthenticated: true,
      token: 't',
      user: { id: 1, email: 'a@x.pl', first_name: 'A', last_name: 'B', status: 'regular' },
    } as never);
    permissions = ['CAN_VIEW_EVENTS'];
  });

  it('test_events_redirect_to_calendar_requires_view_events_permission', () => {
    renderAt('/events');
    expect(screen.getByText('Kalendarz:/calendar')).toBeInTheDocument();
  });

  it('denies the redirect without CAN_VIEW_EVENTS', () => {
    permissions = ['CAN_VIEW_VOLUNTEERS'];
    renderAt('/events');
    expect(screen.queryByText(/^Kalendarz:/)).toBeNull();
  });

  it('sends unauthenticated visitors to login', () => {
    useAuthStore.setState({ isAuthenticated: false, token: null, user: null } as never);
    renderAt('/events');
    expect(screen.getByText('Strona logowania')).toBeInTheDocument();
  });

  it('test_pap_calendar_redirects_to_calendar', () => {
    renderAt('/pap-calendar');
    expect(screen.getByText('Kalendarz:/calendar')).toBeInTheDocument();
  });

  it('test_view_only_user_cannot_open_calendar_event_form', () => {
    renderAt('/calendar/events/new');
    expect(screen.queryByText(/Formularz wydarzenia/)).toBeNull();
    renderAt('/calendar/events/3/edit');
    expect(screen.queryByText(/Formularz wydarzenia/)).toBeNull();
    renderAt('/calendar');
    expect(screen.getAllByText('Kalendarz:/calendar').length).toBeGreaterThan(0);
  });

  it('does not render a tasks page at /tasks', () => {
    permissions = ['CAN_VIEW_TASKS', 'CAN_VIEW_DEPARTMENTS', 'CAN_VIEW_EVENTS'];
    renderAt('/tasks');
    expect(screen.getByText('Pulpit')).toBeInTheDocument();
    expect(screen.queryByRole('heading', { name: 'Zadania' })).toBeNull();
  });

  it('sends unauthenticated visitors from /tasks to login', () => {
    useAuthStore.setState({ isAuthenticated: false, token: null, user: null } as never);
    renderAt('/tasks');
    expect(screen.getByText('Strona logowania')).toBeInTheDocument();
  });

  it('lets managers open the event form', () => {
    permissions = ['CAN_VIEW_EVENTS', 'CAN_MANAGE_EVENTS'];
    renderAt('/calendar/events/3/edit');
    expect(screen.getByText('Formularz wydarzenia:/calendar/events/3/edit')).toBeInTheDocument();
  });
});
