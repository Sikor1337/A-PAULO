import { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { useNavigate } from 'react-router-dom';
import { NavIcon } from '@/components/icons/NavIcons';
import type { NavIconName } from '@/components/icons/NavIcons';
import GuideModal from '@/features/guide/GuideModal';
import { useMyPermissions } from '@/hooks/usePermissions';
import { useAuthStore } from '@/stores/authStore';
import type { PermissionCode } from '@/types';

interface MenuEntry {
  key: string;
  label: string;
  icon: NavIconName;
  permission?: PermissionCode;
  danger?: boolean;
  onSelect: () => void;
}

/** Account dropdown in the top bar: profile, guide, bug report, departure survey, logout. */
const AccountMenu = () => {
  const navigate = useNavigate();
  const user = useAuthStore((state) => state.user);
  const logout = useAuthStore((state) => state.logout);
  const permissions = useMyPermissions().data?.permissions ?? [];
  const [open, setOpen] = useState(false);
  const [guideOpen, setGuideOpen] = useState(false);
  const rootRef = useRef<HTMLDivElement>(null);
  const triggerRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (!open) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setOpen(false);
        triggerRef.current?.focus();
      }
    };
    const onPointerDown = (event: MouseEvent) => {
      if (rootRef.current && !rootRef.current.contains(event.target as Node)) setOpen(false);
    };
    document.addEventListener('keydown', onKeyDown);
    document.addEventListener('mousedown', onPointerDown);
    return () => {
      document.removeEventListener('keydown', onKeyDown);
      document.removeEventListener('mousedown', onPointerDown);
    };
  }, [open]);

  const entries: MenuEntry[] = [
    { key: 'profile', label: 'Moje konto', icon: 'user', onSelect: () => navigate('/profile') },
    { key: 'guide', label: 'Przewodnik', icon: 'help', onSelect: () => setGuideOpen(true) },
    {
      key: 'bug',
      label: 'Zgłoś błąd',
      icon: 'bug',
      permission: 'CAN_SUBMIT_BUG_REPORTS',
      onSelect: () => navigate('/bug-reports'),
    },
    {
      key: 'survey',
      label: 'Ankieta odejścia',
      icon: 'logout',
      permission: 'CAN_SUBMIT_DEPARTURE_SURVEY',
      onSelect: () => navigate('/departure-survey'),
    },
    {
      key: 'logout',
      label: 'Wyloguj',
      icon: 'logout',
      danger: true,
      onSelect: () => {
        logout();
        navigate('/login', { replace: true });
      },
    },
  ];
  const visible = entries.filter((entry) => !entry.permission || permissions.includes(entry.permission));

  const displayName = user?.first_name ? `${user.first_name} ${user.last_name ?? ''}`.trim() : (user?.email ?? '');
  const initial = (user?.first_name?.[0] || user?.email?.[0] || '?').toUpperCase();

  return (
    <div ref={rootRef} className="relative">
      <button
        ref={triggerRef}
        type="button"
        aria-haspopup="menu"
        aria-expanded={open}
        onClick={() => setOpen((value) => !value)}
        className="flex min-h-10 items-center gap-2 rounded-lg px-2 hover:bg-slate-100"
      >
        <span className="flex h-8 w-8 items-center justify-center rounded-full bg-indigo-600 text-sm font-bold text-white">
          {initial}
        </span>
        <span className="hidden max-w-40 truncate text-sm font-medium text-slate-700 sm:block">{displayName}</span>
        <NavIcon name="chevronDown" size={16} className="text-slate-600" />
      </button>
      {open && (
        <div role="menu" className="absolute right-0 z-40 mt-1 min-w-52 rounded-lg border border-slate-200 bg-white py-1 shadow-lg">
          {visible.map((entry) => (
            <button
              key={entry.key}
              type="button"
              role="menuitem"
              onClick={() => {
                setOpen(false);
                entry.onSelect();
              }}
              className={`flex min-h-10 w-full items-center gap-2 px-4 py-2 text-left text-sm hover:bg-slate-100 ${
                entry.danger ? 'text-rose-700' : 'text-slate-700'
              }`}
            >
              <NavIcon name={entry.icon} size={16} />
              {entry.label}
            </button>
          ))}
        </div>
      )}
      {guideOpen && createPortal(<GuideModal onClose={() => setGuideOpen(false)} />, document.body)}
    </div>
  );
};

export default AccountMenu;
