import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import type { RecruitmentSubmission } from '@/types';
import CandidateDrawer from './CandidateDrawer';

vi.mock('@/hooks/usePanelWidth', () => ({
  usePanelWidth: () => ({ width: 400, isDragging: false, handleProps: {} }),
}));

const submission: RecruitmentSubmission = {
  id: 7, user_id: 17, full_name: 'Anna Kowalska', email: 'anna@example.com', phone: '123456789',
  social_link: '', availability: '',
  answers: [{ key: 'why', label: 'Motywacja', field_type: 'textarea', value: 'Chcę pomagać' }],
  status: 'ONBOARDING', return_reason: null, decision_comment: null, volunteer_id: null,
  onboarding_meetings: [
    { meeting_type: 'CHARISM', attended_at: '2026-07-02T10:00:00Z' },
    { meeting_type: 'COMMUNITY', attended_at: '2026-07-02T10:00:00Z' },
    { meeting_type: 'ADMINISTRATION', attended_at: '2026-07-02T10:00:00Z' },
    { meeting_type: 'ACTIVITY', attended_at: null },
  ],
  submitted_at: '2026-06-30T10:00:00Z', status_changed_at: '2026-07-01T10:00:00Z',
  created_at: '2026-06-30T10:00:00Z', updated_at: '2026-07-02T10:00:00Z',
};

const handlers = () => ({
  onClose: vi.fn(), onAttendanceChange: vi.fn(), onStartOnboarding: vi.fn(),
  onAccept: vi.fn(), onReject: vi.fn(), onReturn: vi.fn(), onRestore: vi.fn(),
});

describe('CandidateDrawer', () => {
  it('blocks acceptance until all meetings are done', () => {
    const { rerender } = render(<CandidateDrawer submission={submission} canManage {...handlers()} />);

    expect(screen.getByRole('button', { name: 'Przyjmij jako wolontariusza' })).toBeDisabled();

    rerender(<CandidateDrawer
      submission={{
        ...submission,
        onboarding_meetings: submission.onboarding_meetings.map((item) => ({ ...item, attended_at: '2026-07-03T10:00:00Z' })),
      }}
      canManage
      {...handlers()}
    />);
    expect(screen.getByRole('button', { name: 'Przyjmij jako wolontariusza' })).toBeEnabled();
  });

  it('reports attendance changes and exposes answers on a second tab', () => {
    const props = handlers();
    render(<CandidateDrawer submission={submission} canManage {...props} />);

    fireEvent.click(screen.getByRole('checkbox', { name: /Działanie/ }));
    expect(props.onAttendanceChange).toHaveBeenCalledWith(submission, 'ACTIVITY', true);

    fireEvent.click(screen.getByRole('tab', { name: 'Odpowiedzi' }));
    expect(screen.getByText('Chcę pomagać')).toBeInTheDocument();
  });

  it('offers start-onboarding and return for new submissions, but not rejection', () => {
    const props = handlers();
    render(<CandidateDrawer submission={{ ...submission, status: 'SUBMITTED', onboarding_meetings: [] }} canManage {...props} />);

    fireEvent.click(screen.getByRole('button', { name: 'Przenieś do wdrażania' }));
    expect(props.onStartOnboarding).toHaveBeenCalled();
    expect(screen.getByRole('button', { name: 'Zwróć do poprawy' })).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Odrzuć' })).not.toBeInTheDocument();
  });

  it('hides every action without manage permission', () => {
    render(<CandidateDrawer submission={submission} canManage={false} {...handlers()} />);

    expect(screen.queryByRole('button', { name: 'Przyjmij jako wolontariusza' })).not.toBeInTheDocument();
    expect(screen.getByRole('checkbox', { name: /Działanie/ })).toBeDisabled();
  });
});
