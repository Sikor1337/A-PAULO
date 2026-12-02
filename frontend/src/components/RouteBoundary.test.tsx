import { render, screen } from '@testing-library/react';
import { lazy } from 'react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { describe, expect, it, vi } from 'vitest';
import RouteBoundary from './RouteBoundary';

vi.mock('@/components/layout/PageShell', () => ({
  default: ({ children }: { children: React.ReactNode }) => (
    <div data-testid="page-shell">{children}</div>
  ),
}));

const Pending = lazy(() => new Promise<never>(() => undefined));
const Loaded = lazy(async () => ({ default: () => <p>Treść strony</p> }));

const renderBoundary = (variant: 'public' | 'app', page: React.ReactElement) =>
  render(
    <MemoryRouter>
      <Routes>
        <Route element={<RouteBoundary variant={variant} />}>
          <Route path="/" element={page} />
        </Route>
      </Routes>
    </MemoryRouter>,
  );

describe('RouteBoundary', () => {
  it('test_route_boundary_public_fallback', () => {
    const { container } = renderBoundary('public', <Pending />);
    const status = screen.getByRole('status');
    expect(status).toHaveAttribute('aria-live', 'polite');
    expect(status).toHaveTextContent('Ładowanie strony');
    expect(screen.queryByTestId('page-shell')).toBeNull();
    expect(container.firstElementChild).toHaveClass('bg-[#1e2330]');
  });

  it('test_route_boundary_app_fallback', () => {
    const { container } = renderBoundary('app', <Pending />);
    expect(screen.getByTestId('page-shell')).toContainElement(screen.getByRole('status'));
    expect(container.innerHTML).not.toContain('bg-[#1e2330]');
  });

  it('removes the fallback once the page has loaded', async () => {
    renderBoundary('app', <Loaded />);
    expect(await screen.findByText('Treść strony')).toBeInTheDocument();
    expect(screen.queryByRole('status')).toBeNull();
  });
});
