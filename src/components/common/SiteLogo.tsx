import { useEffect, useState } from 'react';
import { BrandMark } from '@/src/components/common/BrandMark';
import { usePageContent, useSiteIdentity } from '@/src/hooks/useSiteContent';
import { useDataStoreOptional } from '@/src/hooks/useDataStore';
import { imageCandidates } from '@/src/utils/format';

interface SiteLogoProps {
  /** 'light' = untuk latar gelap (Footer, sidebar admin); 'forest' = untuk latar terang. */
  variant?: 'forest' | 'light';
  /** Tinggi logo dalam piksel. */
  size?: number;
  /** Tampilkan nama singkat di samping logo (mengikuti pengaturan "Logo & Ikon"). */
  withName?: boolean;
  nameClassName?: string;
}

/** Logo resmi bawaan (public/). Versi krem untuk latar hijau tua. */
const DEFAULT_LOGO = '/logo.png';
const DEFAULT_LOGO_LIGHT = '/logo-light.png';

/**
 * Logo situs: memakai gambar dari Konten Halaman → Logo & Ikon bila diisi, atau logo resmi
 * bawaan (public/logo.png). Bila semua gambar gagal dimuat, memakai logo geometris (BrandMark).
 */
export function SiteLogo({ variant = 'forest', size = 32, withName = false, nameClassName = '' }: SiteLogoProps) {
  const branding = usePageContent('branding');
  const identity = useSiteIdentity();
  // Di luar DataProvider (mis. pengujian) dianggap siap.
  const ready = useDataStoreOptional()?.siteContentReady ?? true;

  const raw = variant === 'light' ? branding.logoImageDark || branding.logoImage : branding.logoImage;
  // Urutan: logo unggahan (+ alamat cadangan Drive) → logo resmi bawaan di public/ → logo geometris.
  const candidates = [...imageCandidates(raw), variant === 'light' ? DEFAULT_LOGO_LIGHT : DEFAULT_LOGO];
  const [index, setIndex] = useState(0);
  useEffect(() => setIndex(0), [raw]);
  const src = candidates[index];
  const useImage = Boolean(src);
  const showName = withName && branding.showNameWithLogo !== 'false';

  if (!ready) {
    // Konten belum siap: tempat kosong seukuran logo, agar logo bawaan tidak berkedip.
    return <span aria-hidden="true" style={{ display: 'inline-block', width: size, height: size }} />;
  }

  return (
    <>
      {useImage ? (
        <img
          src={src}
          alt={showName ? '' : identity.name}
          style={{ height: size, width: 'auto', maxWidth: size * 5 }}
          className="object-contain shrink-0"
          referrerPolicy="no-referrer"
          onError={() => setIndex((i) => i + 1)}
        />
      ) : (
        <BrandMark variant={variant} size={size} />
      )}
      {showName && <span className={nameClassName}>{identity.shortName}</span>}
      {!showName && !useImage && withName && <span className="sr-only">{identity.shortName}</span>}
    </>
  );
}
