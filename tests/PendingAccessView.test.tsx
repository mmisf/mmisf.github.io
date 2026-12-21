import { renderToStaticMarkup } from 'react-dom/server';
import { MemoryRouter } from 'react-router-dom';
import { describe, expect, it } from 'vitest';
import { PendingAccessView } from '@/src/components/auth/PendingAccessView';

const base = {
  uid: 'AbCdEfGhIjKlMnOpQrStUvWxYz12',
  email: 'calon@contoh.id',
  name: 'Calon',
  photoURL: '',
  emailVerified: true,
};

const render = (accessStatus: 'pending' | 'inactive' | 'invalid') =>
  renderToStaticMarkup(
    <MemoryRouter>
      <PendingAccessView account={{ ...base, accessStatus }} checking={false} onRefresh={() => {}} onSignOut={() => {}} />
    </MemoryRouter>
  );

describe('PendingAccessView', () => {
  it('akun belum terdaftar: tampilkan email, UID, tombol salin, dan perlu persetujuan Super Admin', () => {
    const html = render('pending');
    expect(html).toContain('calon@contoh.id');
    expect(html).toContain(base.uid);
    expect(html).toContain('Salin UID');
    expect(html).toContain('Menunggu persetujuan Super Admin');
    expect(html).not.toMatch(/Ringkasan Dashboard|Pengguna &amp; Peran/);
  });
  it('akun nonaktif memakai pesan berbeda', () => {
    expect(render('inactive')).toContain('dinonaktifkan');
  });
});
