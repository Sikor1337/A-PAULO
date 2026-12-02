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
  /** Desktop only: hides the sidebar off-screen. */
  collapsed?: boolean;
  onToggleCollapsed?: () => void;
}

const linkClass = ({ isActive }: { isActive: boolean }) =>
  `flex min-h-11 w-full items-center gap-3 rounded-lg px-3 py-2 text-sm transition-colors ${
    isActive ? 'bg-indigo-600 font-semibold text-white' : 'font-medium text-slate-300 hover:bg-white/10 hover:text-white'
  }`;

const Sidebar = ({ isOpen = true, onClose, collapsed = false, onToggleCollapsed }: SidebarProps) => {
  const status = useAuthStore((state) => state.user?.status);
  const permissions = useMyPermissions().data?.permissions ?? [];

  // Desktop rail: below `lg` the sidebar is always the full drawer, so every rail class is `lg:`-prefixed.
  const renderLink = (item: NavItem) => (
    <NavLink
      key={item.key}
      to={item.path}
      end={item.path === '/'}
      onClick={onClose}
      className={(state) => `${linkClass(state)}${collapsed ? ' lg:justify-center lg:px-0' : ''}`}
      title={collapsed ? item.name : undefined}
      aria-label={collapsed ? item.name : undefined}
    >
      <NavIcon name={item.icon} size={18} className="shrink-0" />
      <span className={`min-w-0 flex-1 truncate${collapsed ? ' lg:hidden' : ''}`}>{item.name}</span>
    </NavLink>
  );

  return (
    <aside
      className={`fixed left-0 top-0 z-40 flex h-dvh w-[260px] flex-col bg-[#1e2330] transition-[transform,width] duration-200 lg:translate-x-0 ${
        collapsed ? 'lg:w-[68px]' : ''
      } ${isOpen ? 'translate-x-0' : '-translate-x-full'}`}
      aria-label="Nawigacja"
    >
      <div className={`flex-1 overflow-y-auto overflow-x-hidden p-5${collapsed ? ' lg:px-3' : ''}`}>
        {/* Fixed row height: the toggle stays at the same vertical level when collapsed or expanded. */}
        <div className={`mb-6 flex h-10 items-center justify-between gap-3 text-white${collapsed ? ' lg:justify-center' : ''}`}>
          <div className={`min-w-0 leading-tight${collapsed ? ' lg:hidden' : ''}`}>
            <span className="block truncate font-bold tracking-tight">PROJEKT A PAULO</span>
            <span className="block text-xs font-medium text-slate-400">Wolontariat</span>
          </div>
          <button
            type="button"
            onClick={onToggleCollapsed}
            className="hidden h-7 w-7 shrink-0 items-center justify-center rounded-md text-slate-400 transition-colors hover:bg-white/10 hover:text-white focus-visible:outline focus-visible:outline-2 focus-visible:outline-indigo-400 lg:flex"
            aria-label={collapsed ? 'Rozwiń menu' : 'Zwiń menu'}
            aria-expanded={!collapsed}
            title={collapsed ? 'Rozwiń menu' : 'Zwiń menu'}
          >
            <NavIcon name="panelLeft" size={16} />
          </button>
          <button
            type="button"
            onClick={onClose}
            className="rounded-md px-2 py-1 text-xl leading-none text-slate-300 hover:bg-white/10 hover:text-white lg:hidden"
            aria-label="Zamknij menu"
          >
            &times;
          </button>
        </div>

        <nav aria-label="Menu główne" className={`space-y-6${collapsed ? ' lg:space-y-3' : ''}`}>
          <div className="space-y-0.5">{renderLink(NAV_HOME)}</div>
          {NAV_SECTIONS.map((section) => {
            const items = filterNavItems(section.items, permissions, status);
            if (items.length === 0) return null;
            return (
              <div key={section.title}>
                <h3
                  className={`mb-2 px-3 text-xs font-semibold uppercase tracking-wider text-slate-400${collapsed ? ' lg:hidden' : ''}`}
                >
                  {section.title}
                </h3>
                {collapsed && <div className="mx-2 mb-2 hidden border-t border-white/10 lg:block" aria-hidden="true" />}
                <div className="space-y-0.5">{items.map(renderLink)}</div>
              </div>
            );
          })}
        </nav>
      </div>

      <div className="shrink-0 border-t border-white/10 p-3">
        <AccountMenu onAction={onClose} compact={collapsed} />
      </div>
    </aside>
  );
};

export default Sidebar;
