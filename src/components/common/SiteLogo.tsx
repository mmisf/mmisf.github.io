import { useState } from 'react';
import { BrandMark } from '@/src/components/common/BrandMark';
import { usePageContent, useSiteIdentity } from '@/src/hooks/useSiteContent';
import { normalizeImageUrl } from '@/src/utils/format';

interface SiteLogoProps {
  /** 'light' = untuk latar gelap (Footer, sidebar admin); 'forest' = untuk latar terang. */
  variant?: 'forest' | 'light';
  /** Tinggi logo dalam piksel. */
  size?: number;
  /** Tampilkan nama singkat di samping logo (mengikuti pengaturan "Logo & Ikon"). */
  withName?: boolean;
  nameClassName?: string;
}

/**
 * Logo situs: memakai gambar dari Konten Halaman → Logo & Ikon bila diisi,
 * atau logo geometris bawaan (BrandMark). Bila gambar gagal dimuat, kembali ke bawaan.
 */
export function SiteLogo({ variant = 'forest', size = 32, withName = false, nameClassName = '' }: SiteLogoProps) {
  const branding = usePageContent('branding');
  const identity = useSiteIdentity();
  const [failedSrc, setFailedSrc] = useState<string | null>(null);

  const raw = variant === 'light' ? branding.logoImageDark || branding.logoImage : branding.logoImage;
  const src = raw.trim() ? normalizeImageUrl(raw) : '';
  const useImage = Boolean(src) && failedSrc !== src;
  const showName = withName && branding.showNameWithLogo !== 'false';

  return (
    <>
      {useImage ? (
        <img
          src={src}
          alt={showName ? '' : identity.name}
          style={{ height: size, width: 'auto', maxWidth: size * 5 }}
          className="object-contain shrink-0"
          referrerPolicy="no-referrer"
          onError={() => setFailedSrc(src)}
        />
      ) : (
        <BrandMark variant={variant} size={size} />
      )}
      {showName && <span className={nameClassName}>{identity.shortName}</span>}
      {!showName && !useImage && withName && <span className="sr-only">{identity.shortName}</span>}
    </>
  );
}
