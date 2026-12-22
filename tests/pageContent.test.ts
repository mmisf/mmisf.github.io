import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import {
  DEFAULT_IDENTITY,
  getEditableValues,
  getPageFields,
  PAGE_CONTENT_SCHEMA,
  PAGE_IDS,
  resolvePageContent,
  shortenLocation,
  splitLines,
  validatePageContent,
} from '@/src/config/pageContent';
import { applyToRules, buildRulesBlock } from '../scripts/generate-content-rules.mjs';

describe('skema konten halaman', () => {
  it('ID halaman cocok dengan tipe PageId dan setiap key unik per halaman', () => {
    expect(PAGE_IDS).toEqual(['about', 'programs', 'events', 'articles', 'gallery', 'organization', 'join', 'contact', 'branding', 'navigation']);
    for (const id of PAGE_IDS) {
      const keys = getPageFields(id).map((f) => f.key);
      expect(new Set(keys).size).toBe(keys.length);
      expect(keys).not.toContain('updatedAt');
    }
  });
  it('setiap isi bawaan lolos validasinya sendiri', () => {
    for (const id of PAGE_IDS) {
      expect(validatePageContent(id, getEditableValues(id, null)), id).toBeNull();
    }
  });
  it('firestore.rules sinkron dengan skema (jalankan npm run rules:generate bila gagal)', () => {
    const rules = readFileSync('firestore.rules', 'utf8');
    expect(applyToRules(rules, buildRulesBlock(PAGE_CONTENT_SCHEMA))).toBe(rules);
  });
});

describe('isi bawaan = teks lama', () => {
  it('halaman Tentang', () => {
    const c = resolvePageContent('about', null);
    expect(c.overviewTitle).toBe('Gambaran Umum');
    expect(c.title).toBe(`Mengenal ${DEFAULT_IDENTITY.name}`);
    expect(c.overviewParagraph1.startsWith(`${DEFAULT_IDENTITY.name} adalah organisasi`)).toBe(true);
    expect(c.overviewParagraph2).toBe(DEFAULT_IDENTITY.description);
    expect(splitLines(c.missionItems)).toHaveLength(4);
    expect(c.objective4Title).toBe('Sinergi & Kebersamaan Lingkungan');
  });
  it('judul halaman lain', () => {
    expect(resolvePageContent('programs', null).title).toBe('Delapan pilar kegiatan pemuda');
    expect(resolvePageContent('events', null).kicker).toBe('Agenda & Kegiatan');
    expect(resolvePageContent('join', null).step2Title).toBe('02. Verifikasi oleh pengurus');
    expect(resolvePageContent('contact', null).mapText).toContain('Sorowajan, Bantul');
  });
});

describe('penggabungan & penanda', () => {
  const identity = { name: 'Remaja Masjid Contoh', shortName: 'RMC', location: 'Kotagede, Yogyakarta, DIY', locationShort: 'Kotagede, Yogyakarta', description: 'Deskripsi baru.' };
  it('penanda diganti dengan identitas dari Pengaturan Umum', () => {
    const c = resolvePageContent('about', { title: 'Profil {shortName} di {locationShort}' }, identity);
    expect(c.title).toBe('Profil RMC di Kotagede, Yogyakarta');
    expect(c.overviewParagraph2).toBe('Deskripsi baru.');
  });
  it('field wajib yang dikosongkan → isi bawaan; field opsional yang dikosongkan → tetap kosong', () => {
    const c = resolvePageContent('about', { overviewTitle: '  ', historyTitle: '', historyText: '' });
    expect(c.overviewTitle).toBe('Gambaran Umum');
    expect(c.historyTitle).toBe('');
    expect(c.historyText).toBe('');
  });
  it('nilai bukan string diabaikan', () => {
    expect(resolvePageContent('about', { overviewTitle: 123 as unknown as string }).overviewTitle).toBe('Gambaran Umum');
  });
  it('lokasi singkat diambil dari dua bagian pertama', () => {
    expect(shortenLocation('Sorowajan, Bantul, Daerah Istimewa Yogyakarta, Indonesia')).toBe('Sorowajan, Bantul');
    expect(shortenLocation('Bantul')).toBe('Bantul');
  });
});

describe('validasi', () => {
  it('menolak field wajib kosong, teks terlalu panjang, dan URL tidak aman', () => {
    const v = getEditableValues('about', null);
    expect(validatePageContent('about', { ...v, overviewTitle: '' })).toMatch(/wajib diisi/);
    expect(validatePageContent('about', { ...v, visionText: 'x'.repeat(2001) })).toMatch(/maksimal 2000/);
    expect(validatePageContent('about', { ...v, image: 'javascript:alert(1)' })).toMatch(/harus diawali/);
    expect(validatePageContent('contact', { ...getEditableValues('contact', null), mapLink: 'https://maps.app.goo.gl/abc' })).toBeNull();
    expect(validatePageContent('tidak-ada', {})).toMatch(/tidak dikenal/);
  });
});

describe('Logo & Ikon, Navbar & Footer', () => {
  it('label bawaan sama dengan teks lama', () => {
    const n = resolvePageContent('navigation', null);
    expect([n.navAbout, n.navPrograms, n.navEvents, n.navArticles, n.navGallery, n.navCta]).toEqual(['Tentang', 'Program', 'Kegiatan', 'Artikel', 'Galeri', 'Bergabung']);
    expect(n.footerNavAbout).toBe('Tentang Kami');
    expect(n.footerOrgJoin).toBe('Formulir Minat Anggota');
    expect(n.footerTagline).toBe(`${DEFAULT_IDENTITY.name} · ${DEFAULT_IDENTITY.location}.`);
    expect(n.footerCopyright).toBe(`© ${new Date().getFullYear()} ${DEFAULT_IDENTITY.name}. Seluruh hak cipta dilindungi.`);
  });
  it('tanpa logo/favicon tersimpan → kosong (memakai logo & ikon bawaan); nama tampil', () => {
    const b = resolvePageContent('branding', null);
    expect(b.logoImage).toBe('');
    expect(b.favicon).toBe('');
    expect(b.showNameWithLogo).toBe('true');
    expect(b.siteTitle).toBe(`${DEFAULT_IDENTITY.name} — ${DEFAULT_IDENTITY.locationShort}`);
  });
  it('pilihan ya/tidak hanya menerima true/false', () => {
    const v = getEditableValues('branding', null);
    expect(validatePageContent('branding', { ...v, showNameWithLogo: 'false' })).toBeNull();
    expect(validatePageContent('branding', { ...v, showNameWithLogo: 'mungkin' })).toMatch(/tidak valid/);
  });
  it('tautan ke dashboard pengurus tidak lagi ada di situs publik', () => {
    const keys = getPageFields('navigation').map((f) => f.key);
    expect(keys).not.toContain('navDashboard');
    expect(keys).not.toContain('footerDashboardButton');
  });
});
