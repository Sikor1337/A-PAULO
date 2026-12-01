import { fireEvent, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import ExpandableText from './ExpandableText';

const mockLayout = (scrollHeight: number, clientHeight: number) => {
  vi.spyOn(HTMLElement.prototype, 'scrollHeight', 'get').mockReturnValue(scrollHeight);
  vi.spyOn(HTMLElement.prototype, 'clientHeight', 'get').mockReturnValue(clientHeight);
};

describe('ExpandableText', () => {
  afterEach(() => vi.restoreAllMocks());

  it('shows the empty label without a toggle when there is no text', () => {
    render(<ExpandableText text="" emptyLabel="—" />);
    expect(screen.getByText('—')).toBeInTheDocument();
    expect(screen.queryByRole('button')).toBeNull();
  });

  it('has no toggle when the text fits', () => {
    mockLayout(40, 40);
    render(<ExpandableText text="Krótki tekst" />);
    expect(screen.queryByRole('button')).toBeNull();
  });

  it('shows a toggle for clamped text and expands and collapses it', () => {
    mockLayout(120, 40);
    render(<ExpandableText text={'długi tekst '.repeat(30)} />);
    const toggle = screen.getByRole('button', { name: 'Pokaż cały tekst' });
    expect(toggle).toHaveAttribute('aria-expanded', 'false');
    fireEvent.click(toggle);
    const collapse = screen.getByRole('button', { name: 'Zwiń tekst' });
    expect(collapse).toHaveAttribute('aria-expanded', 'true');
    fireEvent.click(collapse);
    expect(screen.getByRole('button', { name: 'Pokaż cały tekst' })).toBeInTheDocument();
  });
});
