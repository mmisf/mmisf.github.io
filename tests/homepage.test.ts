import { describe, expect, it } from 'vitest';
import {
  DEFAULT_HOMEPAGE_CONTENT,
  mergeHomepageContent,
  validateHomepageContent,
} from '@/src/config/homepage';

const draft = () => {
  const { updatedAt: _u, ...rest } = mergeHomepageContent(null);
  return rest;
};

describe('isi Beranda', () => {
  it('tanpa data tersimpan → isi bawaan (sama dengan teks lama)', () => {
    const c = mergeHomepageContent(null);
    expect(c.introTitle).toBe('Ruang tumbuh generasi muda di tengah masyarakat');
    expect(c.values).toHaveLength(4);
    expect(c.values[0].title).toBe('Ukhuwah & Kebersamaan');
    expect(c.ctaTitle).toBe('Mari mengambil peran dalam kebaikan bersama');
  });
  it('data tersimpan menimpa bawaan; field kosong/rusak memakai bawaan', () => {
    const c = mergeHomepageContent({ introTitle: 'Judul Baru', heroDescription: '   ', values: [{ title: 'x', description: 'y' }] as never });
    expect(c.introTitle).toBe('Judul Baru');
    expect(c.heroDescription).toBe(DEFAULT_HOMEPAGE_CONTENT.heroDescription);
    expect(c.values).toEqual(DEFAULT_HOMEPAGE_CONTENT.values);
  });
  it('keterangan foto & catatan nilai boleh dikosongkan dengan sengaja', () => {
    const c = mergeHomepageContent({ heroCaption: '', valuesNote: '' });
    expect(c.heroCaption).toBe('');
    expect(c.valuesNote).toBe('');
  });
  it('mengubah bawaan tidak ikut mengubah objek default (salinan)', () => {
    const c = mergeHomepageContent(null);
    c.values[0].title = 'Ubah';
    expect(DEFAULT_HOMEPAGE_CONTENT.values[0].title).toBe('Ukhuwah & Kebersamaan');
  });
  it('validasi: isi bawaan valid; teks terlalu pendek/panjang, URL tidak aman, jumlah nilai salah ditolak', () => {
    expect(validateHomepageContent(draft())).toBeNull();
    expect(validateHomepageContent({ ...draft(), introTitle: 'ab' })).toMatch(/Judul bagian Tentang minimal/);
    expect(validateHomepageContent({ ...draft(), ctaText: 'x'.repeat(601) })).toMatch(/Teks ajakan maksimal 600/);
    expect(validateHomepageContent({ ...draft(), heroImage: 'javascript:alert(1)' })).toMatch(/URL foto utama/);
    expect(validateHomepageContent({ ...draft(), values: draft().values.slice(0, 3) })).toMatch(/berjumlah 4/);
    const v = draft().values;
    v[2] = { title: 'A', description: 'Deskripsi cukup' };
    expect(validateHomepageContent({ ...draft(), values: v })).toMatch(/Judul nilai 3/);
  });
  it('batas di klien sama dengan firestore.rules', async () => {
    const { readFileSync } = await import('node:fs');
    const rules = readFileSync('firestore.rules', 'utf8');
    const { HOMEPAGE_LIMITS: L } = await import('@/src/config/homepage');
    const expectRule = (field: string, [min, max]: readonly [number, number]) =>
      expect(rules).toContain(`isValidString(data.${field}, ${min}, ${max})`);
    expectRule('heroDescription', L.heroDescription);
    expectRule('heroImageAlt', L.heroImageAlt);
    expectRule('heroCaption', L.heroCaption);
    expectRule('introTitle', L.introTitle);
    expectRule('introParagraph1', L.introParagraph);
    expectRule('introParagraph2', L.introParagraph);
    expectRule('valuesTitle', L.valuesTitle);
    expectRule('valuesNote', L.valuesNote);
    expectRule('ctaTitle', L.ctaTitle);
    expectRule('ctaText', L.ctaText);
    expect(rules).toContain(`isValidString(v.title, ${L.valueTitle[0]}, ${L.valueTitle[1]})`);
    expect(rules).toContain(`isValidString(v.description, ${L.valueDescription[0]}, ${L.valueDescription[1]})`);
  });
});

describe('slideshow foto Beranda', () => {
  it('urutan: foto utama lalu foto tambahan, tanpa kosong/duplikat', async () => {
    const { getHeroSlides } = await import('@/src/config/homepage');
    expect(getHeroSlides({ heroImage: '/a.jpg', heroSlides: [] })).toEqual(['/a.jpg']);
    expect(getHeroSlides({ heroImage: '/a.jpg', heroSlides: ['/b.jpg', ' ', '/a.jpg', '/c.jpg'] })).toEqual([
      '/a.jpg',
      '/b.jpg',
      '/c.jpg',
    ]);
  });
  it('data lama tanpa heroSlides → daftar kosong; URL tidak aman dibuang; maksimal 9', async () => {
    const { HERO_SLIDES_MAX } = await import('@/src/config/homepage');
    expect(mergeHomepageContent({ introTitle: 'Judul' }).heroSlides).toEqual([]);
    expect(mergeHomepageContent({ heroSlides: ['/b.jpg', 'javascript:alert(1)', 5 as never] }).heroSlides).toEqual(['/b.jpg']);
    const many = Array.from({ length: 15 }, (_, i) => `/f${i}.jpg`);
    expect(mergeHomepageContent({ heroSlides: many }).heroSlides).toHaveLength(HERO_SLIDES_MAX);
  });
  it('validasi foto tambahan', () => {
    expect(validateHomepageContent({ ...draft(), heroSlides: ['https://x.com/a.jpg', '/b.jpg'] })).toBeNull();
    expect(validateHomepageContent({ ...draft(), heroSlides: ['ftp://x'] })).toMatch(/foto slideshow 2/);
    expect(validateHomepageContent({ ...draft(), heroSlides: Array(10).fill('/a.jpg') })).toMatch(/maksimal 9/);
  });
  it('firestore.rules menerima heroSlides opsional dengan batas yang sama', async () => {
    const { readFileSync } = await import('node:fs');
    const rules = readFileSync('firestore.rules', 'utf8');
    expect(rules).toContain("(!('heroSlides' in data) || isValidHeroSlides(data.heroSlides))");
    expect(rules).toContain('list.size() <= 9');
    expect(rules).toContain('isValidHeroSlide(list, 8)');
    expect(rules).not.toContain('isValidHeroSlide(list, 9)');
  });
});
