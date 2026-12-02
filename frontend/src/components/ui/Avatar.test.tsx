import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import Avatar from './Avatar';

describe('Avatar', () => {
  it('test_avatar_falls_back_to_initials without a photo', () => {
    render(<Avatar name="Anna Nowak" />);
    expect(screen.getByText('AN')).toBeInTheDocument();
    expect(screen.queryByRole('img', { name: /Zdjęcie/ })).toBeNull();
  });

  it('shows the photo when a source is available', () => {
    render(<Avatar name="Anna Nowak" src="blob:photo" />);
    expect(screen.getByRole('img', { name: 'Zdjęcie: Anna Nowak' })).toHaveAttribute('src', 'blob:photo');
    expect(screen.queryByText('AN')).toBeNull();
  });

  it('falls back to initials when the image fails to load', () => {
    render(<Avatar name="Anna Nowak" src="blob:broken" />);
    fireEvent.error(screen.getByRole('img', { name: 'Zdjęcie: Anna Nowak' }));
    expect(screen.getByText('AN')).toBeInTheDocument();
  });

  it('uses one initial for a single word and a placeholder for an empty name', () => {
    const { rerender } = render(<Avatar name="Zofia" />);
    expect(screen.getByText('Z')).toBeInTheDocument();
    rerender(<Avatar name="  " />);
    expect(screen.getByText('?')).toBeInTheDocument();
  });

  it('uses the first and last word of a longer name', () => {
    render(<Avatar name="jan maria kowalski" />);
    expect(screen.getByText('JK')).toBeInTheDocument();
  });
});
