/**
 * Menjalankan apps-script/Code.gs di Node dengan layanan Google (Drive, UrlFetch, dll.) tiruan,
 * untuk menguji pengecekan login, peran, status, folder, dan validasi berkas.
 */
import { readFileSync } from 'node:fs';
import vm from 'node:vm';
import { beforeEach, describe, expect, it } from 'vitest';

const TOKEN = 'x'.repeat(200);
const JPEG = Buffer.from([0xff, 0xd8, 0xff, 0xe0, 0, 0x10, 0x4a, 0x46, 0x49, 0x46, 0, 1]);
const PNG = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0, 0, 0, 0]);

type Profile = { role: string; status?: string } | null;

interface World {
  tokenValid: boolean;
  account: { localId: string; email: string; emailVerified: boolean };
  profile: Profile;
  firestoreStatus?: number;
  files: Map<string, FakeFile>;
}

class FakeFolder {
  children = new Map<string, FakeFolder>();
  constructor(public id: string, public name: string, public parent: FakeFolder | null, private world: World) {}
  getId() { return this.id; }
  getName() { return this.name; }
  getUrl() { return `https://drive.google.com/drive/folders/${this.id}`; }
  getParents() { return iter(this.parent ? [this.parent] : []); }
  getFoldersByName(name: string) { return iter(this.children.has(name) ? [this.children.get(name)!] : []); }
  createFolder(name: string) {
    const f = new FakeFolder(`folder_${name}_${Math.random().toString(36).slice(2, 8)}`, name, this, this.world);
    this.children.set(name, f);
    return f;
  }
  createFile(blob: { bytes: number[]; mime: string; name: string }) {
    const f = new FakeFile(`file_${this.world.files.size + 1}_abcdefghij`, blob.name, this);
    this.world.files.set(f.id, f);
    return f;
  }
}

class FakeFile {
  trashed = false;
  sharing: string[] = [];
  description = '';
  constructor(public id: string, public name: string, public parent: FakeFolder) {}
  getId() { return this.id; }
  getParents() { return iter([this.parent]); }
  setDescription(d: string) { this.description = d; }
  setSharing(a: string, p: string) { this.sharing = [a, p]; }
  setTrashed(t: boolean) { this.trashed = t; }
}

function iter<T>(items: T[]) {
  let i = 0;
  return { hasNext: () => i < items.length, next: () => items[i++] };
}

function loadScript(world: World) {
  const props = new Map<string, string>();
  const folders = new Map<string, FakeFolder>();
  const myDrive = new FakeFolder('root', 'My Drive', null, world);
  const sandbox: Record<string, unknown> = {
    Logger: { log: () => undefined },
    PropertiesService: {
      getScriptProperties: () => ({
        getProperty: (k: string) => props.get(k) ?? null,
        setProperty: (k: string, v: string) => props.set(k, v),
      }),
    },
    DriveApp: {
      Access: { ANYONE_WITH_LINK: 'ANYONE_WITH_LINK' },
      Permission: { VIEW: 'VIEW' },
      createFolder: (name: string) => {
        const f = myDrive.createFolder(name);
        folders.set(f.id, f);
        return f;
      },
      getFolderById: (id: string) => {
        const f = folders.get(id);
        if (!f) throw new Error('not found');
        return f;
      },
      getFileById: (id: string) => {
        const f = world.files.get(id);
        if (!f) throw new Error('not found');
        return f;
      },
    },
    UrlFetchApp: {
      fetch: (url: string) => {
        if (url.includes('accounts:lookup')) {
          return response(world.tokenValid ? 200 : 400, world.tokenValid ? { users: [world.account] } : { error: {} });
        }
        if (url.includes('firestore.googleapis.com')) {
          if (world.firestoreStatus) return response(world.firestoreStatus, {});
          if (!world.profile) return response(404, {});
          const fields: Record<string, { stringValue: string }> = { role: { stringValue: world.profile.role } };
          if (world.profile.status) fields.status = { stringValue: world.profile.status };
          return response(200, { fields });
        }
        throw new Error('unexpected url ' + url);
      },
    },
    Utilities: {
      // Apps Script mengembalikan byte bertanda (-128..127), ditiru di sini.
      base64Decode: (s: string) => Array.from(Buffer.from(s, 'base64')).map((b) => (b > 127 ? b - 256 : b)),
      newBlob: (bytes: number[], mime: string, name: string) => ({ bytes, mime, name }),
    },
    ContentService: {
      MimeType: { JSON: 'json' },
      createTextOutput: (text: string) => ({ setMimeType: () => ({ text }) }),
    },
  };
  vm.createContext(sandbox);
  vm.runInContext(readFileSync('apps-script/Code.gs', 'utf8'), sandbox);
  const post = (body: Record<string, unknown>) => {
    const out = (sandbox.doPost as (e: unknown) => { text: string })({ postData: { contents: JSON.stringify(body) } });
    return JSON.parse(out.text);
  };
  return { post, sandbox, folders };
}

