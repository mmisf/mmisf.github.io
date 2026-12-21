/**
 * Upload & hapus gambar di Google Drive melalui Google Apps Script (lihat `apps-script/Code.gs`).
 *
 * Setiap permintaan membawa Firebase ID token pengurus yang sedang login; Apps Script
 * memverifikasi token, peran, dan status aktif sebelum menyimpan berkas.
 * Request dikirim sebagai `text/plain` agar tidak memicu CORS preflight (Apps Script
 * tidak melayani OPTIONS).
 */

export type DriveAction = 'upload' | 'delete';

export interface DriveUploadResponse {
  ok: true;
  fileId: string;
  url: string;
  storagePath: string;
  contentType: string;
  sizeBytes: number;
}

interface DriveErrorResponse {
  ok: false;
  code?: string;
  error?: string;
}

export const DRIVE_PATH_PREFIX = 'drive:';

export function isDriveStoragePath(path: string): boolean {
  return path.startsWith(DRIVE_PATH_PREFIX);
}

/** Mengambil ID berkas Drive dari `drive:<id>` atau URL `lh3.googleusercontent.com/d/<id>`. */
export function extractDriveFileId(pathOrUrl: string): string | null {
  if (isDriveStoragePath(pathOrUrl)) return pathOrUrl.slice(DRIVE_PATH_PREFIX.length) || null;
  const match = pathOrUrl.match(/lh3\.googleusercontent\.com\/d\/([A-Za-z0-9_-]+)/);
  return match ? match[1] : null;
}

export async function fileToBase64(file: Blob): Promise<string> {
  const buffer = new Uint8Array(await file.arrayBuffer());
  let binary = '';
  const chunk = 0x8000;
  for (let i = 0; i < buffer.length; i += chunk) {
    binary += String.fromCharCode(...buffer.subarray(i, i + chunk));
  }
  return btoa(binary);
}

/** Menafsirkan jawaban Apps Script menjadi hasil atau Error berbahasa Indonesia. */
export function parseDriveResponse(status: number, text: string): DriveUploadResponse | { ok: true } {
  let body: DriveUploadResponse | DriveErrorResponse | { ok: true };
  try {
    body = JSON.parse(text);
  } catch {
    if (/<html/i.test(text)) {
      throw new Error(
        'Server upload Google Drive belum dapat diakses. Pastikan Apps Script sudah di-deploy dengan akses "Anyone".'
      );
    }
    throw new Error(`Jawaban server upload tidak dikenali (HTTP ${status}).`);
  }
  if (!body || body.ok !== true) {
    const err = body as DriveErrorResponse;
    throw new Error(err.error || 'Gagal memproses berkas di Google Drive.');
  }
  return body;
}

interface PostOptions {
  endpoint: string;
  payload: Record<string, unknown>;
  onProgress?: (percent: number) => void;
}

/**
 * Kirim ke Apps Script dengan `fetch` sebagai "simple request" (POST + text/plain, tanpa
 * header tambahan) agar browser TIDAK mengirim CORS preflight (OPTIONS). Apps Script tidak
 * dapat menjawab OPTIONS, sehingga permintaan dengan preflight selalu gagal.
 *
 * Catatan: jangan pakai XMLHttpRequest dengan `xhr.upload.onprogress` — memasang listener
 * upload memaksa preflight. Progres di sini diperkirakan dari waktu berjalan.
 */
async function postToAppsScript({ endpoint, payload, onProgress }: PostOptions): Promise<{ status: number; text: string }> {
  const body = JSON.stringify(payload);
  let timer: ReturnType<typeof setInterval> | undefined;
  if (onProgress) {
    let pct = 5;
    onProgress(pct);
    timer = setInterval(() => {
      // Naik perlahan mendekati 90% sampai server menjawab.
      pct = Math.min(90, pct + Math.max(1, Math.round((90 - pct) / 8)));
      onProgress(pct);
    }, 400);
  }
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 180_000);
  try {
    const res = await fetch(endpoint, {
      method: 'POST',
      body, // string body → Content-Type: text/plain;charset=UTF-8 (simple request)
      redirect: 'follow',
      signal: controller.signal,
    });
    return { status: res.status, text: await res.text() };
  } catch (error) {
    if (error instanceof DOMException && error.name === 'AbortError') {
      throw new Error('Upload ke Google Drive terlalu lama. Coba lagi atau gunakan gambar yang lebih kecil.');
    }
    throw new Error(
      'Gagal terhubung ke server upload Google Drive. Pastikan Apps Script di-deploy sebagai Web app dengan akses "Anyone", lalu coba lagi.'
    );
  } finally {
    clearTimeout(timeout);
    if (timer) clearInterval(timer);
  }
}

export async function uploadToDrive(params: {
  endpoint: string;
  idToken: string;
  folder: string;
  file: File;
  onProgress?: (percent: number) => void;
}): Promise<DriveUploadResponse> {
  const data = await fileToBase64(params.file);
  const { status, text } = await postToAppsScript({
    endpoint: params.endpoint,
    onProgress: params.onProgress,
    payload: {
      action: 'upload' satisfies DriveAction,
      idToken: params.idToken,
      folder: params.folder,
      fileName: params.file.name,
      mimeType: params.file.type,
      data,
    },
  });
  const result = parseDriveResponse(status, text) as DriveUploadResponse;
  params.onProgress?.(100);
  return result;
}

export async function deleteFromDrive(params: {
  endpoint: string;
  idToken: string;
  fileId: string;
}): Promise<void> {
  const { status, text } = await postToAppsScript({
    endpoint: params.endpoint,
    payload: { action: 'delete' satisfies DriveAction, idToken: params.idToken, fileId: params.fileId },
  });
  parseDriveResponse(status, text);
}
