// @vitest-environment jsdom
/**
 * Membuktikan perbaikan "gambar kembali ke bawaan setelah refresh":
 *  1. Konten situs tetap dimuat walau koleksi lain (mis. artikel) gagal dimuat.
 *  2. Saat refresh, konten dari cache browser langsung tampil sebelum Firestore menjawab.
 */
import { act } from 'react';
import { createRoot } from 'react-dom/client';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

const LOGO = 'https://lh3.googleusercontent.com/d/LOGOBARU123456';
let pagesResult: () => Promise<Record<string, Record<string, unknown>>>;
let articlesResult: () => Promise<unknown[]>;

const ok = <T,>(v: T) => () => Promise.resolve(v);
const never = () => new Promise<never>(() => undefined);

vi.mock('@/src/contexts/AuthContext', () => ({
  useAuth: () => ({
    currentUser: null,
    authReady: true,
    isFirebaseMode: false,
    signInPreview: () => undefined,
    signOut: async () => undefined,
  }),
}));

vi.mock('@/src/services/repositories', () => ({
  getActiveDataSource: () => 'mock',
  getRepositories: () => ({
    articles: { getAll: () => articlesResult() },
    events: { getAll: ok([]), getRegistrations: ok([]) },
    gallery: { getAlbums: ok([]), getItems: ok([]) },
    organization: { getPeriods: ok([]), getDepartments: ok([]), getPositions: ok([]), getMembers: ok([]) },
    announcements: { getAll: ok([]) },
    programs: { getAll: ok([]) },
    settings: { get: ok(null) },
    siteContent: { getHomepage: ok(null), getPages: () => pagesResult() },
    memberships: { getAll: ok([]) },
    users: { getAll: ok([]), getRegistrationRequests: ok([]) },
    contacts: { getAll: ok([]) },
    auditLogs: { getAll: ok([]) },
  }),
}));

const { DataProvider, useDataStore } = await import('@/src/hooks/useDataStore');
const { usePageContent } = await import('@/src/hooks/useSiteContent');

let seen: { logo: string; ready: boolean }[] = [];
function Probe() {
  const { siteContentReady } = useDataStore();
  const branding = usePageContent('branding');
  seen.push({ logo: branding.logoImage, ready: siteContentReady });
  return null;
}

async function mount() {
  const el = document.createElement('div');
  const root = createRoot(el);
  await act(async () => {
    root.render(
      <DataProvider>
        <Probe />
      </DataProvider>
    );
  });
  return root;
}

beforeEach(() => {
  seen = [];
  localStorage.clear();
  articlesResult = ok([]);
  pagesResult = ok({});
  vi.spyOn(console, 'warn').mockImplementation(() => undefined);
});
afterEach(() => vi.restoreAllMocks());

describe('pemuatan konten situs', () => {
  it('artikel gagal dimuat → logo yang diubah TETAP dimuat (dulu kembali ke bawaan)', async () => {
    articlesResult = () => Promise.reject(new Error('permission-denied'));
    pagesResult = ok({ branding: { logoImage: LOGO, updatedAt: '2026-12-21T00:00:00.000Z' } });
    const root = await mount();
    await act(async () => {
      await new Promise((r) => setTimeout(r, 20));
    });
    expect(seen.at(-1)).toEqual({ logo: LOGO, ready: true });
    act(() => root.unmount());
  });

  it('refresh: logo dari cache langsung tampil pada render pertama, sebelum Firestore menjawab', async () => {
    // Kunjungan sebelumnya menyimpan cache.
    pagesResult = ok({ branding: { logoImage: LOGO, updatedAt: '2026-12-21T00:00:00.000Z' } });
    let root = await mount();
    await act(async () => {
      await new Promise((r) => setTimeout(r, 20));
    });
    act(() => root.unmount());
    expect(Object.keys(localStorage).some((k) => k.startsWith('mmisf:siteContent:'))).toBe(true);

    // "Refresh": Firestore lambat (tidak menjawab).
    seen = [];
    pagesResult = never;
    root = await mount();
    expect(seen[0]).toEqual({ logo: LOGO, ready: true });
    expect(seen.every((s) => s.logo === LOGO)).toBe(true); // tidak pernah berkedip ke bawaan
    act(() => root.unmount());
  });

  it('kunjungan pertama tanpa cache: belum "siap" sampai konten dimuat (logo bawaan tidak berkedip)', async () => {
    pagesResult = never;
    const root = await mount();
    expect(seen[0].ready).toBe(false);
    act(() => root.unmount());
  });
});
