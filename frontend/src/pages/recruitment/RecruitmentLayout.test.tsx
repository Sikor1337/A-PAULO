import { render, screen } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { describe, expect, it, vi } from 'vitest';
import RecruitmentLayout from './RecruitmentLayout';

vi.mock('@/components/layout/PageShell', () => ({
  default: ({ children }: { children: React.ReactNode }) => <main>{children}</main>,
}));

const renderAt = (path: string) => render(
  <MemoryRouter initialEntries={[path]}>
    <Routes>
      <Route path="/recruitment" element={<RecruitmentLayout />}>
        <Route path="candidates" element={<p>Lista kandydatów</p>} />
        <Route path="surveys/:kind/:view" element={<p>Treść</p>} />
      </Route>
    </Routes>
  </MemoryRouter>,
);

describe('RecruitmentLayout', () => {
  it('gives candidates, beneficiary reports and forms their own tabs', () => {
    renderAt('/recruitment/candidates');

    expect(screen.getByRole('link', { name: 'Kandydaci' })).toHaveAttribute('href', '/recruitment/candidates');
    expect(screen.getByRole('link', { name: 'Zgłoszenia podopiecznych' })).toHaveAttribute('href', '/recruitment/surveys/beneficiary/responses');
    expect(screen.queryByRole('link', { name: 'Odejścia' })).not.toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Formularze' })).toHaveAttribute('href', '/recruitment/surveys/recruitment/editor');
    expect(screen.queryByRole('link', { name: 'Podopieczni' })).not.toBeInTheDocument();
  });

  it('offers survey kinds only inside the form editors, without an editor/responses switch', () => {
    renderAt('/recruitment/surveys/beneficiary/editor');

    expect(screen.getByRole('link', { name: 'Wolontariusze' })).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Podopieczni' })).toHaveAttribute('href', '/recruitment/surveys/beneficiary/editor');
    expect(screen.queryByRole('link', { name: 'Edycja' })).not.toBeInTheDocument();
    expect(screen.queryByRole('link', { name: 'Odpowiedzi' })).not.toBeInTheDocument();
  });

  it('hides survey kinds on a responses tab', () => {
    renderAt('/recruitment/surveys/beneficiary/responses');

    expect(screen.queryByRole('link', { name: 'Wolontariusze' })).not.toBeInTheDocument();
  });
});
