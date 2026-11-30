import { useState } from 'react';
import MockIcon from './MockIcon';
import { Button, GroupPill, MoreMenu, Note, PageHeader, Segmented, StatusBadge } from './MockPieces';
import { useMock } from './mockContext';
import { mockBeneficiaries, mockGroups } from './mockData';

type GroupTab = 'assignments' | 'bo';

const MockGroups = () => {
  const { device, go } = useMock();
  const [selected, setSelected] = useState<number | null>(null);
  const [tab, setTab] = useState<GroupTab>('assignments');
  const [editing, setEditing] = useState(false);

  const phone = device === 'phone';
  const activeId = selected ?? (phone ? null : mockGroups[0].id);
  const group = mockGroups.find((item) => item.id === activeId) ?? null;
  const members = mockBeneficiaries.filter((item) => item.groupId === activeId);

  const list = (
    <nav aria-label="Lista grup" className="relative space-y-1">
      <Note n={7} className="-left-3 -top-3" />
      {mockGroups.map((item) => (
        <button
          key={item.id}
          type="button"
          onClick={() => { setSelected(item.id); setEditing(false); }}
          aria-current={item.id === activeId ? 'page' : undefined}
          className={`flex min-h-14 w-full items-center gap-3 rounded-xl border px-3 text-left transition-colors ${
            item.id === activeId && !phone ? 'border-indigo-200 bg-indigo-50' : 'border-transparent hover:bg-slate-100'
          }`}
        >
          <span className="size-3 shrink-0 rounded-full" style={{ backgroundColor: item.color }} aria-hidden="true" />
          <span className="min-w-0 flex-1">
            <span className="block truncate text-sm font-medium text-slate-900">{item.name}</span>
            <span className="block truncate text-xs text-slate-600">{item.leader}</span>
          </span>
          <span className="rounded-full bg-slate-200 px-2 py-0.5 text-xs font-medium text-slate-700">{item.beneficiaries}</span>
        </button>
      ))}
    </nav>
  );

  const detail = group && (
    <section aria-label={`Grupa ${group.name}`} className="min-w-0 space-y-4">
      {phone && (
        <button type="button" onClick={() => setSelected(null)} className="inline-flex min-h-10 items-center gap-1 text-sm font-medium text-indigo-700">
          <MockIcon name="chevronLeft" size={18} /> Wszystkie grupy
        </button>
      )}
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h2 className="flex items-center gap-2 text-xl font-semibold text-slate-900">
            <span className="size-3 rounded-full" style={{ backgroundColor: group.color }} aria-hidden="true" />
            {group.name}
          </h2>
          <p className="mt-1 text-sm text-slate-600">Przewodnik: {group.leader} · {group.beneficiaries} podopiecznych</p>
        </div>
        {!editing && (
          <div className="flex items-center gap-2">
            <MoreMenu label="" items={[{ label: 'Historia zmian', icon: 'history' }, { label: 'Usuń grupę', icon: 'close', danger: true }]} />
            <Button icon="edit" onClick={() => setEditing(true)}>Edytuj grupę</Button>
          </div>
        )}
      </div>

      {editing && (
        <div role="status" className="sticky top-0 z-10 flex flex-wrap items-center justify-between gap-2 rounded-xl border border-amber-200 bg-amber-50 px-4 py-2.5">
          <p className="text-sm font-medium text-amber-900">Tryb edycji — zmiany zapiszą się po kliknięciu „Zapisz”.</p>
          <div className="flex gap-2">
            <Button variant="ghost" onClick={() => setEditing(false)}>Anuluj</Button>
            <Button variant="primary" onClick={() => setEditing(false)}>Zapisz zmiany</Button>
          </div>
        </div>
      )}

      <Segmented<GroupTab>
        label="Widok grupy"
        value={tab}
        onChange={setTab}
        options={[
          { value: 'assignments', label: 'Przypisania', count: members.length },
          { value: 'bo', label: 'Karty BO' },
        ]}
      />

      {tab === 'assignments' ? (
        <ul className="divide-y divide-slate-100 overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm">
          {members.length === 0 && <li className="px-4 py-10 text-center text-sm text-slate-600">Brak podopiecznych w tej grupie. Dodaj pierwszego przyciskiem „Dodaj podopiecznego”.</li>}
          {members.map((member) => (
            <li key={member.id} className="grid gap-2 px-4 py-3 md:grid-cols-[1fr_1fr_1.4fr] md:items-start md:gap-4">
              <div>
                <p className="text-sm font-medium text-slate-900">{member.name}</p>
                <div className="mt-1"><StatusBadge status={member.status} /></div>
              </div>
              <p className="flex items-center gap-1.5 text-sm text-slate-700">
                {member.volunteer ? <><MockIcon name="star" size={14} className="text-amber-500" />{member.volunteer}</> : <span className="text-amber-700">Brak wolontariusza</span>}
              </p>
              {editing ? (
                <input defaultValue={member.info} aria-label={`Informacje: ${member.name}`} className="h-10 w-full rounded-lg border border-slate-300 px-3 text-sm outline-none focus:border-indigo-500 focus:ring-2 focus:ring-indigo-100" />
              ) : (
                <p className="text-sm text-slate-600">{member.info}</p>
              )}
            </li>
          ))}
        </ul>
      ) : (
        <div className="space-y-3">
          <div className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm">
            <table className="w-full text-left text-sm">
              <caption className="sr-only">Karty BO grupy</caption>
              <thead className="bg-slate-50 text-xs font-semibold text-slate-600">
                <tr><th scope="col" className="px-4 py-2.5">Podopieczny</th><th scope="col" className="px-2 py-2.5">Wrz</th><th scope="col" className="px-2 py-2.5">Paź</th><th scope="col" className="px-2 py-2.5">Lis</th></tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {members.map((member, index) => (
                  <tr key={member.id}>
                    <td className="px-4 py-2.5 font-medium text-slate-900">{member.name}</td>
                    {[true, true, index % 2 === 0].map((ok, column) => (
                      <td key={column} className="px-2 py-2.5">
                        {ok ? <MockIcon name="check" size={16} className="text-emerald-600" /> : <span className="rounded bg-rose-50 px-1.5 py-0.5 text-xs font-medium text-rose-700">brak</span>}
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <button type="button" onClick={() => go('bo')} className="inline-flex items-center gap-1.5 text-sm font-medium text-indigo-700 hover:underline">
            Otwórz archiwum kart BO tej grupy <MockIcon name="externalLink" size={14} />
          </button>
        </div>
      )}
    </section>
  );

  return (
    <div className="space-y-4">
      <PageHeader
        title="Grupy"
        description="Wybierz grupę, aby zobaczyć przypisania podopiecznych i wolontariuszy."
        actions={<Button variant="primary" icon="plus">Nowa grupa</Button>}
      />
      {phone ? (
        group ? detail : list
      ) : (
        <div className="grid grid-cols-[260px_1fr] gap-6">
          <div className="border-r border-slate-200 pr-4">{list}</div>
          {detail}
        </div>
      )}
      {!phone && <GroupPillHint />}
    </div>
  );
};

/** Tiny legend so the colour dots are explained in the mock-up. */
const GroupPillHint = () => (
  <p className="flex items-center gap-2 text-xs text-slate-600">
    Kolor grupy z API (<code>color</code>) zostaje zachowany:
    <GroupPill name="Grupa Śródmieście" color={mockGroups[0].color} />
  </p>
);

export default MockGroups;
