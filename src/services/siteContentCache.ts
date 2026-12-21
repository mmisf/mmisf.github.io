import type { HomepageContent, SiteSettings } from '@/src/types/models';

/**
 * Salinan terakhir konten publik (pengaturan, Beranda, konten halaman, logo) di localStorage.
 * Dipakai sebagai isi awal saat halaman dibuka/di-refresh, sehingga gambar & teks yang
 * sudah diubah langsung tampil tanpa menunggu Firestore dan tanpa kedipan isi bawaan.
 * Data selalu diperbarui dari Firestore sesudahnya.
 */
export interface SiteContentSnapshot {
  settings: SiteSettings | null;
  homepage: Partial<HomepageContent> | null;
  pages: Record<string, Record<string, unknown>>;
  savedAt: string;
}

const VERSION = 1;

function storageKey(scope: string): string {
  return `mmisf:siteContent:v${VERSION}:${scope}`;
}

function storage(): Storage | null {
  try {
    return typeof window !== 'undefined' ? window.localStorage : null;
  } catch {
    return null; // mis. Safari mode privat yang memblokir storage
  }
}

export function readSiteContentCache(scope: string): SiteContentSnapshot | null {
  const s = storage();
  if (!s) return null;
  try {
    const raw = s.getItem(storageKey(scope));
    if (!raw) return null;
    const parsed = JSON.parse(raw) as SiteContentSnapshot;
    if (!parsed || typeof parsed !== 'object' || typeof parsed.pages !== 'object' || parsed.pages === null) return null;
    return parsed;
  } catch {
    return null;
  }
}

export function writeSiteContentCache(scope: string, snapshot: Omit<SiteContentSnapshot, 'savedAt'>): void {
  const s = storage();
  if (!s) return;
  try {
    s.setItem(storageKey(scope), JSON.stringify({ ...snapshot, savedAt: new Date().toISOString() }));
  } catch {
    // Kuota penuh / storage diblokir: abaikan, situs tetap berjalan tanpa cache.
  }
}
