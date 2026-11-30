import type { ReactNode } from 'react';

export type BadgeTone = 'neutral' | 'success' | 'warning' | 'danger' | 'info';

interface BadgeProps {
  children: ReactNode;
  tone?: BadgeTone;
  className?: string;
}

const TONE_CLASSES: Record<BadgeTone, string> = {
  neutral: 'bg-slate-100 text-slate-700',
  success: 'bg-green-100 text-green-800',
  warning: 'bg-amber-100 text-amber-800',
  danger: 'bg-red-100 text-red-800',
  info: 'bg-sky-100 text-sky-800',
};

/** Small status pill: always text plus color, never color alone. */
const Badge = ({ children, tone = 'neutral', className = '' }: BadgeProps) => (
  <span
    className={`inline-flex items-center rounded px-2 py-0.5 text-xs font-semibold ${TONE_CLASSES[tone]} ${className}`}
  >
    {children}
  </span>
);

export default Badge;
