import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import EventForm from './EventForm';

vi.mock('@/hooks/useUnsavedChanges', () => ({
  useUnsavedChanges: () => () => true,
}));

describe('EventForm', () => {
  it('test_sets_both_dates_to_the_clicked_day_for_an_all_day_event', async () => {
    render(
      <EventForm
        event={null}
        initialDate={new Date(2026, 6, 10, 14, 30)}
        isPending={false}
        onCancel={vi.fn()}
        onSave={vi.fn()}
      />,
    );

    fireEvent.click(screen.getByLabelText('Cały dzień'));

    await waitFor(() => {
      expect(screen.getByLabelText('Początek')).toHaveValue('2026-07-10');
      expect(screen.getByLabelText('Koniec')).toHaveValue('2026-07-10');
    });
  });

  it('test_event_form_has_no_timezone_field_and_sends_no_timezone', async () => {
    const onSave = vi.fn();
    render(
      <EventForm
        event={null}
        initialDate={new Date(2026, 6, 10, 14, 30)}
        isPending={false}
        onCancel={vi.fn()}
        onSave={onSave}
      />,
    );

    expect(screen.queryByLabelText('Strefa czasowa')).toBeNull();
    fireEvent.change(screen.getByLabelText('Tytuł'), { target: { value: 'Dyżur' } });
    fireEvent.click(screen.getByRole('button', { name: 'Zapisz' }));

    await waitFor(() => expect(onSave).toHaveBeenCalled());
    expect(onSave.mock.calls[0]?.[0]).not.toHaveProperty('timezone');
  });

  it('test_adds_an_end_date_to_a_recurrence_rule', async () => {
    const onSave = vi.fn();
    render(
      <EventForm
        event={null}
        initialDate={new Date(2026, 6, 10, 14, 30)}
        isPending={false}
        onCancel={vi.fn()}
        onSave={onSave}
      />,
    );

    fireEvent.change(screen.getByLabelText('Tytuł'), { target: { value: 'Dyżur' } });
    fireEvent.change(screen.getByLabelText('Powtarzanie'), { target: { value: 'FREQ=DAILY' } });
    fireEvent.change(screen.getByLabelText('Powtarzaj do'), { target: { value: '2026-07-31' } });
    fireEvent.click(screen.getByRole('button', { name: 'Zapisz' }));

    await waitFor(() => {
      expect(onSave).toHaveBeenCalledWith(expect.objectContaining({
        recurrence_rule: 'FREQ=DAILY;UNTIL=20260731T235959Z',
      }));
    });
  });
});
