interface GroupColorDotProps {
  /** Hex colour of the group; null/undefined renders the default white marker. */
  color?: string | null;
  className?: string;
}

/** Small round marker showing the colour of a group. Decorative: the name always sits next to it. */
const GroupColorDot = ({ color, className = '' }: GroupColorDotProps) =>
  color ? (
    <span
      data-testid="group-color"
      aria-hidden="true"
      className={`inline-block h-2.5 w-2.5 shrink-0 rounded-full ${className}`}
      style={{ backgroundColor: color }}
    />
  ) : (
    <span
      data-testid="group-color-none"
      aria-hidden="true"
      className={`inline-block h-2.5 w-2.5 shrink-0 rounded-full border border-gray-300 bg-white ${className}`}
    />
  );

export default GroupColorDot;
