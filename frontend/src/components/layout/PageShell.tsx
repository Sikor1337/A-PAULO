import type { ReactNode } from 'react';
import AppShell from '@/components/layout/AppShell';

interface PageShellProps {
  children: ReactNode;
  /** Extra classes for the content wrapper. */
  cardClassName?: string;
}

/** Stable entry point for protected pages; delegates to AppShell. */
const PageShell = ({ children, cardClassName }: PageShellProps) => (
  <AppShell cardClassName={cardClassName}>{children}</AppShell>
);

export default PageShell;
