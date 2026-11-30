import { useMemo, useState } from 'react';
import { createPortal } from 'react-dom';
import MockIcon from './MockIcon';
import { Button, Chip, GroupPill, MoreMenu, Note, PageHeader, SearchInput, Segmented, Select, StatusBadge } from './MockPieces';
import { useMock } from './mockContext';
import { mockBeneficiaries, mockGroups } from './mockData';
import type { MockBeneficiary } from './mockData';

type StatusFilter = 'obecni' | 'wszyscy' | 'inni';
type DrawerTab = 'details' | 'history' | 'bo';

const group = (id: number) => mockGroups.find((item) => item.id === id)!;

const Field = ({ label, children }: { label: string; children: React.ReactNode }) => (
  <div>
    <dt className="text-xs font-medium text-slate-600">{label}</dt>
    <dd className="mt-0.5 text-sm text-slate-900">{children || '—'}</dd>
  </div>
);

const Drawer = ({ row, onClose }: { row: MockBeneficiary; onClose: () => void }) => {
  const { device, overlayRoot } = useMock();
  const [tab, setTab] = useState<DrawerTab>('details');
  const [editing, setEditing] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const g = group(row.groupId);
  const tabs: { id: DrawerTab; label: string }[] = [
    { id: 'details', label: 'Szczegóły' },
    { id: 'history', label: 'Historia' },
    { id: 'bo', label: 'Karty BO' },
  ];

  if (!overlayRoot) return null;
  return createPortal(
    <div className="absolute inset-0 z-20 flex justify-end bg-slate-900/30" onClick={onClose} role="presentation">
      <aside
        role="dialog"
        aria-modal="true"
        aria-label={`Szczegóły: ${row.name}`}
        onClick={(event) => event.stopPropagation()}
        className={`relative flex h-full flex-col bg-white shadow-2xl ${device === 'phone' ? 'w-full' : 'w-[400px] max-w-full rounded-l-2xl'}`}
      >
        <Note n={6} className="-left-2 top-3" />
        <div className="flex items-start justify-between gap-3 border-b border-slate-200 p-4">
          <div className="min-w-0">
            <p className="text-xs font-medium text-slate-600">Podopieczny nr {row.id}</p>
            <h2 className="truncate text-lg font-semibold text-slate-900">{row.name}</h2>
            <div className="mt-1.5 flex flex-wrap items-center gap-2">
              <StatusBadge status={row.status} />
              <GroupPill name={g.name} color={g.color} />
            </div>
          </div>
          <button type="button" onClick={onClose} aria-label="Zamknij panel" className="flex size-10 shrink-0 items-center justify-center rounded-lg text-slate-600 hover:bg-slate-100">
            <MockIcon name="close" />
          </button>
        </div>

        <div role="tablist" aria-label="Sekcje panelu" className="flex gap-1 border-b border-slate-200 px-3">
          {tabs.map((item) => (
            <button
              key={item.id}
              type="button"
              role="tab"
              aria-selected={tab === item.id}
              onClick={() => setTab(item.id)}
              className={`-mb-px min-h-11 border-b-2 px-3 text-sm font-medium ${tab === item.id ? 'border-indigo-600 text-indigo-700' : 'border-transparent text-slate-600 hover:text-slate-900'}`}
            >
              {item.label}
            </button>
          ))}
        </div>

        <div className="flex-1 overflow-y-auto p-4">
          {tab === 'details' && (
            <dl className="space-y-4">
              <Field label="Adres">{row.address}</Field>
              <Field label="Telefon">
                {editing ? (
                  <input defaultValue={row.phone} aria-label="Telefon" className="h-10 w-full rounded-lg border border-slate-300 px-3 text-sm outline-none focus:border-indigo-500 focus:ring-2 focus:ring-indigo-100" />
                ) : (
                  row.phone
                )}
              </Field>
              <Field label="Wolontariusz">{row.volunteer}</Field>
              <Field label="Ostatnie spotkanie">{row.lastMeeting}</Field>
              <Field label="Objęty BO">{row.bo ? 'Tak' : 'Nie'}</Field>
              <Field label="Bieżące informacje">
                {editing ? (
                  <textarea defaultValue={row.info} aria-label="Bieżące informacje" rows={4} className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm outline-none focus:border-indigo-500 focus:ring-2 focus:ring-indigo-100" />
                ) : (
                  row.info
                )}
              </Field>
            </dl>
          )}
          {tab === 'history' && (
            <ol className="space-y-4 border-l-2 border-slate-200 pl-4">
              {[
                ['27 lis 2026, 18:02', 'Anna Kowalska', 'Zmieniono „Bieżące informacje”'],
                ['14 lis 2026, 11:40', 'Admin', 'Zmieniono wolontariusza'],
                ['02 lis 2026, 09:15', 'Piotr Nowak', 'Dodano kartę BO za październik'],
              ].map(([when, who, what]) => (
                <li key={when}>
                  <p className="text-sm font-medium text-slate-900">{what}</p>
                  <p className="text-xs text-slate-600">{who} · {when}</p>
                </li>
              ))}
            </ol>
          )}
          {tab === 'bo' && (
            <ul className="divide-y divide-slate-100 rounded-xl border border-slate-200">
              {[['Listopad 2026', false], ['Październik 2026', true], ['Wrzesień 2026', true]].map(([month, ok]) => (
                <li key={String(month)} className="flex items-center justify-between px-3 py-3 text-sm">
                  <span className="text-slate-900">{month}</span>
                  {ok ? <span className="font-medium text-emerald-700">Dodana</span> : <Button variant="secondary" icon="upload">Dodaj kartę</Button>}
                </li>
              ))}
            </ul>
          )}
        </div>

        {confirmDelete && (
          <div role="alertdialog" aria-label="Potwierdź usunięcie" className="border-t border-rose-200 bg-rose-50 p-4">
            <p className="text-sm font-medium text-rose-900">Usunąć podopiecznego „{row.name}”?</p>
            <p className="mt-1 text-xs text-rose-800">Operacji nie można cofnąć. Historia zmian zostanie zachowana w audycie.</p>
            <div className="mt-3 flex gap-2">
              <Button variant="danger" onClick={onClose}>Usuń</Button>
              <Button variant="ghost" onClick={() => setConfirmDelete(false)}>Anuluj</Button>
            </div>
          </div>
        )}

        <div className="flex items-center justify-between gap-2 border-t border-slate-200 p-3">
          {editing ? (
            <>
              <span className="text-xs text-amber-700">Niezapisane zmiany</span>
              <div className="flex gap-2">
                <Button variant="ghost" onClick={() => setEditing(false)}>Anuluj</Button>
                <Button variant="primary" onClick={() => setEditing(false)}>Zapisz</Button>
              </div>
            </>
          ) : (
            <>
              <MoreMenu
                label=""
                align="left"
                items={[
                  { label: 'Historia zmian', icon: 'history', onSelect: () => setTab('history') },
                  { label: 'Usuń podopiecznego', icon: 'close', danger: true, onSelect: () => setConfirmDelete(true) },
                ]}
              />
              <Button variant="primary" icon="edit" onClick={() => { setTab('details'); setEditing(true); }}>
                Edytuj
              </Button>
            </>
          )}
        </div>
      </aside>
    </div>,
    overlayRoot,
  );
};

