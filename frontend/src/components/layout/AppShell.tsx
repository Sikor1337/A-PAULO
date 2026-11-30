import { useState } from 'react';
import type { ReactNode } from 'react';
import { useLocation } from 'react-router-dom';
import { NavIcon } from '@/components/icons/NavIcons';
import Sidebar from '@/components/Sidebar';
import AccountMenu from '@/components/layout/AccountMenu';
import BottomNav from '@/components/layout/BottomNav';
import { resolveBreadcrumb } from '@/components/layout/navConfig';

interface AppShellProps {
  children: ReactNode;
  /** Extra classes for the content wrapper (the dashboard supplies its own dark panel). */
  cardClassName?: string;
}

/** Application chrome: sidebar, top bar with breadcrumb and account menu, content area. */
const AppShell = ({ children, cardClassName = '' }: AppShellProps) => {
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const { pathname } = useLocation();
  const crumb = resolveBreadcrumb(pathname);

  return (
    <div className="min-h-dvh bg-slate-50 text-slate-900">
      <Sidebar isOpen={sidebarOpen} onClose={() => setSidebarOpen(false)} />

      {sidebarOpen && (
        <button
          type="button"
          className="fixed inset-0 z-30 bg-black/50 lg:hidden"
          aria-label="Zamknij menu"
          onClick={() => setSidebarOpen(false)}
        />
      )}

      <div className="flex min-h-dvh flex-col lg:ml-[260px]">
        <header className="sticky top-0 z-20 flex h-14 shrink-0 items-center justify-between gap-3 border-b border-slate-200 bg-white px-4">
          <div className="flex min-w-0 items-center gap-3">
            <button
              type="button"
              onClick={() => setSidebarOpen(true)}
              className="flex h-10 w-10 items-center justify-center rounded-lg border border-slate-200 text-slate-700 hover:bg-slate-100 lg:hidden"
              aria-label="Otwórz menu"
            >
              <NavIcon name="menu" size={20} />
            </button>
            <nav aria-label="Okruszki" className="min-w-0 truncate text-sm text-slate-600">
              {crumb.section && <span className="hidden lg:inline">{crumb.section} › </span>}
              <span className="font-semibold text-slate-900">{crumb.title}</span>
            </nav>
          </div>
          <AccountMenu />
        </header>

        <main className="flex-1 p-4 pb-24 lg:p-6 lg:pb-6">
          <div className={cardClassName}>{children}</div>
        </main>
        <BottomNav onMore={() => setSidebarOpen(true)} />
      </div>
    </div>
  );
};

export default AppShell;
