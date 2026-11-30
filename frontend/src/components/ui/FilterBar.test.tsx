import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import FilterBar from './FilterBar';

const baseProps = {
  search: { value: '', onChange: vi.fn(), placeholder: 'Szukaj podopiecznego' },
  chips: [],
  onClearAll: vi.fn(),
};

describe('FilterBar', () => {
  it('test_filterbar_filters_popover_closes_on_escape_and_returns_focus', () => {
    render(
      <FilterBar {...baseProps}>
        <label>
          Grupa
          <select />
        </label>
      </FilterBar>,
    );
    const trigger = screen.getByRole('button', { name: 'Filtry' });
    fireEvent.click(trigger);
    expect(screen.getByLabelText('Grupa')).toBeInTheDocument();
    fireEvent.keyDown(document, { key: 'Escape' });
    expect(screen.queryByLabelText('Grupa')).toBeNull();
    expect(trigger).toHaveFocus();

    fireEvent.click(trigger);
    fireEvent.mouseDown(document.body);
    expect(screen.queryByLabelText('Grupa')).toBeNull();
  });

  it('test_filterbar_shows_chips_and_clear_all', () => {
    const onRemove = vi.fn();
    const onClearAll = vi.fn();
    render(
      <FilterBar
        {...baseProps}
        onClearAll={onClearAll}
        chips={[
          { key: 'group', label: 'Grupa: A', onRemove },
          { key: 'bo', label: 'BO: NIE', onRemove: vi.fn() },
        ]}
      />,
    );
    expect(screen.getByText('Grupa: A')).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'Usuń filtr: Grupa: A' }));
    expect(onRemove).toHaveBeenCalled();
    fireEvent.click(screen.getByRole('button', { name: 'Wyczyść filtry' }));
    expect(onClearAll).toHaveBeenCalled();
  });

  it('hides clear-all without chips and supports segmented + search', () => {
    const onChange = vi.fn();
    const onSearch = vi.fn();
    render(
      <FilterBar
        {...baseProps}
        search={{ ...baseProps.search, onChange: onSearch }}
        segmented={{
          value: 'obecni',
          options: [
            { value: 'obecni', label: 'Obecni' },
            { value: 'wszyscy', label: 'Wszyscy' },
          ],
          onChange,
        }}
      />,
    );
    expect(screen.queryByRole('button', { name: 'Wyczyść filtry' })).toBeNull();
    expect(screen.getByRole('button', { name: 'Obecni' })).toHaveAttribute('aria-pressed', 'true');
    fireEvent.click(screen.getByRole('button', { name: 'Wszyscy' }));
    expect(onChange).toHaveBeenCalledWith('wszyscy');
    fireEvent.change(screen.getByLabelText('Szukaj podopiecznego'), { target: { value: 'ab' } });
    expect(onSearch).toHaveBeenCalledWith('ab');
  });
});
