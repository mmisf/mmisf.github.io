import { useCallback, useEffect, useRef, useState } from 'react';
import { IconChevronLeft, IconChevronRight } from '@tabler/icons-react';
import { ImageWithFallback } from '@/src/components/common/ImageWithFallback';

interface HeroSlideshowProps {
  images: string[];
  alt: string;
  /** true selama konten belum siap (tampilkan blok kosong). */
  pending?: boolean;
  /** Lama tiap foto tampil, dalam milidetik. */
  intervalMs?: number;
  className?: string;
  /**
   * 'card' = panah di kiri-kanan & titik di pojok kanan atas.
   * 'banner' = foto latar penuh dengan zoom pelan; kontrol dikumpulkan di pojok kanan bawah.
   * 'fullbleed' = foto latar selebar layar dengan zoom pelan; panah tipis di kiri-kanan,
   *   titik di pojok kanan bawah (bagian tengah bawah dibiarkan kosong untuk ikon gulir).
   */
  variant?: 'card' | 'banner' | 'fullbleed';
}

function prefersReducedMotion(): boolean {
  try {
    return typeof window !== 'undefined' && window.matchMedia?.('(prefers-reduced-motion: reduce)').matches === true;
  } catch {
    return false;
  }
}

/**
 * Slideshow foto dengan efek pudar. Berganti otomatis, berhenti saat kursor di atasnya,
 * saat tab tidak aktif, atau bila pengguna memilih "kurangi gerakan". Bisa digeser di HP.
 */
