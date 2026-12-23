import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import { ShareButtons, buildShareLinks } from '@/src/components/common/ShareButtons';
import { emailLink, instagramProfile, mapsLink, whatsappLink } from '@/src/utils/format';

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
    expect(l.instagram).toBe('https://www.instagram.com/direct/inbox/');
  });
  it('menampilkan WhatsApp, Facebook, X, Instagram, dan salin tautan (tanpa Telegram)', () => {
    const html = renderToStaticMarkup(<ShareButtons url={url} title={title} />);
    for (const name of ['WhatsApp', 'Facebook', 'X (Twitter)', 'Instagram']) expect(html).toContain(`Bagikan ke ${name}`);
    expect(html).toContain('Salin tautan');
    expect(html).not.toContain('Telegram');
    expect(html).toContain('rel="noopener noreferrer"');
  });
});

describe('link kontak', () => {
  it('WhatsApp: 08…, +62…, 62… → wa.me/62…; teks placeholder/terlalu pendek → tanpa link', () => {
    expect(whatsappLink('0812-3456-7890')).toBe('https://wa.me/6281234567890');
    expect(whatsappLink('+62 812 3456 7890')).toBe('https://wa.me/6281234567890');
    expect(whatsappLink('6281234567890')).toBe('https://wa.me/6281234567890');
    expect(whatsappLink('[Nomor WhatsApp resmi belum ditetapkan]')).toBeNull();
    expect(whatsappLink('0812')).toBeNull();
  });
  it('email → mailto; teks bukan email → tanpa link', () => {
    expect(emailLink('pengurus@mmisf.my.id')).toBe('mailto:pengurus@mmisf.my.id');
    expect(emailLink('[Email resmi organisasi belum ditetapkan]')).toBeNull();
  });
  it('lokasi → Google Maps; placeholder → tanpa link', () => {
    expect(mapsLink('Sorowajan, Bantul')).toBe('https://www.google.com/maps/search/?api=1&query=Sorowajan%2C%20Bantul');
    expect(mapsLink('[Alamat lengkap sekretariat perlu diisi oleh pengurus]')).toBeNull();
  });
});

describe('link Google Maps alamat', () => {
  it('memakai link dari Pengaturan, lalu link bawaan, lalu pencarian alamat/lokasi', async () => {
    const { addressMapLink, isGoogleMapsUrl } = await import('@/src/utils/format');
    const { SITE_CONFIG } = await import('@/src/config/site');
    const def = SITE_CONFIG.contactPlaceholders.mapsUrl;
    expect(def).toBe('https://maps.app.goo.gl/UHADzfMQw4zir1N76');
    expect(isGoogleMapsUrl(def)).toBe(true);
    expect(isGoogleMapsUrl('https://www.google.com/maps/place/Masjid')).toBe(true);
    expect(isGoogleMapsUrl('https://evil.example/maps')).toBe(false);
    expect(addressMapLink({ mapsUrl: 'https://maps.app.goo.gl/abc' }, def, 'Bantul')).toBe('https://maps.app.goo.gl/abc');
    expect(addressMapLink({ mapsUrl: '' }, def, 'Bantul')).toBe(def);
    expect(addressMapLink(null, '', 'Bantul')).toContain('query=Bantul');
  });
  it('firestore.rules mengizinkan mapsUrl opsional (https, maks 300)', async () => {
    const { readFileSync } = await import('node:fs');
    const rules = readFileSync('firestore.rules', 'utf8');
    expect(rules).toContain("'instagram', 'mapsUrl', 'officeHours'");
    expect(rules).toContain("data.mapsUrl.size() <= 300");
  });
});
