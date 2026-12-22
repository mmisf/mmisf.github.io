import { useEffect } from 'react';
import { useDataStoreOptional } from '@/src/hooks/useDataStore';
import { usePageContent } from '@/src/hooks/useSiteContent';
import { normalizeImageUrl } from '@/src/utils/format';

const DEFAULT_FAVICON = '/favicon.png';
const DEFAULT_APPLE_ICON = '/apple-touch-icon.png';

function setLink(rel: string, href: string) {
  let el = document.head.querySelector<HTMLLinkElement>(`link[rel="${rel}"]`);
  if (!el) {
    el = document.createElement('link');
    el.rel = rel;
    document.head.appendChild(el);
  }
  if (el.getAttribute('href') !== href) el.href = href;
  // Biarkan browser menebak tipe gambar (PNG/JPG/WebP/SVG).
  el.removeAttribute('type');
}

function setMeta(name: string, content: string) {
  let el = document.head.querySelector<HTMLMetaElement>(`meta[name="${name}"]`);
  if (!el) {
    el = document.createElement('meta');
    el.name = name;
    document.head.appendChild(el);
  }
  el.content = content;
}

/** Memperbarui judul tab, deskripsi, dan favicon sesuai Konten Halaman → Logo & Ikon. */
export function SiteHead() {
  const branding = usePageContent('branding');
  const ready = useDataStoreOptional()?.siteContentReady ?? true;

  useEffect(() => {
    if (ready) document.title = branding.siteTitle;
  }, [ready, branding.siteTitle]);

  useEffect(() => {
    if (branding.siteDescription.trim()) setMeta('description', branding.siteDescription);
  }, [branding.siteDescription]);

  useEffect(() => {
    if (!ready) return;
    const custom = branding.favicon.trim() ? normalizeImageUrl(branding.favicon) : '';
    setLink('icon', custom || DEFAULT_FAVICON);
    setLink('apple-touch-icon', custom || DEFAULT_APPLE_ICON);
  }, [ready, branding.favicon]);

  return null;
}
