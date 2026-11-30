import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import Drawer from './Drawer';
import Modal from './Modal';

const tabs = [
  { key: 'details', label: 'Szczegóły', content: <p>Treść szczegółów</p> },
  { key: 'history', label: 'Historia', content: <p>Treść historii</p> },
];

describe('Drawer', () => {
  it('test_drawer_switches_tabs_and_traps_focus', () => {
    render(<Drawer title="Jan" onClose={vi.fn()} tabs={tabs} actions={<button>Edytuj</button>} />);
    expect(screen.getByRole('dialog', { name: 'Jan' })).toBeInTheDocument();
    expect(screen.getByRole('tabpanel')).toHaveTextContent('Treść szczegółów');
    expect(screen.queryByText('Treść historii')).toBeNull();
    fireEvent.click(screen.getByRole('tab', { name: 'Historia' }));
    expect(screen.getByRole('tabpanel')).toHaveTextContent('Treść historii');

    const edit = screen.getByRole('button', { name: 'Edytuj' });
    edit.focus();
    fireEvent.keyDown(edit, { key: 'Tab' });
    expect(document.activeElement).toBe(screen.getAllByRole('button')[0]);
  });

  it('renders a single tab without a tablist', () => {
    render(<Drawer title="X" onClose={vi.fn()} tabs={[tabs[0]!]} />);
    expect(screen.queryByRole('tablist')).toBeNull();
    expect(screen.getByText('Treść szczegółów')).toBeInTheDocument();
  });

  it('test_drawer_closes_on_escape', () => {
    const onClose = vi.fn();
    render(<Drawer title="Jan" onClose={onClose} tabs={tabs} />);
    fireEvent.keyDown(document, { key: 'Escape' });
    expect(onClose).toHaveBeenCalledTimes(1);
  });

  it('Escape closes only the modal opened above the drawer', () => {
    const onDrawer = vi.fn();
    const onModal = vi.fn();
    render(
      <>
        <Drawer title="Jan" onClose={onDrawer} tabs={tabs} />
        <Modal onClose={onModal}>
          <h2>Edycja</h2>
        </Modal>
      </>,
    );
    fireEvent.keyDown(document, { key: 'Escape' });
    expect(onModal).toHaveBeenCalledTimes(1);
    expect(onDrawer).not.toHaveBeenCalled();
  });
});
