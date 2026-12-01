import GroupColorDot from '@/components/ui/GroupColorDot';
import ListAddButton from '@/components/ui/ListAddButton';
import type { GroupListItem } from '@/types';

interface GroupListProps {
  groups: GroupListItem[];
  selectedId: number | null;
  onSelect: (id: number) => void;
  onNew?: () => void;
  /** Mobile: hide the list while a group is open. */
  hiddenOnMobile?: boolean;
}

/** Master list of groups (narrow left column on desktop, full screen step on phones). */
const GroupList = ({ groups, selectedId, onSelect, onNew, hiddenOnMobile = false }: GroupListProps) => (
  <nav
    aria-label="Lista grup"
    className={`${hiddenOnMobile ? 'hidden lg:block' : 'block'} w-full shrink-0 space-y-1 lg:w-36`}
  >
    {groups.length === 0 && <p className="p-3 text-sm text-slate-600">Brak grup</p>}
    {groups.map((group) => {
      const isSelected = group.id === selectedId;
      return (
        <button
          key={group.id}
          type="button"
          onClick={() => onSelect(group.id)}
          aria-current={isSelected ? 'true' : undefined}
          title={group.leader_name ? `${group.name} · ${group.leader_name}` : group.name}
          className={`flex min-h-11 w-full items-center gap-2 rounded-lg border px-2.5 py-1 text-left transition-colors sm:min-h-9 ${
            isSelected ? 'border-indigo-200 bg-indigo-50' : 'border-slate-200 bg-white hover:bg-slate-50'
          }`}
        >
          <GroupColorDot color={group.color} />
          <span className="min-w-0 flex-1 truncate text-sm font-medium text-slate-900">{group.name}</span>
          {typeof group.beneficiary_count === 'number' && (
            <span className="shrink-0 rounded-full bg-slate-200 px-1.5 text-xs font-medium text-slate-700">
              {group.beneficiary_count}
            </span>
          )}
        </button>
      );
    })}
    {onNew && <ListAddButton label="Nowa grupa" ariaLabel="Dodaj nową grupę" onClick={onNew} />}
  </nav>
);

export default GroupList;
