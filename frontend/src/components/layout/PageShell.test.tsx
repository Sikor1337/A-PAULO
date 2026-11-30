import { render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import PageShell from './PageShell';
import { useMyPermissions } from '@/hooks/usePermissions';

vi.mock('@/hooks/usePermissions', () => ({ useMyPermissions: vi.fn() }));
vi.mock('@/features/guide/GuideModal', () => ({ default: () => null }));

const renderAt = (path: string, cardClassName?: string) =>
  render(
    <MemoryRouter initialEntries={[path]}>
      <PageShell cardClassName={cardClassName}>
        <p>Treść strony</p>
      </PageShell>
    </MemoryRouter>,
  );

describe('PageShell', () => {
  beforeEach(() => {
    vi.mocked(useMyPermissions).mockReturnValue({
      data: { permissions: ['CAN_VIEW_BENEFICIARIES', 'CAN_VIEW_EVENTS'] },
    } as unknown as ReturnType<typeof useMyPermissions>);
  });

  it('test_pageshell_renders_topbar_breadcrumb_and_content_without_frame', () => {
    renderAt('/beneficiaries');
    expect(screen.getByLabelText('Okruszki')).toHaveTextContent('Ludzie i opieka › Podopieczni');
    expect(screen.getByRole('button', { name: /Konto|\?/ })).toBeInTheDocument();
    const main = screen.getByRole('main');
    expect(screen.getByText('Treść strony')).toBeInTheDocument();
    expect(main.innerHTML).not.toContain('shadow-lg');
    expect(main.innerHTML).not.toContain('bg-white');
  });

  it('passes cardClassName to the content wrapper', () => {
    renderAt('/', 'my-panel');
    expect(screen.getByText('Treść strony').parentElement).toHaveClass('my-panel');
  });

  it('shows only the title for routes outside the menu', () => {
    renderAt('/profile');
    expect(screen.getByLabelText('Okruszki')).toHaveTextContent('Moje konto');
    expect(screen.getByLabelText('Okruszki')).not.toHaveTextContent('›');
  });
});
