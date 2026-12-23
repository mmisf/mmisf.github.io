export const SITE_CONFIG = {
  name: 'Muda Mudi Islam Shihabul Fatta',
  shortName: 'Shihabul Fatta',
  locationShort: 'Sorowajan, Bantul',
  locationFull: 'Sorowajan, Bantul, Daerah Istimewa Yogyakarta, Indonesia',
  heroDescription:
    'Wadah generasi muda Islam untuk bertumbuh, berkolaborasi, dan memberikan kontribusi nyata bagi agama dan masyarakat.',
  dataSourceMode: 'preview' as 'preview' | 'firebase',
  contactPlaceholders: {
    address: '[Alamat lengkap sekretariat perlu diisi oleh pengurus]',
    whatsappLabel: '[Nomor WhatsApp resmi belum ditetapkan]',
    whatsappHref: '',
    instagramHandle: '[Akun Instagram resmi belum ditetapkan]',
    instagramHref: '',
    /** Link Google Maps sekretariat (dipakai bila Pengaturan belum diisi). */
    mapsUrl: 'https://maps.app.goo.gl/UHADzfMQw4zir1N76',
    email: '[Email resmi organisasi belum ditetapkan]',
    officeHours: '[Jadwal sekretariat perlu dikonfirmasi]',
  },
  assets: {
    heroCommunity: '/src/assets/images/hero_community_youth_1797825748605.jpg',
    pengajianMalam: '/src/assets/images/event_pengajian_malam_1797825752530.jpg',
    baktiSosial: '/src/assets/images/program_bakti_sosial_1797825752043.jpg',
    literasiPemuda: '/src/assets/images/article_literasi_pemuda_1797825752571.jpg',
    kebersamaanOlah: '/src/assets/images/gallery_kebersamaan_olah_1797825753828.jpg',
    diskusiKreatif: '/src/assets/images/gallery_diskusi_kreatif_1797825753752.jpg',
  },
} as const;

export const ARTICLE_CATEGORIES = [
  'Kajian',
  'Kegiatan',
  'Opini',
  'Sosial',
  'Pendidikan',
  'Pengumuman',
] as const;

export const EVENT_CATEGORIES = [
  'Keagamaan',
  'Pendidikan Islam',
  'Sosial Kemasyarakatan',
  'Pengembangan Pemuda',
  'Olahraga & Rekreasi',
  'Kreativitas & Kewirausahaan',
  'Kolaborasi Komunitas',
] as const;

export const GALLERY_CATEGORIES = [
  'Keagamaan',
  'Sosial',
  'Pendidikan',
  'Olahraga',
  'Kreativitas',
  'Kebersamaan',
] as const;

export const PROGRAM_INTERESTS = [
  'Pendidikan Islam',
  'Kegiatan Keagamaan',
  'Bakti Sosial',
  'Pengembangan Pemuda',
  'Edukasi & Berbagi Ilmu',
  'Olahraga & Rekreasi',
  'Kreativitas & Kewirausahaan',
  'Kolaborasi Komunitas',
] as const;
