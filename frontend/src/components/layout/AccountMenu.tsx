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

interface AccountMenuProps {
  /** Called when a menu entry is chosen (the phone sidebar closes itself here). */
  onAction?: () => void;
  /** Desktop icon rail: show only the avatar. */
  compact?: boolean;
}

/** Account menu at the bottom of the sidebar: profile, guide, bug report, logout. */
const AccountMenu = ({ onAction, compact = false }: AccountMenuProps) => {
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
        title={compact ? displayName : undefined}
        className={
          compact
            ? 'flex min-h-11 w-full items-center gap-3 rounded-lg px-2 text-left hover:bg-white/10 lg:justify-center lg:px-0'
            : 'flex min-h-11 w-full items-center gap-3 rounded-lg px-2 text-left hover:bg-white/10'
        }
      >
        <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-indigo-600 text-sm font-bold text-white">
          {initial}
        </span>
        <span
          className={
            compact
              ? 'min-w-0 flex-1 truncate text-sm font-medium text-slate-200 lg:hidden'
              : 'min-w-0 flex-1 truncate text-sm font-medium text-slate-200'
          }
        >
          {displayName}
        </span>
        <NavIcon
          name="chevronDown"
          size={16}
          className={compact ? 'shrink-0 rotate-180 text-slate-400 lg:hidden' : 'shrink-0 rotate-180 text-slate-400'}
        />
      </button>
      {open && (
        <div role="menu" className={
          compact
            ? 'absolute inset-x-0 bottom-full z-40 mb-1 rounded-lg border border-slate-200 bg-white py-1 shadow-lg lg:right-auto lg:w-48'
            : 'absolute inset-x-0 bottom-full z-40 mb-1 rounded-lg border border-slate-200 bg-white py-1 shadow-lg'
        }>
          {visible.map((entry) => (
            <button
              key={entry.key}
              type="button"
              role="menuitem"
              onClick={() => {
                setOpen(false);
                onAction?.();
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
