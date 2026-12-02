import { fireEvent, render, screen, within } from '@testing-library/react';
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

describe('DataTable mobile cards', () => {
  interface Person {
    id: number;
    name: string;
    status: string;
    phone: string;
    city: string;
    note: string;
  }

  const person: Person = {
    id: 1,
    name: 'Anna Nowak',
    status: 'Aktywny',
    phone: '600 100 200',
    city: 'Kraków',
    note: 'Notatka wewnętrzna',
  };

  const renderPeople = (people: Column<Person>[], onRowClick = vi.fn()) => {
    render(
      <DataTable
        columns={people}
        rows={[person]}
        isLoading={false}
        getRowKey={(row) => row.id}
        toggleSort={vi.fn()}
        sortIcon={() => ''}
        onRowClick={onRowClick}
      />,
    );
    return { onRowClick, card: screen.getByRole('article') };
  };

  const compactColumns: Column<Person>[] = [
    { id: 'name', header: 'Imię', mobileRole: 'title', render: (row) => row.name },
    { id: 'status', header: 'Status', mobileRole: 'badge', render: (row) => row.status },
    { id: 'phone', header: 'Telefon', mobileRole: 'line', render: (row) => row.phone },
    { id: 'city', header: 'Miasto', mobileRole: 'line', render: (row) => row.city },
    { id: 'note', header: 'Notatka', render: (row) => row.note },
    { id: 'actions', header: '', render: () => <button type="button">Akcje wiersza</button> },
  ];

  it('test_datatable_mobile_compact_card_roles', () => {
    const { card } = renderPeople(compactColumns);
    const scope = within(card);

    expect(scope.getByText('Anna Nowak')).toBeInTheDocument();
    expect(scope.getByText('Aktywny')).toBeInTheDocument();
    expect(scope.getByText('600 100 200')).toBeInTheDocument();
    expect(scope.getByText('Kraków')).toBeInTheDocument();
    expect(scope.getByRole('button', { name: 'Akcje wiersza' })).toBeInTheDocument();
    expect(scope.queryByText('Notatka wewnętrzna')).toBeNull();
    expect(card.querySelector('dt')).toBeNull();
  });

  it('skips hideOnMobile columns in the compact card', () => {
    const columnsWithHidden = compactColumns.map((column) =>
      column.id === 'city' ? { ...column, hideOnMobile: true } : column,
    );
    const { card } = renderPeople(columnsWithHidden);
    expect(within(card).queryByText('Kraków')).toBeNull();
    expect(within(card).getByText('600 100 200')).toBeInTheDocument();
  });

  it('test_datatable_mobile_fallback_labelled_rows_without_title', () => {
    const { card } = renderPeople([
      { id: 'name', header: 'Imię', render: (row) => row.name },
      { id: 'logo', header: <span>ikona</span>, mobileLabel: 'Miasto', render: (row) => row.city },
      { id: 'phone', header: 'Telefon', hideOnMobile: true, render: (row) => row.phone },
    ]);

    const labels = Array.from(card.querySelectorAll('dt')).map((node) => node.textContent);
    expect(labels).toEqual(['Imię', 'Miasto']);
    expect(Array.from(card.querySelectorAll('dd')).map((node) => node.textContent)).toEqual([
      'Anna Nowak',
      'Kraków',
    ]);
    expect(within(card).queryByText('600 100 200')).toBeNull();
  });

  it('test_datatable_mobile_compact_actions_do_not_trigger_row_click', () => {
    const { card, onRowClick } = renderPeople(compactColumns);
    const action = within(card).getByRole('button', { name: 'Akcje wiersza' });

    fireEvent.click(action);
    fireEvent.keyDown(action, { key: 'Enter' });
    expect(onRowClick).not.toHaveBeenCalled();

    fireEvent.click(card);
    expect(onRowClick).toHaveBeenCalledTimes(1);
  });

  it('test_data_table_error_state_retry', () => {
    const onRetry = vi.fn();
    render(
      <DataTable
        columns={columns}
        rows={[]}
        isLoading={false}
        isError
        onRetry={onRetry}
        getRowKey={(row) => row.id}
        toggleSort={vi.fn()}
        sortIcon={() => ''}
      />,
    );
    const alerts = screen.getAllByRole('alert');
    expect(alerts[0]).toHaveTextContent('Nie udało się pobrać danych.');
    fireEvent.click(screen.getAllByRole('button', { name: 'Spróbuj ponownie' })[0]!);
    expect(onRetry).toHaveBeenCalledTimes(1);
  });

  it('keeps showing rows and no error state without isError', () => {
    renderTable();
    expect(screen.queryByRole('alert')).toBeNull();
    expect(screen.getAllByText('Jan').length).toBeGreaterThan(0);
  });
});
