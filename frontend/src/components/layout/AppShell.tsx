import { useState } from 'react';
import type { ReactNode } from 'react';
import { useLocation } from 'react-router-dom';
import { NavIcon } from '@/components/icons/NavIcons';
import Sidebar from '@/components/Sidebar';
import BottomNav from '@/components/layout/BottomNav';
import { resolveBreadcrumb } from '@/components/layout/navConfig';

interface AppShellProps {
  children: ReactNode;
  /** Extra classes for the content wrapper (the dashboard supplies its own dark panel). */
  cardClassName?: string;
}

/** Application chrome: sidebar, top bar with breadcrumb, content area. */
const COLLAPSED_KEY = 'a-paulo:sidebar-collapsed';

const AppShell = ({ children, cardClassName = '' }: AppShellProps) => {
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [collapsed, setCollapsed] = useState(() => {
    try {
      return localStorage.getItem(COLLAPSED_KEY) === '1';
    } catch {
      return false;
    }
  });

  const toggleCollapsed = () => {
    setCollapsed((prev) => {
      const next = !prev;
      try {
        localStorage.setItem(COLLAPSED_KEY, next ? '1' : '0');
      } catch {
        // Storage unavailable: the preference just won't persist.
      }
      return next;
    });
  };
  const { pathname } = useLocation();
  const crumb = resolveBreadcrumb(pathname);

  return (
    <div className="min-h-dvh bg-slate-50 text-slate-900">
      <Sidebar collapsed={collapsed} onToggleCollapsed={toggleCollapsed} isOpen={sidebarOpen} onClose={() => setSidebarOpen(false)} />

      {sidebarOpen && (
        <button
          type="button"
          className="fixed inset-0 z-30 bg-black/50 lg:hidden"
          aria-label="Zamknij menu"
          onClick={() => setSidebarOpen(false)}
        />
      )}

      <div className={`flex min-h-dvh flex-col transition-[margin] duration-200 ${collapsed ? 'lg:ml-[68px]' : 'lg:ml-[260px]'}`}>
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
              <span className="text-base font-bold text-slate-900">{crumb.title}</span>
            </nav>
          </div>
        </header>

        <main className="flex-1 p-4 pb-24 lg:px-6 lg:py-4">
          <div className={cardClassName}>{children}</div>
        </main>
        <BottomNav onMore={() => setSidebarOpen(true)} />
      </div>
    </div>
  );
};

export default AppShell;
