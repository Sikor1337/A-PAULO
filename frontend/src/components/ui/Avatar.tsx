import { useState } from 'react';

type AvatarSize = 'sm' | 'md' | 'lg';

interface AvatarProps {
  /** Full name; used for the initials fallback and the accessible label. */
  name: string;
  /** Image URL; initials are shown when missing, still loading or failing to load. */
  src?: string | null;
  size?: AvatarSize;
}

const SIZE_CLASS: Record<AvatarSize, string> = {
  sm: 'h-8 w-8 text-xs',
  md: 'h-12 w-12 text-base',
  lg: 'h-20 w-20 text-2xl',
};

function initialsOf(name: string): string {
  const words = name.trim().split(/\s+/).filter(Boolean);
  if (words.length === 0) return '?';
  const letters = words.length === 1 ? [words[0]] : [words[0], words[words.length - 1]];
  return letters.map((word) => Array.from(word)[0]?.toLocaleUpperCase('pl') ?? '').join('');
}

/** Round avatar: the photo when available, otherwise the person's initials. */
const Avatar = ({ name, src, size = 'md' }: AvatarProps) => {
  const [failedSrc, setFailedSrc] = useState<string | null>(null);
  const showImage = Boolean(src) && failedSrc !== src;

  return (
    <span
      className={`inline-flex shrink-0 items-center justify-center overflow-hidden rounded-full bg-indigo-100 font-semibold text-indigo-800 ${SIZE_CLASS[size]}`}
    >
      {showImage ? (
        <img
          src={src as string}
          alt={`Zdjęcie: ${name}`}
          className="h-full w-full object-cover"
          onError={() => setFailedSrc(src ?? null)}
        />
      ) : (
        <span aria-label={`Inicjały: ${name}`} role="img">
          {initialsOf(name)}
        </span>
      )}
    </span>
  );
};

export default Avatar;
