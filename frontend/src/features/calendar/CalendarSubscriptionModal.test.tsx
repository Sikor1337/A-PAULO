import { render, screen } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import CalendarSubscriptionModal from './CalendarSubscriptionModal';

const state = vi.hoisted(() => ({
  hasActiveToken: false,
  feedUrl: undefined as string | undefined,
}));

vi.mock('@/hooks/useCalendar', () => ({
  useCalendarSubscription: () => ({
    status: { data: { has_active_token: state.hasActiveToken } },
    generate: {
      data: state.feedUrl ? { feed_url: state.feedUrl } : undefined,
      mutate: vi.fn(),
      isPending: false,
    },
    revoke: { mutate: vi.fn() },
  }),
}));

const JARGON = /\.ics|feed|token/i;

const textOutsideCode = (container: HTMLElement) => {
  const clone = container.cloneNode(true) as HTMLElement;
  clone.querySelectorAll('code').forEach((node) => node.remove());
  return clone.textContent ?? '';
};

describe('CalendarSubscriptionModal', () => {
  beforeEach(() => {
    state.hasActiveToken = false;
    state.feedUrl = undefined;
  });

  it('uses plain language before generating a link', () => {
    render(<CalendarSubscriptionModal onClose={vi.fn()} />);
    const text = textOutsideCode(document.body);

    expect(text).not.toMatch(JARGON);
    expect(text).toContain('Nowy adres wyłącza stary, ale nie usunie danych już pobranych');
  });

  it('uses plain language when the link is shown', () => {
    state.hasActiveToken = true;
    state.feedUrl = 'https://example.com/calendar/feed/abc.ics';
    render(<CalendarSubscriptionModal onClose={vi.fn()} />);

    expect(textOutsideCode(document.body)).not.toMatch(JARGON);
    expect(screen.getByText(state.feedUrl)).toBeInTheDocument();
  });

  it('uses plain language for an active link that cannot be shown again', () => {
    state.hasActiveToken = true;
    render(<CalendarSubscriptionModal onClose={vi.fn()} />);

    expect(textOutsideCode(document.body)).not.toMatch(JARGON);
    expect(screen.getByText(/Masz już aktywny link/)).toBeInTheDocument();
  });
});
