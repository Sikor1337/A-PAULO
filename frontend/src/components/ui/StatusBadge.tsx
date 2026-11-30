interface StatusBadgeProps {
  status: string;
  /** Tailwind color classes (bg + text) for this status. */
  colorClass: string;
}

/** Small status pill. Color is supplied by the caller's status→class map. */
const StatusBadge = ({ status, colorClass }: StatusBadgeProps) => (
  <span className={`inline-flex items-center rounded px-2 py-0.5 text-xs font-semibold ${colorClass}`}>{status}</span>
);

export default StatusBadge;