function response(code: number, body: unknown) {
  return { getResponseCode: () => code, getContentText: () => JSON.stringify(body) };
}

let world: World;
const upload = (folder: string, bytes: Buffer, mimeType = 'image/jpeg') =>
  loadScript(world).post({ action: 'upload', idToken: TOKEN, folder, fileName: 'Foto Kegiatan!.jpg', mimeType, data: bytes.toString('base64') });

beforeEach(() => {
  world = {
    tokenValid: true,
    account: { localId: 'UidEditor', email: 'editor@contoh.id', emailVerified: true },
    profile: { role: 'editor', status: 'active' },
    files: new Map(),
  };
});

describe('Apps Script: otorisasi', () => {
  it('menolak token kosong/pendek dan token tidak valid', () => {
    expect(loadScript(world).post({ action: 'upload', idToken: 'abc' }).code).toBe('unauthenticated');
    world.tokenValid = false;
    expect(upload('gallery', JPEG).code).toBe('unauthenticated');
  });
  it('menolak akun yang belum terdaftar sebagai pengurus', () => {
    world.profile = null;
    expect(upload('gallery', JPEG)).toMatchObject({ ok: false, code: 'forbidden' });
  });
  it('menolak akun nonaktif meski perannya administrator', () => {
    world.profile = { role: 'administrator', status: 'inactive' };
    expect(upload('gallery', JPEG).code).toBe('forbidden');
  });
  it('menolak peran tidak dikenal', () => {
    world.profile = { role: 'owner', status: 'active' };
    expect(upload('gallery', JPEG).code).toBe('forbidden');
  });
  it('mengizinkan pemilik proyek terverifikasi walau profil belum dibuat', () => {
    world.account = { localId: 'UidOwner', email: 'fahruladitya.work@gmail.com', emailVerified: true };
    world.profile = null;
    expect(upload('members', JPEG).ok).toBe(true);
  });
  it('email pemilik yang belum terverifikasi tidak diistimewakan', () => {
    world.account = { localId: 'UidFake', email: 'fahruladitya.work@gmail.com', emailVerified: false };
    world.profile = null;
    expect(upload('gallery', JPEG).code).toBe('forbidden');
  });
  it('gagal membaca Firestore → error sementara, bukan izin', () => {
    world.firestoreStatus = 500;
    expect(upload('gallery', JPEG).code).toBe('unavailable');
  });
});

describe('Apps Script: hak per folder (sama dengan storage.rules)', () => {
  it('editor boleh ke gallery/articles, tidak ke events/members', () => {
    expect(upload('gallery', JPEG).ok).toBe(true);
    expect(upload('articles', JPEG).ok).toBe(true);
    expect(upload('events', JPEG).code).toBe('forbidden');
    expect(upload('members', JPEG).code).toBe('forbidden');
  });
  it('event_manager hanya events', () => {
    world.profile = { role: 'event_manager', status: 'active' };
    expect(upload('events', JPEG).ok).toBe(true);
    expect(upload('gallery', JPEG).code).toBe('forbidden');
  });
  it('profil lama tanpa status dianggap aktif', () => {
    world.profile = { role: 'administrator' };
    expect(upload('events', JPEG).ok).toBe(true);
  });
  it('folder homepage (foto Beranda) hanya untuk administrator & super admin', () => {
    expect(upload('homepage', JPEG).code).toBe('forbidden'); // editor
    world.profile = { role: 'administrator', status: 'active' };
    expect(upload('homepage', JPEG).ok).toBe(true);
  });
  it('bendahara hanya boleh mengunggah nota ke folder finance; editor tidak ke finance', () => {
    expect(upload('finance', JPEG).code).toBe('forbidden'); // editor
    world.profile = { role: 'bendahara', status: 'active' };
    expect(upload('finance', JPEG).ok).toBe(true);
    expect(upload('gallery', JPEG).code).toBe('forbidden');
    expect(upload('homepage', JPEG).code).toBe('forbidden');
  });
  it('folder di luar daftar ditolak', () => {
    world.profile = { role: 'super_admin', status: 'active' };
    expect(upload('../rahasia', JPEG).code).toBe('bad_request');
  });
});

