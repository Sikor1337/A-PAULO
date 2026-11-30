import { useState } from 'react';
import type { ReactNode } from 'react';
import MockIcon from './MockIcon';
import type { MockIconName } from './MockIcon';
import { useMock } from './mockContext';
import { findings } from './mockFindings';
import type { MockStatus } from './mockData';

/** Numbered annotation badge; the parent must be `relative`. Visible only when annotations are on. */
export const Note = ({ n, className = '-left-2 -top-2' }: { n: number; className?: string }) => {
  const { notes } = useMock();
  if (!notes) return null;
  const finding = findings.find((item) => item.n === n);
  return (
    <span
      title={finding ? `${n}. ${finding.title}` : undefined}
      className={`absolute z-30 flex size-5 items-center justify-center rounded-full bg-amber-400 text-[11px] font-bold text-amber-950 shadow ring-2 ring-white ${className}`}
    >
      {n}
    </span>
  );
};

const STATUS_STYLE: Record<MockStatus, string> = {
  OBECNY: 'bg-emerald-50 text-emerald-700 ring-emerald-600/20',
  'DPS/ZOL': 'bg-sky-50 text-sky-700 ring-sky-600/20',
  BYŁY: 'bg-slate-100 text-slate-600 ring-slate-500/20',
  ZMARŁY: 'bg-zinc-100 text-zinc-600 ring-zinc-500/20',
};

export const StatusBadge = ({ status }: { status: MockStatus }) => (
  <span className={`inline-flex items-center rounded-full px-2 py-0.5 text-xs font-medium ring-1 ring-inset ${STATUS_STYLE[status]}`}>
    {status}
  </span>
);

export const GroupPill = ({ name, color }: { name: string; color: string }) => (
  <span className="inline-flex items-center gap-1.5 text-sm text-slate-700">
    <span className="size-2.5 shrink-0 rounded-full" style={{ backgroundColor: color }} aria-hidden="true" />
    {name}
  </span>
);

export const Avatar = ({ name, size = 'size-8' }: { name: string; size?: string }) => (
  <span className={`flex ${size} shrink-0 items-center justify-center rounded-full bg-indigo-100 text-xs font-semibold text-indigo-700`}>
    {name
      .split(' ')
      .map((part) => part[0])
      .slice(0, 2)
      .join('')}
  </span>
);

interface ButtonProps {
  children: ReactNode;
  onClick?: () => void;
  variant?: 'primary' | 'secondary' | 'ghost' | 'danger';
  icon?: MockIconName;
  className?: string;
  disabled?: boolean;
  title?: string;
}

const BUTTON_STYLE = {
  primary: 'bg-indigo-600 text-white hover:bg-indigo-700',
  secondary: 'border border-slate-300 bg-white text-slate-700 hover:bg-slate-50',
  ghost: 'text-slate-600 hover:bg-slate-100',
  danger: 'border border-rose-200 bg-white text-rose-700 hover:bg-rose-50',
} as const;

export const Button = ({ children, onClick, variant = 'secondary', icon, className = '', disabled, title }: ButtonProps) => (
  <button
    type="button"
    onClick={onClick}
    disabled={disabled}
    title={title}
    className={`inline-flex min-h-10 items-center justify-center gap-2 rounded-lg px-3.5 text-sm font-medium transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-indigo-600 disabled:cursor-not-allowed disabled:opacity-50 ${BUTTON_STYLE[variant]} ${className}`}
  >
    {icon && <MockIcon name={icon} size={16} />}
    {children}
  </button>
);

interface MenuItem {
  label: string;
  icon?: MockIconName;
  danger?: boolean;
  onSelect?: () => void;
}

/** Small dropdown used for "Więcej" menus. */
export const MoreMenu = ({ label = 'Więcej', items, align = 'right' }: { label?: string; items: MenuItem[]; align?: 'left' | 'right' }) => {
  const [open, setOpen] = useState(false);
  return (
    <div className="relative">
      <Button onClick={() => setOpen((value) => !value)} icon={label ? undefined : 'more'}>
        {label || <span className="sr-only">Więcej akcji</span>}
        {label && <MockIcon name="chevronDown" size={14} />}
      </Button>
      {open && (
        <>
          <button type="button" aria-label="Zamknij menu" className="fixed inset-0 z-30 cursor-default" onClick={() => setOpen(false)} />
          <div role="menu" className={`absolute z-40 mt-1 min-w-48 rounded-xl border border-slate-200 bg-white py-1 shadow-lg ${align === 'right' ? 'right-0' : 'left-0'}`}>
            {items.map((item) => (
              <button
                key={item.label}
                type="button"
                role="menuitem"
                onClick={() => {
                  item.onSelect?.();
                  setOpen(false);
                }}
                className={`flex min-h-10 w-full items-center gap-2.5 px-3 text-left text-sm hover:bg-slate-50 ${item.danger ? 'text-rose-700' : 'text-slate-700'}`}
              >
                {item.icon && <MockIcon name={item.icon} size={16} />}
                {item.label}
              </button>
            ))}
          </div>
        </>
      )}
    </div>
  );
};

