import { SITE_CONFIG } from '@/src/config/site';
import type { HomepageContent } from '@/src/types/models';

export const HOMEPAGE_DOC_ID = 'homepage';

/** Jumlah maksimal foto tambahan slideshow (di luar foto utama). Harus sama dengan firestore.rules. */
export const HERO_SLIDES_MAX = 9;
/** Panjang maksimal URL foto. Harus sama dengan firestore.rules. */
export const HERO_IMAGE_URL_MAX = 1000;
const SAFE_URL = /^(https?:\/\/|\/)/;

/** Daftar foto slideshow: foto utama lalu foto tambahan, tanpa yang kosong/duplikat. */
export function getHeroSlides(c: Pick<HomepageContent, 'heroImage' | 'heroSlides'>): string[] {
  const out: string[] = [];
  for (const url of [c.heroImage, ...(c.heroSlides ?? [])]) {
    const u = (url ?? '').trim();
    if (u && !out.includes(u)) out.push(u);
  }
  return out;
}

/** Batas panjang teks; harus sama dengan isValidHomepagePayload() di firestore.rules. */
export const HOMEPAGE_LIMITS = {
  heroDescription: [10, 600],
  heroImageAlt: [3, 200],
  heroCaption: [0, 200],
  introTitle: [3, 160],
  introParagraph: [10, 1500],
  valuesTitle: [3, 160],
  valuesNote: [0, 400],
  valueTitle: [2, 80],
  valueDescription: [5, 400],
  ctaTitle: [3, 160],
  ctaText: [10, 600],
} as const;

/** Isi bawaan = teks yang tampil sebelum Super Admin mengubah apa pun. */
export const DEFAULT_HOMEPAGE_CONTENT: HomepageContent = {
  heroDescription: SITE_CONFIG.heroDescription,
  heroImage: SITE_CONFIG.assets.heroCommunity,
  heroSlides: [],
  heroImageAlt: 'Suasana kebersamaan pemuda Islam di halaman masjid',
  heroCaption: `Ilustrasi kebersamaan pemuda — ${SITE_CONFIG.locationShort}`,
  introTitle: 'Ruang tumbuh generasi muda di tengah masyarakat',
  introParagraph1: `${SITE_CONFIG.name} merupakan organisasi kepemudaan Islam yang berbasis di ${SITE_CONFIG.locationFull}. Platform ini hadir sebagai pusat informasi, publikasi kegiatan, dokumentasi visual, serta ruang partisipasi warga.`,
  introParagraph2:
    'Bidang gerak organisasi mencakup pembinaan keagamaan, edukasi, pelayanan sosial, pengembangan kapasitas pemuda, kreativitas, olahraga, dan kolaborasi lintas komunitas.',
  valuesTitle: 'Fondasi gerak bersama',
  valuesNote:
    'Nilai kerja contoh yang dapat disesuaikan dengan Anggaran Dasar dan hasil musyawarah resmi organisasi.',
  values: [
    {
      title: 'Ukhuwah & Kebersamaan',
      description:
        'Merawat persaudaraan yang hangat, inklusif, dan saling menguatkan antar generasi muda dan warga sekitar.',
    },
    {
      title: 'Ilmu & Literasi',
      description:
        'Mendorong budaya belajar sepanjang hayat, kajian yang berimbang, serta ruang diskusi yang sehat.',
    },
    {
      title: 'Kepedulian Sosial',
      description:
        'Menghadirkan manfaat nyata melalui kerja sama, gotong royong, dan kepekaan terhadap kebutuhan lingkungan.',
    },
    {
      title: 'Amanah & Kolaborasi',
      description:
        'Menjalankan peran organisasi secara bertanggung jawab, terbuka, dan bersinergi dengan masyarakat.',
    },
  ],
  ctaTitle: 'Mari mengambil peran dalam kebaikan bersama',
  ctaText:
    'Setiap gagasan, tenaga, dan waktu yang diluangkan akan memberi arti bagi lingkungan. Ajukan minat bergabung atau hubungi pengurus untuk menjalin kolaborasi.',
  updatedAt: '',
};

/**
 * Menggabungkan data tersimpan dengan isi bawaan: field yang kosong/rusak memakai bawaan,
 * sehingga Beranda selalu tampil lengkap.
 */
