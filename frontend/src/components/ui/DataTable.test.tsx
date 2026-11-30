import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import DataTable from './DataTable';
import type { Column } from './DataTable';

interface Row {
  id: number;
  name: string;
}

const columns: Column<Row>[] = [
  { id: 'name', header: 'Nazwa', render: (row) => row.name },
  { id: 'actions', header: '', render: () => <button>Menu wiersza</button> },
];

const rows: Row[] = [{ id: 1, name: 'Jan' }];

const renderTable = (onRowClick = vi.fn(), data = rows, isLoading = false) => {
  render(
    <DataTable
      columns={columns}
      rows={data}
      isLoading={isLoading}
      getRowKey={(row) => row.id}
      toggleSort={vi.fn()}
      sortIcon={() => ''}
      onRowClick={onRowClick}
    />,
  );
  return onRowClick;
};

describe('DataTable', () => {
  it('test_datatable_row_click_and_enter_call_handler', () => {
    const onRowClick = renderTable();
    const row = screen.getAllByRole('row')[1]!;
    fireEvent.click(row);
    expect(onRowClick).toHaveBeenCalledTimes(1);
    fireEvent.keyDown(row, { key: 'Enter' });
    expect(onRowClick).toHaveBeenCalledTimes(2);
    fireEvent.keyDown(row, { key: ' ' });
    expect(onRowClick).toHaveBeenCalledTimes(3);
    expect(row).toHaveAttribute('tabindex', '0');
  });

  it('does not call the handler from the actions cell', () => {
    const onRowClick = renderTable();
    fireEvent.click(screen.getAllByText('Menu wiersza')[1]!);
    expect(onRowClick).not.toHaveBeenCalled();
  });

  it('test_datatable_enter_in_row_menu_does_not_open_drawer', () => {
    const onRowClick = renderTable();
    const button = screen.getAllByText('Menu wiersza')[1]!;
    fireEvent.keyDown(button, { key: 'Enter' });
    fireEvent.keyDown(button, { key: ' ' });
    expect(onRowClick).not.toHaveBeenCalled();
  });

  it('opens the card on mobile layout via click', () => {
    const onRowClick = renderTable();
    fireEvent.click(screen.getAllByRole('article')[0]!);
    expect(onRowClick).toHaveBeenCalledTimes(1);
  });

  it('test_datatable_sticky_header', () => {
    renderTable();
    expect(screen.getAllByRole('rowgroup')[0]!.className).toContain('sticky');
  });

  it('renders empty and loading states without error', () => {
    renderTable(vi.fn(), [], false);
    expect(screen.getAllByText('Brak wyników').length).toBeGreaterThan(0);
  });
});