describe('Apps Script: validasi berkas & hasil', () => {
  it('menyimpan ke subfolder, dibagikan view-only, mengembalikan URL gambar', () => {
    const res = upload('gallery', JPEG);
    expect(res).toMatchObject({ ok: true, contentType: 'image/jpeg', sizeBytes: JPEG.length });
    expect(res.url).toBe(`https://lh3.googleusercontent.com/d/${res.fileId}`);
    expect(res.storagePath).toBe(`drive:${res.fileId}`);
    const file = world.files.get(res.fileId)!;
    expect(file.parent.getName()).toBe('gallery');
    expect(file.sharing).toEqual(['ANYONE_WITH_LINK', 'VIEW']);
    expect(file.name).toMatch(/^\d+-foto-kegiatan-.jpg$/);
    expect(file.description).toContain('editor@contoh.id');
  });
  it('menolak MIME yang tidak diizinkan dan isi yang tidak cocok dengan MIME', () => {
    expect(upload('gallery', JPEG, 'image/gif').code).toBe('bad_request');
    expect(upload('gallery', PNG, 'image/jpeg').code).toBe('bad_request');
    expect(upload('gallery', Buffer.from('<script>alert(1)</script>'), 'image/png').code).toBe('bad_request');
    expect(upload('gallery', PNG, 'image/png').ok).toBe(true);
  });
  it('menerima berkas besar hingga 35 MB (dulu dibatasi 5 MB)', () => {
    const tenMB = Buffer.concat([JPEG, Buffer.alloc(10 * 1024 * 1024)]);
    expect(upload('gallery', tenMB)).toMatchObject({ ok: true, sizeBytes: tenMB.length });
  });
  it('menolak berkas di atas batas teknis 35 MB dengan pesan yang jelas', () => {
    const big = Buffer.concat([JPEG, Buffer.alloc(35 * 1024 * 1024)]);
    const res = upload('gallery', big);
    expect(res.code).toBe('too_large');
    expect(res.error).toContain('35 MB');
  });
});

describe('Apps Script: hapus', () => {
  it('hanya berkas di folder media website, sesuai hak folder', () => {
    const script = loadScript(world);
    const up = script.post({ action: 'upload', idToken: TOKEN, folder: 'gallery', fileName: 'a.jpg', mimeType: 'image/jpeg', data: JPEG.toString('base64') });
    expect(up.ok).toBe(true);

    world.profile = { role: 'event_manager', status: 'active' };
    expect(script.post({ action: 'delete', idToken: TOKEN, fileId: up.fileId }).code).toBe('forbidden');

    world.profile = { role: 'editor', status: 'active' };
    expect(script.post({ action: 'delete', idToken: TOKEN, fileId: up.fileId }).ok).toBe(true);
    expect(world.files.get(up.fileId)!.trashed).toBe(true);

    // Berkas Drive lain di luar folder media tidak boleh disentuh.
    const outsider = new FakeFile('outsider_file_123', 'cv.pdf', new FakeFolder('elsewhere', 'Pribadi', null, world));
    world.files.set(outsider.id, outsider);
    world.profile = { role: 'super_admin', status: 'active' };
    expect(script.post({ action: 'delete', idToken: TOKEN, fileId: outsider.id }).code).toBe('forbidden');
    expect(outsider.trashed).toBe(false);
  });
  it('aksi tidak dikenal ditolak', () => {
    expect(loadScript(world).post({ action: 'list', idToken: TOKEN }).code).toBe('bad_request');
  });
});
