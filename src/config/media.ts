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
  'https://script.google.com/macros/s/AKfycbxLYVMSadI2NHbDtFyCODgqIUylTzOORow3g_pErptwg6YqI4dvaDuVc7255ofBiFApJA/exec';

export const MEDIA_CONFIG = {
  driveUploadUrl: ((import.meta.env.VITE_DRIVE_UPLOAD_URL as string | undefined) ?? '').trim() || DRIVE_UPLOAD_URL,
};

export type MediaProvider = 'drive' | 'firebase-storage';

export function getMediaProvider(): MediaProvider {
  return MEDIA_CONFIG.driveUploadUrl ? 'drive' : 'firebase-storage';
}