const MockBeneficiaries = () => {
  const { device } = useMock();
  const [query, setQuery] = useState('');
  const [groupId, setGroupId] = useState('');
  const [bo, setBo] = useState('');
  const [status, setStatus] = useState<StatusFilter>('obecni');
  const [selected, setSelected] = useState<number | null>(null);

  const rows = useMemo(
    () =>
      mockBeneficiaries.filter((item) => {
        if (status === 'obecni' && item.status !== 'OBECNY') return false;
        if (status === 'inni' && item.status === 'OBECNY') return false;
        if (groupId && String(item.groupId) !== groupId) return false;
        if (bo === 'yes' && !item.bo) return false;
        if (bo === 'no' && item.bo) return false;
        const needle = query.trim().toLocaleLowerCase('pl');
        return !needle || `${item.name} ${item.address} ${item.phone}`.toLocaleLowerCase('pl').includes(needle);
      }),
    [query, groupId, bo, status],
  );
  const active = mockBeneficiaries.find((item) => item.id === selected) ?? null;
  const activeFilters = [
    groupId && { label: group(Number(groupId)).name, clear: () => setGroupId('') },
    bo && { label: bo === 'yes' ? 'Objęci BO' : 'Bez BO', clear: () => setBo('') },
  ].filter(Boolean) as { label: string; clear: () => void }[];

  return (
    <div className="space-y-4">
      <PageHeader
        title="Podopieczni"
        description="112 obecnych · 128 wszystkich"
        actions={
          <>
            <MoreMenu items={[{ label: 'Importuj z CSV', icon: 'upload' }, { label: 'Eksportuj do CSV', icon: 'download' }]} />
            <Button variant="primary" icon="plus">Dodaj podopiecznego</Button>
          </>
        }
      />

      <div className="relative space-y-3">
        <Note n={4} className="-left-3 top-0" />
        <div className="flex flex-wrap items-center gap-2">
          <SearchInput value={query} onChange={setQuery} placeholder="Szukaj po nazwisku, adresie, telefonie" />
          <Select value={groupId} onChange={setGroupId} label="Grupa">
            <option value="">Wszystkie grupy</option>
            {mockGroups.map((item) => <option key={item.id} value={item.id}>{item.name}</option>)}
          </Select>
          <Select value={bo} onChange={setBo} label="Budżet Obywatelski">
            <option value="">BO: wszyscy</option>
            <option value="yes">Objęci BO</option>
            <option value="no">Bez BO</option>
          </Select>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <Segmented<StatusFilter>
            label="Status"
            value={status}
            onChange={setStatus}
            options={[
              { value: 'obecni', label: 'Obecni', count: 6 },
              { value: 'inni', label: 'Pozostali', count: 2 },
              { value: 'wszyscy', label: 'Wszyscy', count: 8 },
            ]}
          />
          {activeFilters.map((filter) => <Chip key={filter.label} onRemove={filter.clear}>{filter.label}</Chip>)}
          {(activeFilters.length > 0 || query) && (
            <button type="button" onClick={() => { setQuery(''); setGroupId(''); setBo(''); }} className="text-sm font-medium text-indigo-700 hover:underline">
              Wyczyść filtry
            </button>
          )}
        </div>
      </div>

      {device === 'phone' ? (
        <ul className="space-y-2">
          {rows.map((item) => (
            <li key={item.id}>
              <button type="button" onClick={() => setSelected(item.id)} className="flex w-full items-center gap-3 rounded-xl border border-slate-200 bg-white p-3 text-left shadow-sm">
                <span className="size-2.5 shrink-0 rounded-full" style={{ backgroundColor: group(item.groupId).color }} aria-hidden="true" />
                <span className="min-w-0 flex-1">
                  <span className="block truncate text-sm font-medium text-slate-900">{item.name}</span>
                  <span className="block truncate text-xs text-slate-600">{group(item.groupId).name} · {item.volunteer ?? 'brak wolontariusza'}</span>
                </span>
                <StatusBadge status={item.status} />
                <MockIcon name="chevronRight" size={16} className="text-slate-400" />
              </button>
            </li>
          ))}
        </ul>
      ) : (
        <div className="relative">
          <Note n={5} className="-left-2 -top-2" />
          <div className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm">
          <table className="w-full border-collapse text-left text-sm">
            <caption className="sr-only">Lista podopiecznych</caption>
            <thead className="bg-slate-50 text-xs font-semibold text-slate-600">
              <tr>
                {['Podopieczny', 'Grupa', 'Wolontariusz', 'Status', 'BO'].map((header) => (
                  <th key={header} scope="col" className="px-4 py-2.5">{header}</th>
                ))}
                <th scope="col" className="w-10 px-2"><span className="sr-only">Otwórz</span></th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {rows.map((item) => (
                <tr
                  key={item.id}
                  tabIndex={0}
                  onClick={() => setSelected(item.id)}
                  onKeyDown={(event) => { if (event.key === 'Enter') setSelected(item.id); }}
                  className="cursor-pointer outline-none hover:bg-indigo-50/50 focus-visible:bg-indigo-50"
                >
                  <td className="px-4 py-3">
                    <p className="font-medium text-slate-900">{item.name}</p>
                    <p className="text-xs text-slate-600">{item.address}</p>
                  </td>
                  <td className="px-4 py-3"><GroupPill name={group(item.groupId).name} color={group(item.groupId).color} /></td>
                  <td className="px-4 py-3 text-slate-700">{item.volunteer ?? <span className="text-amber-700">Brak</span>}</td>
                  <td className="px-4 py-3"><StatusBadge status={item.status} /></td>
                  <td className="px-4 py-3">{item.bo ? <MockIcon name="check" size={16} className="text-emerald-600" /> : <span className="text-slate-400">—</span>}</td>
                  <td className="px-2 text-slate-400"><MockIcon name="chevronRight" size={16} /></td>
                </tr>
              ))}
              {rows.length === 0 && (
                <tr><td colSpan={6} className="px-4 py-10 text-center text-sm text-slate-600">Brak wyników. Zmień filtry lub wyczyść wyszukiwanie.</td></tr>
              )}
            </tbody>
          </table>
          </div>
        </div>
      )}
      {device === 'phone' && rows.length === 0 && <p className="py-8 text-center text-sm text-slate-600">Brak wyników.</p>}

      {active && <Drawer key={active.id} row={active} onClose={() => setSelected(null)} />}
    </div>
  );
};

export default MockBeneficiaries;
