/**
 * Mode build website. Satu kode, dua situs:
 *   - public : mmisf.my.id        → hanya halaman publik (tanpa panel admin).
 *   - admin  : admin.mmisf.my.id  → hanya login & dashboard pengurus.
 *   - all    : keduanya (bawaan untuk `npm run dev` dan pengujian).
 * Diatur lewat VITE_APP_MODE saat build (lihat .github/workflows/deploy.yml).
 */
export type AppMode = 'public' | 'admin' | 'all';

const RAW_MODE = import.meta.env.VITE_APP_MODE;
export const APP_MODE: AppMode = RAW_MODE === 'public' || RAW_MODE === 'admin' ? RAW_MODE : 'all';

const trimSlash = (url: string) => url.replace(/\/+$/, '');

/** Alamat situs publik (dipakai tautan dari panel admin ke situs publik). */
export const PUBLIC_SITE_URL = trimSlash(import.meta.env.VITE_PUBLIC_SITE_URL || 'https://mmisf.my.id');
/** Alamat panel admin (untuk dokumentasi & tautan bila diperlukan). */
export const ADMIN_SITE_URL = trimSlash(import.meta.env.VITE_ADMIN_SITE_URL || 'https://admin.mmisf.my.id');

/**
 * Alamat halaman publik. Di mode `all` cukup path relatif (situs yang sama);
 * di mode `admin` halaman publik ada di domain lain, jadi pakai alamat lengkap.
 */
export function publicUrl(path: string): string {
  const p = path.startsWith('/') ? path : `/${path}`;
  return APP_MODE === 'admin' ? `${PUBLIC_SITE_URL}${p}` : p;
}
