import { render, screen } from '@testing-library/react';
import type { ReactElement } from 'react';
import { MemoryRouter } from 'react-router-dom';
import { describe, expect, it, vi } from 'vitest';
import GroupNameCell from './GroupNameCell';

vi.mock('@/hooks/useGroups', () => ({
  useGroupList: () => ({
    data: [
      { id: 7, name: 'Grupa B', color: '#0f766e' },
      { id: 9, name: 'Grupa C', color: null },
    ],
  }),
}));

const renderCell = (ui: ReactElement) =>
  render(<MemoryRouter>{ui}</MemoryRouter>);

describe('GroupNameCell', () => {
  it('renders group colour and links to the group by known id', () => {
    renderCell(<GroupNameCell value="Grupa A" color="#1d4ed8" groupId={3} />);

    expect(screen.getByText('Grupa A').closest('a')).toHaveAttribute('href', '/groups?group=3');
    expect(screen.getByTestId('group-color')).toHaveStyle({ backgroundColor: '#1d4ed8' });
  });

  it('resolves id and colour by name and handles several groups', () => {
    renderCell(<GroupNameCell value="Grupa B, Grupa C" />);

    expect(screen.getByRole('link', { name: 'Grupa B' })).toHaveAttribute('href', '/groups?group=7');
    expect(screen.getByRole('link', { name: 'Grupa C' })).toHaveAttribute('href', '/groups?group=9');
    expect(screen.getAllByTestId('group-color')).toHaveLength(1);
    expect(screen.getAllByTestId('group-color-none')).toHaveLength(1);
  });

  it('renders a dash for an empty value', () => {
    renderCell(<GroupNameCell value={null} />);

    expect(screen.getByText('—')).toBeInTheDocument();
  });
});
