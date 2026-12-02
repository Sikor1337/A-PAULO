import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import Pagination from './Pagination';

describe('Pagination', () => {
  it('test_pagination_boundaries', () => {
    const onChange = vi.fn();
    const { rerender } = render(<Pagination skip={0} limit={50} total={120} onChange={onChange} />);
    expect(screen.getByText('1–50 z 120')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Poprzednia strona' })).toBeDisabled();
    fireEvent.click(screen.getByRole('button', { name: 'Następna strona' }));
    expect(onChange).toHaveBeenCalledWith(50);

    rerender(<Pagination skip={100} limit={50} total={120} onChange={onChange} />);
    expect(screen.getByText('101–120 z 120')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Następna strona' })).toBeDisabled();
    fireEvent.click(screen.getByRole('button', { name: 'Poprzednia strona' }));
    expect(onChange).toHaveBeenLastCalledWith(50);

    rerender(<Pagination skip={0} limit={50} total={0} onChange={onChange} />);
    expect(screen.getByText('0–0 z 0')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Następna strona' })).toBeDisabled();
  });

  it('test_pagination_labels_accessible', () => {
    render(<Pagination skip={0} limit={50} total={10} onChange={vi.fn()} />);
    expect(screen.getByRole('navigation', { name: 'Paginacja' })).toBeInTheDocument();
    for (const name of ['Poprzednia strona', 'Następna strona']) {
      expect(screen.getByRole('button', { name })).toHaveClass('min-h-10');
    }
    expect(screen.getByText('1–10 z 10')).toHaveAttribute('aria-live', 'polite');
  });
});
