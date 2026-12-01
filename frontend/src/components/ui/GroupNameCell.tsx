import { Link } from 'react-router-dom';
import GroupColorDot from '@/components/ui/GroupColorDot';
import { useGroupList } from '@/hooks/useGroups';

type GroupValue = string | string[] | null | undefined;

interface GroupNameCellProps {
  value: GroupValue;
  /** Hex colour of the group; resolved from the groups list by name when omitted. */
  color?: string | null;
  /** Id of the group when already known (single group only); resolved by name when omitted. */
  groupId?: number | null;
}

const normalizeGroups = (value: GroupValue) => {
  const raw = Array.isArray(value) ? value : typeof value === 'string' ? value.split(',') : [];
  return raw.map((group) => group.trim()).filter(Boolean);
};

const LABEL_CLASS = 'inline-flex items-center justify-start gap-1.5 text-xs font-medium';
const LINK_CLASS = `${LABEL_CLASS} text-gray-600 hover:text-indigo-700 hover:underline`;

/**
 * Group name(s) with a colour marker; each name links to the group screen.
 * Alignment is inherited from the parent (td is centered in the table, dd is left in details).
 */
const GroupNameCell = ({ value, color, groupId }: GroupNameCellProps) => {
  const groups = normalizeGroups(value);
  const { data: allGroups } = useGroupList();

  if (groups.length === 0) {
    return <span className="text-gray-400">—</span>;
  }

  return (
    <div className="inline-flex flex-col items-start gap-1">
      {groups.map((name) => {
        const known = allGroups?.find((g) => g.name === name);
        const id = groups.length === 1 ? (groupId ?? known?.id) : known?.id;
        const dotColor = color ?? known?.color;
        const content = (
          <>
            <GroupColorDot color={dotColor} />
            {name}
          </>
        );

        if (id == null) {
          return (
            <span key={name} className={`${LABEL_CLASS} text-gray-600`}>
              {content}
            </span>
          );
        }
        return (
          <Link
            key={name}
            to={`/groups?group=${id}`}
            className={LINK_CLASS}
            onClick={(event) => event.stopPropagation()}
          >
            {content}
          </Link>
        );
      })}
    </div>
  );
};

export default GroupNameCell;
