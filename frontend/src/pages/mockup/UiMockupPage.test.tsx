import { fireEvent, render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { describe, expect, it } from 'vitest';
import UiMockupPage from './UiMockupPage';
import { findings } from './mockFindings';

const renderPage = () => render(<MemoryRouter><UiMockupPage /></MemoryRouter>);

describe('UiMockupPage', () => {
  it('renders the proposed navigation and all findings', () => {
    renderPage();
    expect(screen.getByRole('heading', { name: 'Makieta interfejsu A-PAULO' })).toBeInTheDocument();
    expect(screen.getByRole('navigation', { name: 'Nawigacja główna' })).toBeInTheDocument();
    expect(screen.getAllByRole('listitem').length).toBeGreaterThanOrEqual(findings.length);
  });

  it('opens the details drawer from a table row and closes it', () => {
    renderPage();
    fireEvent.click(screen.getByRole('button', { name: 'Podopieczni', pressed: false }));
    fireEvent.click(screen.getByText('Helena Bielska'));
    expect(screen.getByRole('dialog', { name: 'Szczegóły: Helena Bielska' })).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'Zamknij panel' }));
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
  });

  it('toggles annotation badges', () => {
    renderPage();
    expect(screen.queryByTitle(/^3\. /)).not.toBeInTheDocument();
    fireEvent.click(screen.getByLabelText('Adnotacje'));
    expect(screen.getByTitle(/^3\. /)).toBeInTheDocument();
  });
});
