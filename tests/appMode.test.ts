import { readFileSync } from 'node:fs';
import { afterEach, describe, expect, it, vi } from 'vitest';

async function loadWith(mode?: string) {
  vi.resetModules();
  vi.stubEnv('VITE_APP_MODE', mode ?? '');
  return import('@/src/config/appMode');
}
afterEach(() => vi.unstubAllEnvs());

describe('pemisahan situs publik & panel admin', () => {
  it('mode bawaan (dev/test) = all; tautan publik tetap relatif', async () => {
    const m = await loadWith();
    expect(m.APP_MODE).toBe('all');
    expect(m.publicUrl('/tentang')).toBe('/tentang');
  });
  it('panel admin: tautan ke situs publik memakai alamat lengkap mmisf.my.id', async () => {
    const m = await loadWith('admin');
    expect(m.APP_MODE).toBe('admin');
    expect(m.publicUrl('/')).toBe('https://mmisf.my.id/');
    expect(m.publicUrl('kontak')).toBe('https://mmisf.my.id/kontak');
  });
  it('nilai mode tak dikenal dianggap all', async () => {
    expect((await loadWith('lainnya')).APP_MODE).toBe('all');
  });
  it('workflow: situs publik dibangun tanpa admin hanya bila panel admin sudah disiapkan', () => {
    const wf = readFileSync('.github/workflows/deploy.yml', 'utf8');
    expect(wf).toContain("VITE_APP_MODE: ${{ secrets.ADMIN_DEPLOY_KEY != '' && 'public' || 'all' }}");
    expect(wf).toContain('VITE_APP_MODE: admin');
    expect(wf).toContain('ADMIN_DOMAIN: admin.mmisf.my.id');
  });
});