export function HeroSlideshow({
  images,
  alt,
  pending = false,
  intervalMs = 5000,
  className = '',
  variant = 'card',
}: HeroSlideshowProps) {
  const banner = variant === 'banner';
  const fullbleed = variant === 'fullbleed';
  const zoom = banner || fullbleed;
  const count = images.length;
  const [index, setIndex] = useState(0);
  const [hovered, setHovered] = useState(false);
  const [focused, setFocused] = useState(false);
  const paused = hovered || focused;
  // Foto selain yang pertama baru dimuat setelah pernah (akan) tampil, agar halaman tetap ringan.
  const [loaded, setLoaded] = useState<Set<number>>(() => new Set([0, 1]));
  const touchX = useRef<number | null>(null);
  const reduceMotion = useRef(prefersReducedMotion());

  useEffect(() => {
    if (index >= count) setIndex(0);
  }, [count, index]);

  const go = useCallback(
    (next: number) => {
      if (count === 0) return;
      const i = ((next % count) + count) % count;
      setIndex(i);
      setLoaded((prev) => {
        const n = (i + 1) % count;
        if (prev.has(i) && prev.has(n)) return prev;
        const s = new Set(prev);
        s.add(i);
        s.add(n);
        return s;
      });
    },
    [count]
  );

  useEffect(() => {
    if (pending || paused || count < 2 || reduceMotion.current) return;
    const id = window.setInterval(() => {
      if (typeof document !== 'undefined' && document.hidden) return;
      go(index + 1);
    }, intervalMs);
    return () => window.clearInterval(id);
  }, [pending, paused, count, index, intervalMs, go]);

  if (pending || count <= 1) {
    return (
      <div className={`relative w-full h-full overflow-hidden ${className}`}>
        <ImageWithFallback
          src={images[0] ?? ''}
          alt={alt}
          pending={pending}
          loading="eager"
          className={`w-full h-full ${zoom && !pending ? 'hero-kenburns' : ''}`}
        />
      </div>
    );
  }

  return (
    <div
      className={`relative w-full h-full overflow-hidden ${className}`}
      role="region"
      aria-roledescription="carousel"
      aria-label={alt}
      onMouseEnter={() => setHovered(true)}
      onMouseLeave={() => setHovered(false)}
      onFocus={() => setFocused(true)}
      onBlur={(e) => {
        if (!e.currentTarget.contains(e.relatedTarget as Node | null)) setFocused(false);
      }}
      onTouchStart={(e) => {
        touchX.current = e.touches[0]?.clientX ?? null;
      }}
      onTouchEnd={(e) => {
        const start = touchX.current;
        touchX.current = null;
        const end = e.changedTouches[0]?.clientX;
        if (start == null || end == null || Math.abs(end - start) < 40) return;
        go(end < start ? index + 1 : index - 1);
      }}
      onKeyDown={(e) => {
        if (e.key === 'ArrowRight') go(index + 1);
        if (e.key === 'ArrowLeft') go(index - 1);
      }}
    >
      {images.map((src, i) => (
        <div
          key={`${i}-${src}`}
          className={`absolute inset-0 transition-opacity duration-700 ease-in-out ${
            i === index ? 'opacity-100' : 'opacity-0 pointer-events-none'
          }`}
          aria-hidden={i !== index}
          role="group"
          aria-roledescription="slide"
          aria-label={`Foto ${i + 1} dari ${count}`}
        >
          {loaded.has(i) && (
            <ImageWithFallback
              // key berubah saat slide aktif agar animasi zoom diulang dari awal.
              key={zoom && i === index ? `on-${index}` : 'off'}
              src={src}
              alt={i === index ? alt : ''}
              loading={i === 0 ? 'eager' : 'lazy'}
              className={`w-full h-full ${zoom && i === index ? 'hero-kenburns' : ''}`}
            />
          )}
        </div>
      ))}

      {fullbleed ? (
        <>
          <button
            type="button"
            onClick={() => go(index - 1)}
            aria-label="Foto sebelumnya"
            className="hidden sm:flex absolute left-4 lg:left-8 top-1/2 -translate-y-1/2 z-20 w-12 h-12 rounded-full border border-white/40 bg-white/10 hover:bg-white/25 text-white items-center justify-center backdrop-blur-sm cursor-pointer editorial-btn"
          >
            <IconChevronLeft size={22} />
          </button>
          <button
            type="button"
            onClick={() => go(index + 1)}
            aria-label="Foto berikutnya"
            className="hidden sm:flex absolute right-4 lg:right-8 top-1/2 -translate-y-1/2 z-20 w-12 h-12 rounded-full border border-white/40 bg-white/10 hover:bg-white/25 text-white items-center justify-center backdrop-blur-sm cursor-pointer editorial-btn"
          >
            <IconChevronRight size={22} />
          </button>
          <div className="absolute bottom-6 md:bottom-20 right-5 sm:right-8 z-20 flex items-center gap-2">
            <span className="text-[11px] font-semibold tracking-[0.18em] text-white/85 tabular-nums mr-1">
              {String(index + 1).padStart(2, '0')} / {String(count).padStart(2, '0')}
            </span>
            {images.map((_, i) => (
              <button
                key={i}
                type="button"
                onClick={() => go(i)}
                aria-label={`Tampilkan foto ${i + 1}`}
                aria-current={i === index}
                className={`h-[3px] rounded-full transition-all duration-500 cursor-pointer ${
                  i === index ? 'w-8 bg-[#D5B778]' : 'w-4 bg-white/50 hover:bg-white'
                }`}
              />
            ))}
          </div>
        </>
      ) : banner ? (
        <div className="absolute bottom-5 right-5 sm:bottom-7 sm:right-7 z-20 flex items-center gap-3">
          <div className="hidden sm:flex items-center gap-1.5 px-3 py-2.5 rounded-full bg-white/15 border border-white/25 backdrop-blur-md">
            {images.map((_, i) => (
              <button
                key={i}
                type="button"
                onClick={() => go(i)}
                aria-label={`Tampilkan foto ${i + 1}`}
                aria-current={i === index}
                className={`h-1.5 rounded-full transition-all duration-500 cursor-pointer ${
                  i === index ? 'w-7 bg-[#D5B778]' : 'w-1.5 bg-white/60 hover:bg-white'
                }`}
              />
            ))}
          </div>
          <span className="sm:hidden text-xs font-semibold text-white tabular-nums px-3 py-2 rounded-full bg-white/15 border border-white/25 backdrop-blur-md">
            {String(index + 1).padStart(2, '0')} / {String(count).padStart(2, '0')}
          </span>
          <button
            type="button"
            onClick={() => go(index - 1)}
            aria-label="Foto sebelumnya"
            className="w-11 h-11 rounded-full bg-white/15 hover:bg-white/30 border border-white/30 text-white flex items-center justify-center backdrop-blur-md cursor-pointer editorial-btn"
          >
            <IconChevronLeft size={20} />
          </button>
          <button
            type="button"
            onClick={() => go(index + 1)}
            aria-label="Foto berikutnya"
            className="w-11 h-11 rounded-full bg-[#D5B778] hover:bg-[#E3C88E] text-[#103629] flex items-center justify-center cursor-pointer editorial-btn"
          >
            <IconChevronRight size={20} />
          </button>
        </div>
      ) : (
        <>
        <button
          type="button"
          onClick={() => go(index - 1)}
          aria-label="Foto sebelumnya"
          className="absolute left-3 top-1/2 -translate-y-1/2 z-20 w-9 h-9 rounded-full bg-[#103629]/55 hover:bg-[#103629]/80 text-[#F5F1E8] flex items-center justify-center backdrop-blur-sm cursor-pointer"
        >
          <IconChevronLeft size={20} />
        </button>
        <button
          type="button"
          onClick={() => go(index + 1)}
          aria-label="Foto berikutnya"
          className="absolute right-3 top-1/2 -translate-y-1/2 z-20 w-9 h-9 rounded-full bg-[#103629]/55 hover:bg-[#103629]/80 text-[#F5F1E8] flex items-center justify-center backdrop-blur-sm cursor-pointer"
        >
          <IconChevronRight size={20} />
        </button>

        <div className="absolute top-4 right-4 z-20 flex items-center gap-1.5 px-2.5 py-2 rounded-full bg-[#103629]/45 backdrop-blur-sm">
          {images.map((_, i) => (
            <button
              key={i}
              type="button"
              onClick={() => go(i)}
              aria-label={`Tampilkan foto ${i + 1}`}
              aria-current={i === index}
              className={`h-1.5 rounded-full transition-all cursor-pointer ${
                i === index ? 'w-6 bg-[#D5B778]' : 'w-1.5 bg-[#F5F1E8]/70 hover:bg-[#F5F1E8]'
              }`}
            />
          ))}
        </div>
        </>
      )}
    </div>
  );
}
