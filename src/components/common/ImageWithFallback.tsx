import { useState } from 'react';
import { IconPhotoFilled } from '@tabler/icons-react';
import { normalizeImageUrl } from '@/src/utils/format';

interface ImageWithFallbackProps {
  src: string;
  alt: string;
  className?: string;
  aspectClassName?: string;
  loading?: 'lazy' | 'eager';
}

export function ImageWithFallback({
  src,
  alt,
  className = '',
  aspectClassName,
  loading = 'lazy',
}: ImageWithFallbackProps) {
  const [failed, setFailed] = useState(false);

  if (!src || failed) {
    return (
      <div
        className={`flex flex-col items-center justify-center bg-[#EBE5D8] text-[#174D38] geometric-lattice ${
          aspectClassName ?? 'w-full h-full'
        } ${className}`}
        role="img"
        aria-label={alt}
      >
        <IconPhotoFilled size={28} className="text-[#174D38]/70 mb-2" />
        <span className="text-xs font-medium text-[#5A5F5A] px-4 text-center line-clamp-2">
          {alt}
        </span>
      </div>
    );
  }

  return (
    <img
      src={normalizeImageUrl(src)}
      alt={alt}
      loading={loading}
      referrerPolicy="no-referrer"
      onError={() => setFailed(true)}
      className={`object-cover ${className}`}
    />
  );
}
