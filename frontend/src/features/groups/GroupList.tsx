import GroupColorDot from '@/components/ui/GroupColorDot';
import type { GroupListItem } from '@/types';

interface GroupListProps {
  groups: GroupListItem[];
  selectedId: number | null;
  onSelect: (id: number) => void;
  onNew?: () => void;
  /** Mobile: hide the list while a group is open. */
  hiddenOnMobile?: boolean;
}

/** Master list of groups (left column on desktop, full screen step on phones). */
const GroupList = ({ groups, selectedId, onSelect, onNew, hiddenOnMobile = false }: GroupListProps) => (
  <nav
    aria-label="Lista grup"
    className={`${hiddenOnMobile ? 'hidden lg:block' : 'block'} w-full shrink-0 space-y-1 lg:w-48`}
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
          className={`flex min-h-11 sm:min-h-10 w-full items-center gap-2 rounded-lg border px-2.5 py-1.5 text-left transition-colors ${
            isSelected ? 'border-indigo-200 bg-indigo-50' : 'border-slate-200 bg-white hover:bg-slate-50'
          }`}
        >
          <GroupColorDot color={group.color} />
          <span className="min-w-0 flex-1">
            <span className="block truncate text-sm font-medium text-slate-900">{group.name}</span>
            {group.leader_name && <span className="block truncate text-xs text-slate-600">{group.leader_name}</span>}
          </span>
          {typeof group.beneficiary_count === 'number' && (
            <span className="shrink-0 rounded-full bg-slate-200 px-1.5 text-xs font-medium text-slate-700">
              {group.beneficiary_count}
            </span>
          )}
        </button>
      );
    })}
    {onNew && (
      <button
        type="button"
        onClick={onNew}
        className="flex min-h-10 w-full items-center gap-2 rounded-lg border border-dashed border-slate-300 px-2.5 text-left text-sm text-slate-600 hover:border-indigo-300 hover:bg-indigo-50 hover:text-indigo-700"
      >
        <span aria-hidden="true" className="text-lg leading-none">+</span>
        Dodaj nową grupę
      </button>
    )}
  </nav>
);

export default GroupList;
