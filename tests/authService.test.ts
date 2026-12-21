/**
 * Unit test logika penyediaan akun (tanpa jaringan): Firestore & Firebase app di-mock.
 * Jalankan: npm test
 */
import { beforeEach, describe, expect, it, vi } from 'vitest';

const store = new Map<string, Record<string, unknown>>();
const writes: { path: string; data: Record<string, unknown> }[] = [];

vi.mock('firebase/firestore', () => ({
  doc: (_db: unknown, collection: string, id: string) => ({ path: `${collection}/${id}`, id }),
  getDoc: async (ref: { path: string; id: string }) => {
    const data = store.get(ref.path);
    return { id: ref.id, exists: () => data !== undefined, data: () => data };
  },
  setDoc: async (ref: { path: string }, data: Record<string, unknown>) => {
    writes.push({ path: ref.path, data });
    store.set(ref.path, data);
  },
}));

vi.mock('@/src/services/firebase/app', () => ({
  getFirebaseServices: () => ({ db: {}, auth: { currentUser: null } }),
  getFirebaseServicesOrNull: () => null,
}));

vi.mock('@/src/services/firebase/firestoreService', () => ({
  OperationType: { GET: 'get', CREATE: 'create' },
  handleFirestoreError: (error: unknown) => {
    throw error;
  },
}));

const { resolveAccount, parseUserDoc } = await import('@/src/services/firebase/authService');

type FakeUser = { uid: string; email: string | null; emailVerified: boolean; displayName: string | null; photoURL: string | null };
const fbUser = (over: Partial<FakeUser> = {}) =>
  ({
    uid: 'UidNewUser0000000000000000AB',
    email: 'baru@contoh.id',
    emailVerified: true,
    displayName: 'Pengguna Baru',
    photoURL: null,
    ...over,
  }) as unknown as import('firebase/auth').User;

beforeEach(() => {
  store.clear();
  writes.length = 0;
});

describe('resolveAccount', () => {
  it('akun baru tanpa profil → unregistered, permintaan dicatat TANPA peran, tidak ada profil users', async () => {
    const res = await resolveAccount(fbUser());
    expect(res.status).toBe('unregistered');
    expect(writes).toHaveLength(1);
    expect(writes[0].path).toBe('registrationRequests/UidNewUser0000000000000000AB');
    expect(writes[0].data).not.toHaveProperty('role');
    expect(writes[0].data).not.toHaveProperty('status');
    expect(writes[0].data.uid).toBe('UidNewUser0000000000000000AB');
    expect(store.has('users/UidNewUser0000000000000000AB')).toBe(false);
  });

  it('permintaan yang sudah ada tidak ditulis ulang (sesi dipulihkan / login ulang)', async () => {
    store.set('registrationRequests/UidNewUser0000000000000000AB', { uid: 'UidNewUser0000000000000000AB' });
    const res = await resolveAccount(fbUser());
    expect(res.status).toBe('unregistered');
    expect(writes).toHaveLength(0);
  });

  it('profil terdaftar & aktif → active dengan peran dari Firestore', async () => {
    store.set('users/UidEditor', { uid: 'UidEditor', name: 'Editor', email: 'e@contoh.id', role: 'editor', status: 'active', photoURL: '', createdAt: '2026-01-01T00:00:00.000Z' });
    const res = await resolveAccount(fbUser({ uid: 'UidEditor' }));
    expect(res.status).toBe('active');
    if (res.status === 'active') expect(res.user.role).toBe('editor');
    expect(writes).toHaveLength(0);
  });

  it('profil lama tanpa field status/uid tetap aktif (data lama utuh)', async () => {
    store.set('users/UidLegacy', { name: 'Lama', email: 'l@contoh.id', role: 'administrator', photoURL: '', createdAt: '2026-01-01T00:00:00.000Z' });
    const res = await resolveAccount(fbUser({ uid: 'UidLegacy' }));
    expect(res.status).toBe('active');
    expect(writes).toHaveLength(0);
  });

  it('profil nonaktif → inactive (tidak boleh masuk dashboard)', async () => {
    store.set('users/UidOff', { uid: 'UidOff', name: 'Off', email: 'o@contoh.id', role: 'super_admin', status: 'inactive', photoURL: '', createdAt: '2026-01-01T00:00:00.000Z' });
    const res = await resolveAccount(fbUser({ uid: 'UidOff' }));
    expect(res.status).toBe('inactive');
  });

  it('peran tidak dikenal atau uid tidak cocok → invalid', async () => {
    store.set('users/UidBad', { name: 'X', email: 'x@contoh.id', role: 'owner', createdAt: '2026-01-01T00:00:00.000Z' });
    expect((await resolveAccount(fbUser({ uid: 'UidBad' }))).status).toBe('invalid');
    store.set('users/UidMismatch', { uid: 'Other', name: 'X', email: 'x@contoh.id', role: 'editor', createdAt: '2026-01-01T00:00:00.000Z' });
    expect((await resolveAccount(fbUser({ uid: 'UidMismatch' }))).status).toBe('invalid');
  });

  it('pemilik proyek terverifikasi → profil super_admin bootstrap dengan uid = ID dokumen', async () => {
    const res = await resolveAccount(fbUser({ uid: 'UidOwner', email: 'fahruladitya.work@gmail.com' }));
    expect(res.status).toBe('active');
    expect(writes[0].path).toBe('users/UidOwner');
    expect(writes[0].data).toMatchObject({ uid: 'UidOwner', role: 'super_admin', status: 'active' });
  });

  it('email pemilik yang BELUM terverifikasi tidak mendapat peran', async () => {
    const res = await resolveAccount(fbUser({ uid: 'UidFake', email: 'fahruladitya.work@gmail.com', emailVerified: false }));
    expect(res.status).toBe('unregistered');
    expect(store.has('users/UidFake')).toBe(false);
  });
});

describe('parseUserDoc', () => {
  it('menolak peran tidak valid dan menormalkan status', () => {
    expect(parseUserDoc('a', { role: 'root' })).toBeNull();
    expect(parseUserDoc('a', { role: 'editor', name: 'A', email: 'a@b.id' })?.status).toBe('active');
    expect(parseUserDoc('a', { role: 'editor', status: 'inactive' })?.status).toBe('inactive');
  });
});
