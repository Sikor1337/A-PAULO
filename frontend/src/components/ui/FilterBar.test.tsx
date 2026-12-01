import { fireEvent, render, screen, within } from '@testing-library/react';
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

  describe('Kolumny menu', () => {
    const options = [
      { id: 'name', label: 'Nazwa', visible: true, locked: true },
      { id: 'phone', label: 'Telefon', visible: true, locked: false },
      { id: 'status', label: 'Status', visible: false, locked: false },
    ];

    it('test_filterbar_columns_menu_absent_without_prop', () => {
      render(
        <FilterBar {...baseProps}>
          <span>zawartość filtrów</span>
        </FilterBar>,
      );
      expect(screen.queryByRole('button', { name: 'Kolumny' })).toBeNull();
      expect(screen.getByRole('button', { name: 'Filtry' })).toBeInTheDocument();
    });

    it('test_filterbar_columns_menu_toggles_option', () => {
      const onToggle = vi.fn();
      render(<FilterBar {...baseProps} columns={{ options, onToggle }} />);

      const trigger = screen.getByRole('button', { name: 'Kolumny' });
      expect(trigger).toHaveAttribute('aria-expanded', 'false');
      fireEvent.click(trigger);
      expect(trigger).toHaveAttribute('aria-expanded', 'true');

      const group = screen.getByRole('group', { name: 'Widoczne kolumny' });
      expect(within(group).getByLabelText('Status')).not.toBeChecked();
      expect(within(group).getByLabelText('Telefon')).toBeChecked();

      fireEvent.click(within(group).getByLabelText('Telefon'));
      expect(onToggle).toHaveBeenCalledWith('phone');
    });

    it('test_filterbar_columns_menu_locked_option_disabled', () => {
      render(<FilterBar {...baseProps} columns={{ options, onToggle: vi.fn() }} />);
      fireEvent.click(screen.getByRole('button', { name: 'Kolumny' }));

      expect(screen.getByLabelText('Nazwa')).toBeDisabled();
      expect(screen.getByLabelText('Nazwa')).toBeChecked();
      expect(screen.getByLabelText('Telefon')).toBeEnabled();
    });

    it('test_filterbar_columns_menu_closes_on_escape_and_outside_click', () => {
      render(
        <FilterBar {...baseProps} columns={{ options, onToggle: vi.fn() }}>
          <span>zawartość filtrów</span>
        </FilterBar>,
      );
      const trigger = screen.getByRole('button', { name: 'Kolumny' });

      trigger.focus();
      fireEvent.click(trigger);
      expect(screen.getByRole('group', { name: 'Widoczne kolumny' })).toBeInTheDocument();
      screen.getByLabelText('Telefon').focus();
      fireEvent.keyDown(document, { key: 'Escape' });
      expect(screen.queryByRole('group', { name: 'Widoczne kolumny' })).toBeNull();
      expect(trigger).toHaveFocus();
      expect(screen.queryByText('zawartość filtrów')).toBeNull();

      fireEvent.click(trigger);
      expect(screen.getByRole('group', { name: 'Widoczne kolumny' })).toBeInTheDocument();
      fireEvent.mouseDown(document.body);
      expect(screen.queryByRole('group', { name: 'Widoczne kolumny' })).toBeNull();
    });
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
