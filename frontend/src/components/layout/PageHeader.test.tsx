import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import PageHeader from './PageHeader';

describe('PageHeader', () => {
  it('test_pageheader_renders_title_description_primary_and_more_menu', () => {
    const onExport = vi.fn();
    render(
      <PageHeader
        title="Podopieczni"
        description="12 osób"
        primaryAction={{ label: 'Dodaj', onClick: vi.fn() }}
        moreActions={[
          { key: 'export', label: 'Eksport CSV', onSelect: onExport },
          { key: 'import', label: 'Import CSV', onSelect: vi.fn() },
        ]}
      />,
    );
    const h1 = screen.getByRole('heading', { level: 1, name: 'Podopieczni' });
    expect(h1.className).not.toContain('uppercase');
    expect(screen.getByRole('button', { name: 'Dodaj' })).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'Więcej' }));
    expect(screen.getAllByRole('menuitem')).toHaveLength(2);
    fireEvent.click(screen.getByRole('menuitem', { name: 'Eksport CSV' }));
    expect(onExport).toHaveBeenCalled();
  });

  it('hides hidden primary action and omits Więcej without actions', () => {
    render(<PageHeader title="X" primaryAction={{ label: 'Dodaj', onClick: vi.fn(), hidden: true }} />);
    expect(screen.queryByRole('button', { name: 'Dodaj' })).toBeNull();
    expect(screen.queryByRole('button', { name: 'Więcej' })).toBeNull();
  });

  it('test_more_menu_closes_on_escape_and_returns_focus', () => {
    render(<PageHeader title="X" moreActions={[{ key: 'a', label: 'A', onSelect: vi.fn() }]} />);
    const trigger = screen.getByRole('button', { name: 'Więcej' });
    fireEvent.click(trigger);
    expect(screen.getByRole('menu')).toBeInTheDocument();
    fireEvent.keyDown(document, { key: 'Escape' });
    expect(screen.queryByRole('menu')).toBeNull();
    expect(trigger).toHaveFocus();
  });

  it('closes on outside click', () => {
    render(<PageHeader title="X" moreActions={[{ key: 'a', label: 'A', onSelect: vi.fn() }]} />);
    fireEvent.click(screen.getByRole('button', { name: 'Więcej' }));
    fireEvent.mouseDown(document.body);
    expect(screen.queryByRole('menu')).toBeNull();
  });
});