interface PageHeaderProps {
  title: string;
  description?: ReactNode;
  actions?: ReactNode;
  /** Annotation number; `null` hides it (e.g. screens kept unchanged). */
  note?: number | null;
}

/** Proposed shared page header (finding #3): sentence-case H1, one-line description, one primary action. Breadcrumbs live in the top bar. */
export const PageHeader = ({ title, description, actions, note = 3 }: PageHeaderProps) => {
  const { device } = useMock();
  return (
    <header className="relative flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
      {note !== null && <Note n={note} className={device === 'desktop' ? '-left-6 top-1.5' : '-top-3 left-0'} />}
      <div className="min-w-0">
        <h1 className="text-2xl font-semibold tracking-tight text-slate-900">{title}</h1>
        {description && <p className="mt-1 text-sm text-slate-600">{description}</p>}
      </div>
      {actions && <div className="flex shrink-0 items-center gap-2">{actions}</div>}
    </header>
  );
};

export const Chip = ({ children, onRemove }: { children: ReactNode; onRemove?: () => void }) => (
  <span className="inline-flex items-center gap-1 rounded-full bg-indigo-50 py-1 pl-3 pr-1.5 text-xs font-medium text-indigo-700">
    {children}
    {onRemove && (
      <button type="button" onClick={onRemove} className="flex size-5 items-center justify-center rounded-full hover:bg-indigo-100" aria-label="Usuń filtr">
        <MockIcon name="close" size={12} />
      </button>
    )}
  </span>
);

export const Segmented = <T extends string>({
  value,
  options,
  onChange,
  label,
}: {
  value: T;
  options: { value: T; label: string; count?: number }[];
  onChange: (value: T) => void;
  label: string;
}) => (
  <div role="tablist" aria-label={label} className="inline-flex max-w-full overflow-x-auto rounded-lg bg-slate-100 p-1">
    {options.map((option) => (
      <button
        key={option.value}
        type="button"
        role="tab"
        aria-selected={value === option.value}
        onClick={() => onChange(option.value)}
        className={`flex min-h-9 shrink-0 items-center gap-1.5 rounded-md px-3 text-sm font-medium transition-colors ${
          value === option.value ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-600 hover:text-slate-900'
        }`}
      >
        {option.label}
        {option.count !== undefined && (
          <span className={`rounded-full px-1.5 text-xs ${value === option.value ? 'bg-indigo-100 text-indigo-700' : 'bg-slate-200 text-slate-600'}`}>
            {option.count}
          </span>
        )}
      </button>
    ))}
  </div>
);

export const SearchInput = ({ value, onChange, placeholder }: { value: string; onChange: (value: string) => void; placeholder: string }) => (
  <label className="relative block w-full min-w-0 sm:flex-1 sm:max-w-sm">
    <span className="sr-only">{placeholder}</span>
    <MockIcon name="search" size={16} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
    <input
      type="search"
      value={value}
      onChange={(event) => onChange(event.target.value)}
      placeholder={placeholder}
      className="h-10 w-full rounded-lg border border-slate-300 bg-white pl-9 pr-3 text-sm text-slate-900 outline-none placeholder:text-slate-500 focus:border-indigo-500 focus:ring-2 focus:ring-indigo-100"
    />
  </label>
);

export const Select = ({
  value,
  onChange,
  label,
  children,
}: {
  value: string;
  onChange: (value: string) => void;
  label: string;
  children: ReactNode;
}) => (
  <select
    aria-label={label}
    value={value}
    onChange={(event) => onChange(event.target.value)}
    className="h-10 rounded-lg border border-slate-300 bg-white px-3 text-sm text-slate-700 outline-none focus:border-indigo-500 focus:ring-2 focus:ring-indigo-100"
  >
    {children}
  </select>
);
