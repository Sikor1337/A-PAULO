import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import GroupNameCell from './GroupNameCell';

describe('GroupNameCell', () => {
  it('renders group colour', () => {
    render(<GroupNameCell value="Grupa A" color="#1d4ed8" />);

    expect(screen.getByText('Grupa A')).toBeInTheDocument();
    expect(screen.getByTestId('group-color')).toHaveStyle({ backgroundColor: '#1d4ed8' });
  });

  it('renders no marker without a colour and handles several groups', () => {
    render(<GroupNameCell value="Grupa A, Grupa B" />);

    expect(screen.queryByTestId('group-color')).not.toBeInTheDocument();
    expect(screen.getByText('Grupa B')).toBeInTheDocument();
  });

  it('renders a dash for an empty value', () => {
    render(<GroupNameCell value={null} />);

    expect(screen.getByText('—')).toBeInTheDocument();
  });
});
