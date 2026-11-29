type GroupValue = string | string[] | null | undefined;

interface GroupNameCellProps {
  value: GroupValue;
  /** Hex colour of the group; shown as a marker next to the name. */
  color?: string | null;
}

const normalizeGroups = (value: GroupValue) => {
  const raw = Array.isArray(value) ? value : typeof value === 'string' ? value.split(',') : [];
  return raw.map((group) => group.trim()).filter(Boolean);
};

/** Alignment is inherited from the parent (td is centered in the table, dd is left in mobile cards). */
const GroupNameCell = ({ value, color }: GroupNameCellProps) => {
  const groups = normalizeGroups(value);

  if (groups.length === 0) {
    return <span className="text-gray-400">—</span>;
  }

  return (
    <div className="flex flex-col gap-1">
      {groups.map((group) => (
        <span key={group} className="inline-flex items-center justify-center gap-1.5 text-gray-600 text-xs font-medium">
          {color && (
            <span
              data-testid="group-color"
              aria-hidden="true"
              className="inline-block h-2.5 w-2.5 shrink-0 rounded-full"
              style={{ backgroundColor: color }}
            />
          )}
          {group}
        </span>
      ))}
    </div>
  );
};

export default GroupNameCell;
