import { useEffect, useState } from 'react';
import { IconPhotoFilled } from '@tabler/icons-react';
import { imageCandidates } from '@/src/utils/format';

interface ImageWithFallbackProps {
  src: string;
  alt: string;
  className?: string;
  aspectClassName?: string;
  loading?: 'lazy' | 'eager';
  /** true selama konten belum siap: tampilkan blok kosong, bukan gambar bawaan. */
  pending?: boolean;
}

export function ImageWithFallback({
  src,
  alt,
  className = '',
  aspectClassName,
  loading = 'lazy',
  pending = false,
}: ImageWithFallbackProps) {
  const candidates = imageCandidates(src);
  const [index, setIndex] = useState(0);
  useEffect(() => setIndex(0), [src]);
  const failed = index >= candidates.length;

  if (pending) {
    return (
      <div
        className={`bg-[#EBE5D8] animate-pulse ${aspectClassName ?? 'w-full h-full'} ${className}`}
        aria-hidden="true"
      />
    );
  }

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
      src={candidates[index]}
      alt={alt}
      loading={loading}
      referrerPolicy="no-referrer"
      onError={() => setIndex((i) => i + 1)}
      className={`object-cover ${className}`}
    />
  );
}
