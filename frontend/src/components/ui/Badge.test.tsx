import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import Badge from './Badge';

describe('Badge', () => {
  it('test_badge_renders_text_and_tone', () => {
    render(<Badge tone="success">Obecny</Badge>);
    const badge = screen.getByText('Obecny');
    expect(badge.className).toContain('text-green-800');
    expect(badge.className).not.toContain('text-[10px]');
  });

  it('falls back to neutral tone', () => {
    render(<Badge>Inny</Badge>);
    expect(screen.getByText('Inny').className).toContain('text-slate-700');
  });
});
