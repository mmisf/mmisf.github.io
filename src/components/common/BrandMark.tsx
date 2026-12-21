interface BrandMarkProps {
  variant?: 'forest' | 'light';
  size?: number;
}

/**
 * Identitas visual geometris Shihabul Fatta (terpisah dari ikon antarmuka).
 */
export function BrandMark({ variant = 'forest', size = 32 }: BrandMarkProps) {
  const outer = variant === 'light' ? '#FFFFFF' : '#174D38';
  const accent = '#D5B778';
  const core = variant === 'light' ? '#103629' : '#FFFFFF';

  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 36 36"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      aria-hidden="true"
      className="shrink-0"
    >
      <rect x="6" y="6" width="24" height="24" rx="2.5" fill={outer} />
      <rect
        x="6"
        y="6"
        width="24"
        height="24"
        rx="2.5"
        transform="rotate(45 18 18)"
        fill={outer}
      />
      <rect
        x="11"
        y="11"
        width="14"
        height="14"
        rx="1.5"
        stroke={accent}
        strokeWidth="1.5"
        transform="rotate(45 18 18)"
      />
      <circle cx="18" cy="18" r="3.2" fill={core} />
    </svg>
  );
}
