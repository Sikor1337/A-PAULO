import { NavLink } from 'react-router-dom';
import { NavIcon } from '@/components/icons/NavIcons';
import { NAV_SECTIONS, filterNavItems } from '@/components/layout/navConfig';
import { useMyPermissions } from '@/hooks/usePermissions';
import { useAuthStore } from '@/stores/authStore';

const BOTTOM_KEYS = ['volunteers', 'beneficiaries', 'groups', 'calendar'];

interface BottomNavProps {
  /** Opens the full navigation drawer. */
  onMore: () => void;
}

const itemClass = (isActive: boolean) =>
  `flex min-h-11 flex-1 flex-col items-center justify-center gap-0.5 px-1 py-1.5 text-xs font-medium ${
    isActive ? 'text-indigo-700' : 'text-slate-600'
  }`;

/** Phone-only bottom bar: the most used destinations plus a "⋯" button for the full menu. */
const BottomNav = ({ onMore }: BottomNavProps) => {
  const status = useAuthStore((state) => state.user?.status);
  const permissions = useMyPermissions().data?.permissions ?? [];
  const items = filterNavItems(
    NAV_SECTIONS.flatMap((section) => section.items).filter((item) => BOTTOM_KEYS.includes(item.key)),
    permissions,
    status,
  );

  return (
    <nav
      aria-label="Menu dolne"
      className="fixed inset-x-0 bottom-0 z-30 flex border-t border-slate-200 bg-white lg:hidden"
    >
      {items.map((item) => (
        <NavLink key={item.key} to={item.path} className={({ isActive }) => itemClass(isActive)}>
          <NavIcon name={item.icon} size={20} />
          {item.name}
        </NavLink>
      ))}
      <button type="button" onClick={onMore} aria-label="Więcej" className={itemClass(false)}>
        <svg width="20" height="20" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
          <circle cx="5" cy="12" r="2" />
          <circle cx="12" cy="12" r="2" />
          <circle cx="19" cy="12" r="2" />
        </svg>
      </button>
    </nav>
  );
};

export default BottomNav;
