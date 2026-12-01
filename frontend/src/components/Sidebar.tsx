import { NavLink } from 'react-router-dom';
import { NavIcon } from '@/components/icons/NavIcons';
import AccountMenu from '@/components/layout/AccountMenu';
import { NAV_HOME, NAV_SECTIONS, filterNavItems } from '@/components/layout/navConfig';
import type { NavItem } from '@/components/layout/navConfig';
import { useMyPermissions } from '@/hooks/usePermissions';
import { useAuthStore } from '@/stores/authStore';

interface SidebarProps {
  isOpen?: boolean;
  onClose?: () => void;
}

const linkClass = ({ isActive }: { isActive: boolean }) =>
  `flex min-h-11 w-full items-center gap-3 rounded-lg px-3 py-2 text-sm transition-colors ${
    isActive ? 'bg-indigo-600 font-semibold text-white' : 'font-medium text-slate-300 hover:bg-white/10 hover:text-white'
  }`;

const Sidebar = ({ isOpen = true, onClose }: SidebarProps) => {
  const status = useAuthStore((state) => state.user?.status);
  const permissions = useMyPermissions().data?.permissions ?? [];

  const renderLink = (item: NavItem) => (
    <NavLink key={item.key} to={item.path} end={item.path === '/'} onClick={onClose} className={linkClass}>
      <NavIcon name={item.icon} size={18} />
      <span className="min-w-0 flex-1 truncate">{item.name}</span>
    </NavLink>
  );

  return (
    <aside
      className={`fixed left-0 top-0 z-40 flex h-dvh w-[260px] flex-col bg-[#1e2330] transition-transform duration-200 lg:translate-x-0 ${
        isOpen ? 'translate-x-0' : '-translate-x-full'
      }`}
      aria-label="Nawigacja"
    >
      <div className="flex-1 overflow-y-auto p-5">
        <div className="mb-6 flex items-center justify-between gap-3 text-white">
          <div className="leading-tight">
            <span className="block font-bold tracking-tight">A PAULO</span>
            <span className="block text-xs font-medium text-slate-400">Wolontariat v1.0</span>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-md px-2 py-1 text-xl leading-none text-slate-300 hover:bg-white/10 hover:text-white lg:hidden"
            aria-label="Zamknij menu"
          >
            &times;
          </button>
        </div>

        <nav aria-label="Menu główne" className="space-y-6">
          <div className="space-y-0.5">{renderLink(NAV_HOME)}</div>
          {NAV_SECTIONS.map((section) => {
            const items = filterNavItems(section.items, permissions, status);
            if (items.length === 0) return null;
            return (
              <div key={section.title}>
                <h3 className="mb-2 px-3 text-xs font-semibold uppercase tracking-wider text-slate-400">{section.title}</h3>
                <div className="space-y-0.5">{items.map(renderLink)}</div>
              </div>
            );
          })}
        </nav>
      </div>

      <div className="shrink-0 border-t border-white/10 p-3">
        <AccountMenu onAction={onClose} />
      </div>
    </aside>
  );
};

export default Sidebar;
