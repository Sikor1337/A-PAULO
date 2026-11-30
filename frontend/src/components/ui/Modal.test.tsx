import { fireEvent, render, screen } from '@testing-library/react';
import { useState } from 'react';
import { describe, expect, it } from 'vitest';
import Modal from './Modal';

const Harness = () => {
  const [open, setOpen] = useState(false);
  return (
    <div>
      <button onClick={() => setOpen(true)}>Otwórz</button>
      {open && (
        <Modal onClose={() => setOpen(false)}>
          <h2>Tytuł</h2>
          <button>Pierwszy</button>
          <button>Drugi</button>
          <button>Trzeci</button>
        </Modal>
      )}
    </div>
  );
};

describe('Modal', () => {
  it('test_modal_traps_focus_and_restores_it', () => {
    render(<Harness />);
    const opener = screen.getByText('Otwórz');
    opener.focus();
    fireEvent.click(opener);
    const first = screen.getByText('Pierwszy');
    const last = screen.getByText('Trzeci');
    expect(first).toHaveFocus();
    last.focus();
    fireEvent.keyDown(last, { key: 'Tab' });
    expect(first).toHaveFocus();
    fireEvent.keyDown(first, { key: 'Tab', shiftKey: true });
    expect(last).toHaveFocus();
    fireEvent.keyDown(document, { key: 'Escape' });
    expect(screen.queryByRole('dialog')).toBeNull();
    expect(opener).toHaveFocus();
  });

  it('handles a modal without focusable elements', () => {
    render(
      <Modal onClose={() => {}}>
        <p>Tekst</p>
      </Modal>,
    );
    const dialog = screen.getByRole('dialog');
    fireEvent.keyDown(dialog, { key: 'Tab' });
    expect(dialog).toHaveFocus();
  });

  it('test_modal_has_aria_labelledby', () => {
    render(
      <Modal onClose={() => {}}>
        <h2>Tytuł okna</h2>
      </Modal>,
    );
    const dialog = screen.getByRole('dialog');
    const id = dialog.getAttribute('aria-labelledby');
    expect(id).toBeTruthy();
    expect(document.getElementById(id as string)?.textContent).toBe('Tytuł okna');
  });

  it('uses explicit labelledBy and omits attribute without heading', () => {
    const { unmount } = render(
      <Modal onClose={() => {}} labelledBy="custom">
        <span id="custom">X</span>
      </Modal>,
    );
    expect(screen.getByRole('dialog')).toHaveAttribute('aria-labelledby', 'custom');
    unmount();
    render(
      <Modal onClose={() => {}}>
        <p>bez nagłówka</p>
      </Modal>,
    );
    expect(screen.getByRole('dialog')).not.toHaveAttribute('aria-labelledby');
  });

  it('test_modal_locks_body_scroll', () => {
    const first = render(<Modal onClose={() => {}}><h2>A</h2></Modal>);
    const second = render(<Modal onClose={() => {}}><h2>B</h2></Modal>);
    expect(document.body.style.overflow).toBe('hidden');
    second.unmount();
    expect(document.body.style.overflow).toBe('hidden');
    first.unmount();
    expect(document.body.style.overflow).toBe('');
  });

  it('only the topmost modal reacts to Escape', () => {
    const closed: string[] = [];
    render(
      <>
        <Modal onClose={() => closed.push('a')}><h2>A</h2></Modal>
        <Modal onClose={() => closed.push('b')}><h2>B</h2></Modal>
      </>,
    );
    fireEvent.keyDown(document, { key: 'Escape' });
    expect(closed).toEqual(['b']);
  });
});
