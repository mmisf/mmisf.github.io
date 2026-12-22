/**
 * KONFIGURASI PENYIMPANAN GAMBAR
 *
 * Website ini menyimpan gambar upload di Google Drive melalui Google Apps Script
 * (folder `apps-script/`), karena Firebase Storage membutuhkan paket berbayar.
 *
 * Isi DRIVE_UPLOAD_URL dengan "Web app URL" hasil deploy Apps Script, contoh:
 *   https://script.google.com/macros/s/AKfycb.../exec
 *
 * URL ini boleh publik: setiap upload tetap diverifikasi dengan token login Firebase
 * dan peran pengurus. Bisa juga di-override lewat env VITE_DRIVE_UPLOAD_URL.
 *
 * Bila dikosongkan, upload memakai Firebase Storage (perlu paket Blaze).
 */
const DRIVE_UPLOAD_URL =
    'https://script.google.com/macros/s/AKfycbyQe2iM696PCGl5_EU3XBBjGYiD1YTpEDXeZY3H_wHsYrjCWeBqSeA2JxnMs9f_clwxmA/exec';

export const MEDIA_CONFIG = {
  driveUploadUrl: ((import.meta.env.VITE_DRIVE_UPLOAD_URL as string | undefined) ?? '').trim() || DRIVE_UPLOAD_URL,
};

export type MediaProvider = 'drive' | 'firebase-storage';

export function getMediaProvider(): MediaProvider {
  return MEDIA_CONFIG.driveUploadUrl ? 'drive' : 'firebase-storage';
}

/**
 * Batas ukuran berkas per upload (MB).
 * - Google Drive via Apps Script: 35 MB. Ini batas teknis, bukan aturan aplikasi:
 *   Apps Script menerima maksimal ±50 MB per permintaan, dan base64 menambah ±33%.
 *   Harus sama dengan MAX_BYTES di apps-script/Code.gs.
 * - Firebase Storage: 5 MB (mengikuti storage.rules).
 */
export const DRIVE_MAX_UPLOAD_MB = 35;
export const FIREBASE_STORAGE_MAX_UPLOAD_MB = 5;

export function getMaxUploadMB(): number {
  return getMediaProvider() === 'drive' ? DRIVE_MAX_UPLOAD_MB : FIREBASE_STORAGE_MAX_UPLOAD_MB;
}
