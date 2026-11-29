type GroupValue = string | string[] | null | undefined;

interface GroupNameCellProps {
  value: GroupValue;
}

const normalizeGroups = (value: GroupValue) => {
  const raw = Array.isArray(value) ? value : typeof value === 'string' ? value.split(',') : [];
  return raw.map((group) => group.trim()).filter(Boolean);
};

/** Alignment is inherited from the parent (td is centered in the table, dd is left in mobile cards). */
const GroupNameCell = ({ value }: GroupNameCellProps) => {
  const groups = normalizeGroups(value);

  if (groups.length === 0) {
    return <span className="text-gray-400">—</span>;
  }

  return (
    <div className="flex flex-col gap-1">
      {groups.map((group) => (
        <span key={group} className="text-gray-600 text-xs font-medium">
          {group}
        </span>
      ))}
    </div>
  );
};

export default GroupNameCell;
