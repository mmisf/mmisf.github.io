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