export function mergeHomepageContent(stored: Partial<HomepageContent> | null | undefined): HomepageContent {
  const d = DEFAULT_HOMEPAGE_CONTENT;
  if (!stored) return { ...d, values: d.values.map((v) => ({ ...v })) };
  const str = (v: unknown, fallback: string) => (typeof v === 'string' && v.trim() ? v : fallback);
  const values = Array.isArray(stored.values) && stored.values.length === 4
    ? stored.values.map((v, i) => ({
        title: str(v?.title, d.values[i].title),
        description: str(v?.description, d.values[i].description),
      }))
    : d.values.map((v) => ({ ...v }));
  return {
    heroDescription: str(stored.heroDescription, d.heroDescription),
    heroImage: str(stored.heroImage, d.heroImage),
    heroSlides: Array.isArray(stored.heroSlides)
      ? stored.heroSlides
          .filter((u): u is string => typeof u === 'string' && SAFE_URL.test(u.trim()))
          .slice(0, HERO_SLIDES_MAX)
      : [],
    heroImageAlt: str(stored.heroImageAlt, d.heroImageAlt),
    // Keterangan foto boleh dikosongkan dengan sengaja.
    heroCaption: typeof stored.heroCaption === 'string' ? stored.heroCaption : d.heroCaption,
    introTitle: str(stored.introTitle, d.introTitle),
    introParagraph1: str(stored.introParagraph1, d.introParagraph1),
    introParagraph2: str(stored.introParagraph2, d.introParagraph2),
    valuesTitle: str(stored.valuesTitle, d.valuesTitle),
    valuesNote: typeof stored.valuesNote === 'string' ? stored.valuesNote : d.valuesNote,
    values,
    ctaTitle: str(stored.ctaTitle, d.ctaTitle),
    ctaText: str(stored.ctaText, d.ctaText),
    updatedAt: typeof stored.updatedAt === 'string' ? stored.updatedAt : '',
  };
}

/** Validasi di sisi klien (cermin firestore.rules). Mengembalikan pesan error pertama atau null. */
export function validateHomepageContent(c: Omit<HomepageContent, 'updatedAt'>): string | null {
  const L = HOMEPAGE_LIMITS;
  const check = (label: string, value: string, [min, max]: readonly [number, number]) => {
    const len = value.trim().length;
    if (len < min) return `${label} minimal ${min} karakter.`;
    if (value.length > max) return `${label} maksimal ${max} karakter.`;
    return null;
  };
  if (c.heroImage && !/^(https?:\/\/|\/)/.test(c.heroImage)) {
    return 'URL foto utama harus diawali https://, http://, atau /.';
  }
  if (c.heroImage.length > HERO_IMAGE_URL_MAX) return 'URL foto utama terlalu panjang.';
  const slides = c.heroSlides ?? [];
  if (slides.length > HERO_SLIDES_MAX) return `Foto slideshow tambahan maksimal ${HERO_SLIDES_MAX}.`;
  for (let i = 0; i < slides.length; i++) {
    if (!SAFE_URL.test(slides[i])) return `URL foto slideshow ${i + 2} harus diawali https://, http://, atau /.`;
    if (slides[i].length > HERO_IMAGE_URL_MAX) return `URL foto slideshow ${i + 2} terlalu panjang.`;
  }
  if (c.values.length !== 4) return 'Nilai organisasi harus berjumlah 4.';
  return (
    check('Deskripsi utama', c.heroDescription, L.heroDescription) ||
    check('Teks alternatif foto', c.heroImageAlt, L.heroImageAlt) ||
    check('Keterangan foto', c.heroCaption, L.heroCaption) ||
    check('Judul bagian Tentang', c.introTitle, L.introTitle) ||
    check('Paragraf Tentang 1', c.introParagraph1, L.introParagraph) ||
    check('Paragraf Tentang 2', c.introParagraph2, L.introParagraph) ||
    check('Judul bagian Nilai', c.valuesTitle, L.valuesTitle) ||
    check('Catatan bagian Nilai', c.valuesNote, L.valuesNote) ||
    c.values
      .map(
        (v, i) =>
          check(`Judul nilai ${i + 1}`, v.title, L.valueTitle) ||
          check(`Deskripsi nilai ${i + 1}`, v.description, L.valueDescription)
      )
      .find(Boolean) ||
    check('Judul ajakan', c.ctaTitle, L.ctaTitle) ||
    check('Teks ajakan', c.ctaText, L.ctaText) ||
    null
  );
}
