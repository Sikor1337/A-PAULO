import { useEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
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

/** Top bar: breadcrumbs / title, global search, help and account menu (finding #2). */
export const MockTopBar = ({ active, onMenu, onSearch }: { active: string; onMenu: () => void; onSearch: () => void }) => {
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
      <button
        type="button"
        onClick={onSearch}
        className={`flex h-10 items-center gap-2 rounded-lg border border-slate-300 bg-slate-50 px-3 text-sm text-slate-600 hover:bg-white ${device === 'desktop' ? 'w-64' : 'w-10 justify-center px-0'}`}
        aria-label="Szukaj w całej aplikacji"
      >
        <MockIcon name="search" size={16} />
        {device === 'desktop' && (<><span className="flex-1 text-left">Szukaj…</span><kbd className="rounded border border-slate-300 bg-white px-1.5 text-xs text-slate-600">Ctrl K</kbd></>)}
      </button>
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
    <Note n={11} className="-top-2 left-2" />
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

/** Ctrl+K palette; portalled into the device frame. */
export const MockPalette = ({ onClose, onSelect }: { onClose: () => void; onSelect: (key: string) => void }) => {
  const { overlayRoot } = useMock();
  const [query, setQuery] = useState('');
  const inputRef = useRef<HTMLInputElement>(null);
  useEffect(() => inputRef.current?.focus(), []);

  const results = useMemo(() => {
    const needle = query.trim().toLocaleLowerCase('pl');
    const pages = allMockNavItems.filter((item) => !needle || item.label.toLocaleLowerCase('pl').includes(needle)).map((item) => ({ id: item.key, label: item.label, hint: 'Przejdź do', key: item.key }));
    const people = ['Helena Bielska', 'Józef Czarnecki', 'Anna Kowalska', 'Piotr Nowak']
      .filter((name) => needle && name.toLocaleLowerCase('pl').includes(needle))
      .map((name) => ({ id: name, label: name, hint: 'Osoba', key: 'beneficiaries' }));
    return [...pages, ...people];
  }, [query]);

  if (!overlayRoot) return null;
  return createPortal(
    <div className="absolute inset-0 z-40 flex items-start justify-center bg-slate-900/40 p-4 pt-16" onClick={onClose} role="presentation">
      <div role="dialog" aria-modal="true" aria-label="Szukaj w aplikacji" onClick={(event) => event.stopPropagation()} onKeyDown={(event) => { if (event.key === 'Escape') onClose(); }} className="w-full max-w-lg overflow-hidden rounded-2xl bg-white shadow-2xl">
        <div className="flex items-center gap-2 border-b border-slate-200 px-4">
          <MockIcon name="search" size={18} className="text-slate-500" />
          <input ref={inputRef} value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Szukaj ekranu, osoby, grupy…" className="h-12 flex-1 bg-transparent text-sm text-slate-900 outline-none placeholder:text-slate-500" aria-label="Szukaj" />
          <kbd className="rounded border border-slate-300 px-1.5 text-xs text-slate-600">Esc</kbd>
        </div>
        <ul className="max-h-72 overflow-y-auto py-1">
          {results.length === 0 && <li className="px-4 py-6 text-center text-sm text-slate-600">Brak wyników.</li>}
          {results.map((result) => (
            <li key={result.id}>
              <button type="button" onClick={() => { onSelect(result.key); onClose(); }} className="flex min-h-11 w-full items-center justify-between gap-3 px-4 text-left text-sm hover:bg-indigo-50">
                <span className="font-medium text-slate-900">{result.label}</span>
                <span className="text-xs text-slate-600">{result.hint}</span>
              </button>
            </li>
          ))}
        </ul>
      </div>
    </div>,
    overlayRoot,
  );
};
