import { render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import VolunteerDrawer from './VolunteerDrawer';
import type { Volunteer } from '@/types';

let mockPhotoUrl: string | null = null;
vi.mock('@/hooks/useVolunteerPhoto', () => ({
  useVolunteerPhoto: () => ({ url: mockPhotoUrl, isLoading: false }),
}));
vi.mock('@/features/audit/HistoryButton', () => ({
  default: () => null,
  HistoryPanel: () => <div>Panel historii</div>,
  HistoryDialog: () => null,
}));

const volunteer = {
  id: 1,
  full_name: 'Anna Nowak',
  email: 'anna@example.com',
  phone: '123456789',
  status: 'Nowy',
  readiness: 'BRAK',
  functions: [],
  assigned_beneficiaries: [],
  assigned_groups: '',
  led_group: null,
  has_photo: true,
  photo_updated_at: '2026-01-01T10:00:00Z',
} as unknown as Volunteer;

describe('VolunteerDrawer', () => {
  it('test_drawer_shows_avatar with the photo when it is available', () => {
    mockPhotoUrl = 'blob:photo';
    render(<VolunteerDrawer volunteer={volunteer} onClose={vi.fn()} />);
    expect(screen.getByRole('img', { name: 'Zdjęcie: Anna Nowak' })).toHaveAttribute('src', 'blob:photo');
  });

  it('shows initials without a photo', () => {
    mockPhotoUrl = null;
    render(<VolunteerDrawer volunteer={{ ...volunteer, has_photo: false }} onClose={vi.fn()} />);
    expect(screen.getByText('AN')).toBeInTheDocument();
    expect(screen.queryByRole('img', { name: /Zdjęcie/ })).toBeNull();
  });
});
