import { useState } from 'react';
import MockIcon from './MockIcon';
import { Avatar, Note } from './MockPieces';
import { useMock } from './mockContext';
import { allMockNavItems, mockBottomNav, mockHome, mockNav, mockUserMenu, sectionOf } from './mockNav';

const NavButton = ({ itemKey, label, icon, badge, active, onSelect }: {
  itemKey: string;
  label: string;
  icon: Parameters<typeof MockIcon>[0]['name'];
  badge?: number;
  active: boolean;
  onSelect: (key: string) => void;
}) => (
  <button
    type="button"
    onClick={() => onSelect(itemKey)}
    aria-current={active ? 'page' : undefined}
    className={`flex min-h-10 w-full items-center gap-3 rounded-lg px-3 text-left text-sm font-medium transition-colors focus-visible:outline-2 focus-visible:outline-indigo-300 ${
      active ? 'bg-white/10 text-white' : 'text-slate-300 hover:bg-white/5 hover:text-white'
    }`}
  >
    <MockIcon name={icon} size={18} />
    <span className="min-w-0 flex-1 truncate">{label}</span>
    {badge ? <span className="rounded-full bg-rose-500 px-1.5 text-xs font-semibold text-white">{badge}</span> : null}
  </button>
);

/** Proposed left navigation (finding #1). Rendered as the desktop sidebar and the phone drawer. */
export const MockSidebar = ({ active, onSelect }: { active: string; onSelect: (key: string) => void }) => (
  <nav aria-label="Nawigacja główna" className="relative flex h-full flex-col bg-[#1e2330] text-white">
    <Note n={1} className="right-3 top-4" />
    <div className="flex items-center gap-2.5 px-4 py-4">
      <span className="flex size-8 items-center justify-center rounded-lg bg-indigo-500 text-white"><MockIcon name="heart" size={18} /></span>
      <span className="text-sm font-semibold tracking-tight">A-PAULO</span>
    </div>
    <div className="flex-1 space-y-5 overflow-y-auto px-3 pb-4">
      <NavButton itemKey={mockHome.key} label={mockHome.label} icon={mockHome.icon} active={active === mockHome.key} onSelect={onSelect} />
      {mockNav.map((section) => (
        <div key={section.title}>
          <p className="mb-1 px-3 text-xs font-medium text-slate-400">{section.title}</p>
          <div className="space-y-0.5">
            {section.items.map((item) => (
              <NavButton key={item.key} itemKey={item.key} label={item.label} icon={item.icon} badge={item.badge} active={active === item.key} onSelect={onSelect} />
            ))}
          </div>
        </div>
      ))}
    </div>
    <p className="border-t border-white/10 px-4 py-3 text-xs text-slate-400">Wolontariat v1.0</p>
  </nav>
);

/** Top bar: breadcrumbs / title and the account menu (finding #2). No global search — not wanted. */
export const MockTopBar = ({ active, onMenu }: { active: string; onMenu: () => void }) => {
  const { device } = useMock();
  const [open, setOpen] = useState(false);
  const label = allMockNavItems.find((item) => item.key === active)?.label ?? '';
  const section = sectionOf(active);

  return (
    <header className="relative z-30 flex h-14 shrink-0 items-center gap-2 border-b border-slate-200 bg-white px-3 sm:px-5">
      <Note n={2} className="-bottom-2.5 left-24" />
      {device === 'phone' && (
        <button type="button" onClick={onMenu} aria-label="Otwórz menu" className="flex size-10 items-center justify-center rounded-lg text-slate-700 hover:bg-slate-100">
          <MockIcon name="menu" />
        </button>
      )}
      <div className="min-w-0 flex-1 text-sm">
        {device === 'desktop' ? (
          <p className="truncate text-slate-600">{section ? `${section} › ` : ''}<span className="font-medium text-slate-900">{label}</span></p>
        ) : (
          <p className="truncate text-base font-semibold text-slate-900">{label}</p>
        )}
      </div>
      <div className="relative">
        <button type="button" onClick={() => setOpen((value) => !value)} aria-haspopup="menu" aria-expanded={open} aria-label="Menu konta" className="flex min-h-10 items-center gap-2 rounded-lg px-1.5 hover:bg-slate-100">
          <Avatar name="Anna Kowalska" />
          {device === 'desktop' && <MockIcon name="chevronDown" size={14} className="text-slate-500" />}
        </button>
        {open && (
          <>
            <button type="button" aria-label="Zamknij menu" className="fixed inset-0 z-30 cursor-default" onClick={() => setOpen(false)} />
            <div role="menu" className="absolute right-0 z-40 mt-1 w-64 rounded-xl border border-slate-200 bg-white py-1 shadow-lg">
              <div className="border-b border-slate-100 px-3 py-2">
                <p className="text-sm font-medium text-slate-900">Anna Kowalska</p>
                <p className="text-xs text-slate-600">anna.kowalska@example.com</p>
              </div>
              {mockUserMenu.map((item) => (
                <div key={item.label}>
                  {item.divider && <div className="my-1 border-t border-slate-100" />}
                  <button type="button" role="menuitem" onClick={() => setOpen(false)} className={`flex min-h-10 w-full items-center gap-2.5 px-3 text-left text-sm hover:bg-slate-50 ${item.danger ? 'text-rose-700' : 'text-slate-700'}`}>
                    <MockIcon name={item.icon} size={16} />
                    {item.label}
                  </button>
                </div>
              ))}
            </div>
          </>
        )}
      </div>
    </header>
  );
};

/** Bottom navigation for phones (finding #11). */
export const MockBottomNav = ({ active, onSelect, onMore }: { active: string; onSelect: (key: string) => void; onMore: () => void }) => (
  <nav aria-label="Szybka nawigacja" className="relative z-30 grid shrink-0 grid-cols-5 border-t border-slate-200 bg-white">
    <Note n={9} className="-top-2 left-2" />
    {mockBottomNav.map((key) => {
      const item = allMockNavItems.find((entry) => entry.key === key)!;
      return (
        <button key={key} type="button" onClick={() => onSelect(key)} aria-current={active === key ? 'page' : undefined} className={`flex min-h-14 flex-col items-center justify-center gap-0.5 text-[11px] font-medium ${active === key ? 'text-indigo-700' : 'text-slate-600'}`}>
          <MockIcon name={item.icon} size={22} />
          {item.label}
        </button>
      );
    })}
    <button type="button" onClick={onMore} className="flex min-h-14 flex-col items-center justify-center gap-0.5 text-[11px] font-medium text-slate-600">
      <MockIcon name="more" size={22} />
      Więcej
    </button>
  </nav>
);
