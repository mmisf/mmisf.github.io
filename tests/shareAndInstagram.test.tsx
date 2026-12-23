import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import { ShareButtons, buildShareLinks } from '@/src/components/common/ShareButtons';
import { instagramProfile } from '@/src/utils/format';

describe('link Instagram di footer', () => {
  it('menerima @akun, akun, dan link profil', () => {
    const want = { href: 'https://www.instagram.com/mmisf.official/', label: '@mmisf.official' };
    expect(instagramProfile('@mmisf.official')).toEqual(want);
    expect(instagramProfile('mmisf.official')).toEqual(want);
    expect(instagramProfile('instagram.com/mmisf.official')).toEqual(want);
    expect(instagramProfile('https://www.instagram.com/mmisf.official/?igsh=abc123')).toEqual(want);
  });
  it('teks bukan akun / link posting → tidak ditautkan', () => {
    expect(instagramProfile('')).toBeNull();
    expect(instagramProfile('[Akun Instagram resmi belum ditetapkan]')).toBeNull();
    expect(instagramProfile('https://www.instagram.com/p/XYZ123/')).toBeNull();
    expect(instagramProfile('javascript:alert(1)')).toBeNull();
  });
});

describe('tombol bagikan artikel', () => {
  const url = 'https://mmisf.my.id/artikel/kajian-rutin';
  const title = 'Kajian Rutin & Buka Bersama';
  it('link tiap platform memuat URL & judul yang di-encode', () => {
    const l = buildShareLinks(url, title);
    expect(l.whatsapp).toBe(`https://wa.me/?text=${encodeURIComponent(`${title}\n${url}`)}`);
    expect(l.facebook).toContain(`u=${encodeURIComponent(url)}`);
    expect(l.x).toContain(`text=${encodeURIComponent(title)}`);
    expect(l.telegram).toContain(`url=${encodeURIComponent(url)}`);
  });
  it('menampilkan WhatsApp, Facebook, X, Telegram, dan salin tautan', () => {
    const html = renderToStaticMarkup(<ShareButtons url={url} title={title} />);
    for (const name of ['WhatsApp', 'Facebook', 'X (Twitter)', 'Telegram']) expect(html).toContain(`Bagikan ke ${name}`);
    expect(html).toContain('Salin tautan');
    expect(html).toContain('rel="noopener noreferrer"');
  });
});
