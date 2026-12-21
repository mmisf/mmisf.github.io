import { describe, expect, it } from 'vitest';
import { extractDriveFileId, fileToBase64, parseDriveResponse } from '@/src/services/media/driveUploadService';

describe('driveUploadService', () => {
  it('mengambil ID berkas dari path drive: maupun URL lh3', () => {
    expect(extractDriveFileId('drive:Abc_123-x')).toBe('Abc_123-x');
    expect(extractDriveFileId('https://lh3.googleusercontent.com/d/Abc_123-x')).toBe('Abc_123-x');
    expect(extractDriveFileId('gallery/123-foto.jpg')).toBeNull();
  });
  it('meneruskan pesan error dari Apps Script', () => {
    expect(() => parseDriveResponse(200, JSON.stringify({ ok: false, error: 'Peran Anda tidak berwenang.' }))).toThrow('Peran Anda tidak berwenang.');
  });
  it('memberi pesan jelas bila Apps Script belum di-deploy untuk publik (halaman login Google)', () => {
    expect(() => parseDriveResponse(200, '<!DOCTYPE html><html>Sign in</html>')).toThrow(/Anyone/);
  });
  it('mengembalikan hasil sukses', () => {
    const ok = { ok: true, fileId: 'f1', url: 'https://lh3.googleusercontent.com/d/f1', storagePath: 'drive:f1', contentType: 'image/png', sizeBytes: 10 };
    expect(parseDriveResponse(200, JSON.stringify(ok))).toEqual(ok);
  });
  it('mengubah berkas ke base64 dengan benar', async () => {
    const bytes = new Uint8Array([0xff, 0xd8, 0xff, 0x00, 0x41]);
    expect(await fileToBase64(new Blob([bytes]))).toBe(Buffer.from(bytes).toString('base64'));
  });
});

describe('batas ukuran upload', () => {
  it('Drive: 35 MB, konsisten dengan apps-script/Code.gs', async () => {
    const { DRIVE_MAX_UPLOAD_MB } = await import('@/src/config/media');
    const { readFileSync } = await import('node:fs');
    const gs = readFileSync('apps-script/Code.gs', 'utf8');
    const m = gs.match(/MAX_BYTES:\s*(\d+)\s*\*\s*1024\s*\*\s*1024/);
    expect(Number(m?.[1])).toBe(DRIVE_MAX_UPLOAD_MB);
  });
  it('validasi klien menerima 20 MB dan menolak di atas batas', async () => {
    const { validateUploadFile } = await import('@/src/services/firebase/storageService');
    const fake = (mb: number) => ({ type: 'image/jpeg', size: mb * 1024 * 1024 }) as File;
    expect(validateUploadFile(fake(20))).toBeNull();
    expect(validateUploadFile(fake(36))).toMatch(/35 MB/);
  });
});

describe('uploadToDrive: tanpa CORS preflight', () => {
  it('memakai fetch POST dengan body string dan tanpa header kustom (simple request)', async () => {
    const { uploadToDrive } = await import('@/src/services/media/driveUploadService');
    const calls: { url: string; init: RequestInit }[] = [];
    const ok = { ok: true, fileId: 'f1', url: 'https://lh3.googleusercontent.com/d/f1', storagePath: 'drive:f1', contentType: 'image/jpeg', sizeBytes: 3 };
    const original = globalThis.fetch;
    globalThis.fetch = (async (url: string, init: RequestInit) => {
      calls.push({ url, init });
      return new Response(JSON.stringify(ok), { status: 200 });
    }) as typeof fetch;
    try {
      const progress: number[] = [];
      const file = new File([new Uint8Array([0xff, 0xd8, 0xff])], 'a.jpg', { type: 'image/jpeg' });
      const res = await uploadToDrive({ endpoint: 'https://script.google.com/macros/s/X/exec', idToken: 't', folder: 'gallery', file, onProgress: (p) => progress.push(p) });
      expect(res.fileId).toBe('f1');
      expect(calls).toHaveLength(1);
      expect(calls[0].init.method).toBe('POST');
      expect(typeof calls[0].init.body).toBe('string');
      expect(calls[0].init.headers).toBeUndefined();
      expect(progress.at(-1)).toBe(100);
    } finally {
      globalThis.fetch = original;
    }
  });
  it('kegagalan jaringan memberi petunjuk soal akses "Anyone"', async () => {
    const { uploadToDrive } = await import('@/src/services/media/driveUploadService');
    const original = globalThis.fetch;
    globalThis.fetch = (async () => { throw new TypeError('Failed to fetch'); }) as typeof fetch;
    try {
      const file = new File([new Uint8Array([1])], 'a.jpg', { type: 'image/jpeg' });
      await expect(uploadToDrive({ endpoint: 'https://x/exec', idToken: 't', folder: 'gallery', file })).rejects.toThrow(/Anyone/);
    } finally {
      globalThis.fetch = original;
    }
  });
});

describe('normalizeImageUrl', () => {
  it('mengubah berbagai link halaman Google Drive menjadi link gambar langsung', async () => {
    const { normalizeImageUrl } = await import('@/src/utils/format');
    const id = '18pNfgCYk_dPxTF4iodg9zPX-GxRabc12';
    const target = `https://lh3.googleusercontent.com/d/${id}`;
    expect(normalizeImageUrl(`https://drive.google.com/file/d/${id}/view?usp=sharing`)).toBe(target);
    expect(normalizeImageUrl(`https://drive.google.com/file/d/${id}/view?usp=drive_link`)).toBe(target);
    expect(normalizeImageUrl(`https://drive.google.com/open?id=${id}`)).toBe(target);
    expect(normalizeImageUrl(`https://drive.google.com/uc?export=view&id=${id}`)).toBe(target);
    expect(normalizeImageUrl(`  https://drive.google.com/thumbnail?id=${id}&sz=w1000 `)).toBe(target);
  });
  it('link lain tidak diubah', async () => {
    const { normalizeImageUrl } = await import('@/src/utils/format');
    expect(normalizeImageUrl('https://contoh.id/a.jpg')).toBe('https://contoh.id/a.jpg');
    expect(normalizeImageUrl('/src/assets/images/x.jpg')).toBe('/src/assets/images/x.jpg');
    expect(normalizeImageUrl('https://drive.google.com/drive/folders/1G-EVh_Wt8Rr3DbRlWh0wSSXuAI7GBAw2')).toBe('https://drive.google.com/drive/folders/1G-EVh_Wt8Rr3DbRlWh0wSSXuAI7GBAw2');
    expect(normalizeImageUrl(undefined)).toBe('');
  });
});

describe('imageCandidates', () => {
  it('gambar Drive punya alamat cadangan; gambar lain tidak', async () => {
    const { imageCandidates } = await import('@/src/utils/format');
    expect(imageCandidates('https://drive.google.com/file/d/Abc_123456789/view')).toEqual([
      'https://lh3.googleusercontent.com/d/Abc_123456789',
      'https://drive.google.com/thumbnail?id=Abc_123456789&sz=w2000',
    ]);
    expect(imageCandidates('/src/assets/a.jpg')).toEqual(['/src/assets/a.jpg']);
    expect(imageCandidates('')).toEqual([]);
  });
});
