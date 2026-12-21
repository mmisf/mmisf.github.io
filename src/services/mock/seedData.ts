import { SITE_CONFIG } from '@/src/config/site';
import type {
  Album,
  Announcement,
  Article,
  ContactMessage,
  Department,
  Event,
  EventRegistration,
  GalleryItem,
  MembershipApplication,
  OrganizationMember,
  OrganizationPeriod,
  Position,
  ProgramItem,
  User,
} from '@/src/types/models';

const { assets } = SITE_CONFIG;

/**
 * DATA CONTOH PENGEMBANGAN (PREVIEW MODE)
 * Seluruh nama, tanggal contoh, kegiatan, dan kontak di bawah ini bersifat
 * sementara untuk keperluan pratinjau antarmuka. Ganti dengan data resmi
 * organisasi saat Firebase telah terhubung.
 */

export const seedUsers: User[] = [
  {
    id: 'usr-1',
    name: '[Super Admin — Contoh]',
    email: 'superadmin@contoh-lokal.id',
    role: 'super_admin',
    photoURL: '',
    createdAt: '2026-01-10T08:00:00.000Z',
  },
  {
    id: 'usr-2',
    name: '[Administrator — Contoh]',
    email: 'admin@contoh-lokal.id',
    role: 'administrator',
    photoURL: '',
    createdAt: '2026-01-12T08:00:00.000Z',
  },
  {
    id: 'usr-3',
    name: '[Editor Publikasi — Contoh]',
    email: 'editor@contoh-lokal.id',
    role: 'editor',
    photoURL: '',
    createdAt: '2026-02-01T08:00:00.000Z',
  },
  {
    id: 'usr-4',
    name: '[Pengelola Kegiatan — Contoh]',
    email: 'kegiatan@contoh-lokal.id',
    role: 'event_manager',
    photoURL: '',
    createdAt: '2026-02-05T08:00:00.000Z',
  },
  {
    id: 'usr-5',
    name: '[Pengelola Struktur — Contoh]',
    email: 'organisasi@contoh-lokal.id',
    role: 'organization_manager',
    photoURL: '',
    createdAt: '2026-02-10T08:00:00.000Z',
  },
];

export const seedPrograms: ProgramItem[] = [
  {
    id: 'prg-1',
    category: 'Pendidikan Islam',
    title: 'Lingkar Studi & Literasi Keislaman',
    description:
      'Contoh program pembelajaran dasar-dasar Islam, tafsir tematik, dan adab keseharian yang disampaikan secara komunikatif bagi remaja dan pemuda.',
    scheduleLabel: '[Jadwal contoh: Dwimingguan]',
    focusArea: 'Pemahaman agama yang kontekstual',
    imageURL: assets.pengajianMalam,
    iconKey: 'book',
  },
  {
    id: 'prg-2',
    category: 'Kegiatan Keagamaan',
    title: 'Kajian Rutin & Peringatan Hari Besar Islam',
    description:
      'Contoh kegiatan ibadah bersama, kajian akhir pekan, serta penyelenggaraan agenda Ramadhan dan hari besar Islam di lingkungan masyarakat.',
    scheduleLabel: '[Jadwal contoh: Bulanan]',
    focusArea: 'Penguatan ukhuwah dan spiritualitas',
    imageURL: assets.heroCommunity,
    iconKey: 'moon',
  },
  {
    id: 'prg-3',
    category: 'Bakti Sosial',
    title: 'Aksi Kepedulian & Layanan Masyarakat',
    description:
      'Contoh inisiatif penyaluran bantuan kebutuhan pokok, kerja bakti lingkungan, serta pendampingan sosial bersama warga sekitar.',
    scheduleLabel: '[Jadwal contoh: Triwulanan]',
    focusArea: 'Kontribusi sosial nyata bagi warga',
    imageURL: assets.baktiSosial,
    iconKey: 'heart',
  },
  {
    id: 'prg-4',
    category: 'Pengembangan Pemuda',
    title: 'Kelas Kepemimpinan & Manajemen Organisasi',
    description:
      'Contoh pelatihan komunikasi publik, tata kelola kepanitiaan, dan regenerasi kepemimpinan bagi anggota muda.',
    scheduleLabel: '[Jadwal contoh: Semesteran]',
    focusArea: 'Kesiapan berorganisasi dan berkolaborasi',
    imageURL: assets.diskusiKreatif,
    iconKey: 'users',
  },
  {
    id: 'prg-5',
    category: 'Edukasi & Berbagi Ilmu',
    title: 'Pojok Belajar & Bimbingan Sebaya',
    description:
      'Contoh ruang belajar bersama untuk anak-anak dan pelajar sekitar, mulai dari literasi membaca hingga pengenalan keterampilan digital.',
    scheduleLabel: '[Jadwal contoh: Akhir Pekan]',
    focusArea: 'Akses belajar ramah dan inklusif',
    imageURL: assets.literasiPemuda,
    iconKey: 'school',
  },
  {
    id: 'prg-6',
    category: 'Olahraga & Rekreasi',
    title: 'Olahraga Sore & Silaturahmi Pemuda',
    description:
      'Contoh agenda olahraga santai lintas generasi seperti bulu tangkis, sepak bola persahabatan, dan jalan sehat lingkungan.',
    scheduleLabel: '[Jadwal contoh: Pekanan]',
    focusArea: 'Kebugaran fisik dan keakraban anggota',
    imageURL: assets.kebersamaanOlah,
    iconKey: 'sport',
  },
  {
    id: 'prg-7',
    category: 'Kreativitas & Kewirausahaan',
    title: 'Lokakarya Media & Kemandirian Pemuda',
    description:
      'Contoh pelatihan dokumentasi visual, desain publikasi, penulisan kreatif, serta pengenalan usaha kecil berbasis komunitas.',
    scheduleLabel: '[Jadwal contoh: Insidental]',
    focusArea: 'Karya bermanfaat dan produktivitas',
    imageURL: assets.diskusiKreatif,
    iconKey: 'bulb',
  },
  {
    id: 'prg-8',
    category: 'Kolaborasi Komunitas',
    title: 'Forum Sinergi Pemuda & Tokoh Masyarakat',
    description:
      'Contoh ruang dialog dan kerja sama bersama organisasi kepemudaan sekitar, pengurus masjid, serta warga untuk proyek bersama.',
    scheduleLabel: '[Jadwal contoh: Berkala]',
    focusArea: 'Jejaring kebaikan lintas elemen',
    imageURL: assets.heroCommunity,
    iconKey: 'community',
  },
];

export const seedArticles: Article[] = [
  {
    id: 'art-1',
    title: '[Contoh] Menjaga Semangat Kebersamaan Pemuda di Lingkungan Masyarakat',
    slug: 'menjaga-semangat-kebersamaan-pemuda',
    excerpt:
      'Artikel contoh tentang pentingnya peran aktif generasi muda dalam merawat tradisi gotong royong, ruang belajar bersama, dan kepedulian sosial di lingkungan sekitar.',
    content: `CATATAN: Ini adalah naskah artikel contoh untuk pratinjau desain dan pengelolaan konten. Pengurus dapat menyunting atau mengganti seluruh isi artikel melalui panel admin.

Generasi muda memiliki peran strategis dalam menjaga keberlangsungan kehidupan bermasyarakat yang hangat dan saling mendukung. Kehadiran komunitas pemuda Islam di tingkat lingkungan bukan semata wadah berkumpul, melainkan ruang bertumbuh secara intelektual, spiritual, dan sosial.

Melalui pertemuan sederhana—seperti kajian rutin, kerja bakti akhir pekan, atau sesi belajar bersama—hubungan antarwarga dapat terus terjalin erat. Konsistensi pada langkah-langkah kecil sering kali membawa dampak jangka panjang yang lebih terasa dibandingkan kegiatan besar yang hanya berlangsung sesekali.

Ke depan, kolaborasi antara generasi muda dan tokoh masyarakat menjadi kunci agar setiap program berjalan sesuai kebutuhan nyata warga. Dengan keterbukaan, adab bermusyawarah, serta semangat saling membantu, komunitas dapat menjadi tempat yang ramah bagi siapa saja yang ingin belajar dan berkontribusi.`,
    coverImage: assets.heroCommunity,
    category: 'Opini',
    authorId: 'usr-3',
    authorName: '[Tim Redaksi — Contoh]',
    featured: true,
    readTimeMinutes: 4,
    status: 'published',
    publishedAt: '2026-12-10T09:00:00.000Z',
    createdAt: '2026-12-08T10:00:00.000Z',
    updatedAt: '2026-12-10T09:00:00.000Z',
  },
  {
    id: 'art-2',
    title: '[Contoh] Dokumentasi Ruang Belajar dan Literasi Akhir Pekan',
    slug: 'dokumentasi-ruang-belajar-literasi-akhir-pekan',
    excerpt:
      'Ringkasan contoh pelaksanaan sesi membaca bersama dan diskusi tematik sebagai upaya menumbuhkan kebiasaan literasi di kalangan pelajar dan pemuda.',
    content: `CATATAN: Ini adalah naskah artikel contoh untuk pratinjau tampilan editorial.

Kebiasaan membaca dan berdiskusi secara sehat membantu generasi muda melihat persoalan dengan lebih tenang dan berimbang. Pada sesi contoh kali ini, peserta diajak merangkum pokok bacaan dan berbagi sudut pandang secara bergiliran.

Pendekatan diskusi kelompok kecil terbukti membuat peserta lebih nyaman mengajukan pertanyaan serta menyampaikan gagasan. Harapannya, budaya berbagi ilmu seperti ini dapat dilaksanakan secara berkelanjutan dengan topik yang relevan bagi keseharian pemuda.`,
    coverImage: assets.literasiPemuda,
    category: 'Pendidikan',
    authorId: 'usr-3',
    authorName: '[Tim Redaksi — Contoh]',
    featured: false,
    readTimeMinutes: 3,
    status: 'published',
    publishedAt: '2026-12-04T09:00:00.000Z',
    createdAt: '2026-12-02T11:00:00.000Z',
    updatedAt: '2026-12-04T09:00:00.000Z',
  },
  {
    id: 'art-3',
    title: '[Contoh] Mengapa Kegiatan Sosial Sederhana Menguatkan Empati',
    slug: 'kegiatan-sosial-sederhana-menguatkan-empati',
    excerpt:
      'Refleksi contoh mengenai bagaimana persiapan paket bantuan dan kunjungan warga menumbuhkan kepekaan sosial di antara relawan muda.',
    content: `CATATAN: Ini adalah naskah artikel contoh. Seluruh isi dapat diperbarui oleh Editor melalui dashboard admin.

Empati tidak hanya tumbuh dari bacaan atau ceramah, melainkan dari keterlibatan langsung di lapangan. Ketika pemuda turun menyiapkan logistik bersama, mendata kebutuhan warga, dan menyampaikan bantuan dengan penuh hormat, lahir kesadaran baru mengenai arti kebersamaan.

Selain manfaat bagi penerima, kegiatan sosial juga melatih anggota muda dalam manajemen waktu, komunikasi santun, dan tanggung jawab kolektif.`,
    coverImage: assets.baktiSosial,
    category: 'Sosial',
    authorId: 'usr-2',
    authorName: '[Divisi Sosial — Contoh]',
    featured: false,
    readTimeMinutes: 3,
    status: 'published',
    publishedAt: '2026-11-26T08:30:00.000Z',
    createdAt: '2026-11-24T14:00:00.000Z',
    updatedAt: '2026-11-26T08:30:00.000Z',
  },
  {
    id: 'art-4',
    title: '[Contoh] Catatan Kajian: Adab Berdiskusi dalam Kehidupan Sehari-hari',
    slug: 'catatan-kajian-adab-berdiskusi',
    excerpt:
      'Rangkuman contoh poin-poin utama mengenai etika mendengarkan, menyampaikan pendapat, dan menjaga kerukunan saat berbeda pandangan.',
    content: `CATATAN: Ini adalah naskah artikel contoh untuk kategori Kajian.

Perbedaan pendapat adalah hal yang wajar dalam setiap musyawarah. Hal yang membedakan sebuah diskusi yang membangun adalah adab para pesertanya: mendengarkan hingga selesai, memilih kata yang menyejukkan, serta mengutamakan kemaslahatan bersama di atas keinginan pribadi.

Prinsip ini relevan diterapkan tidak hanya dalam rapat organisasi, tetapi juga di lingkungan keluarga dan ruang digital.`,
    coverImage: assets.pengajianMalam,
    category: 'Kajian',
    authorId: 'usr-3',
    authorName: '[Divisi Keagamaan — Contoh]',
    featured: false,
    readTimeMinutes: 5,
    status: 'published',
    publishedAt: '2026-11-18T07:00:00.000Z',
    createdAt: '2026-11-16T07:00:00.000Z',
    updatedAt: '2026-11-18T07:00:00.000Z',
  },
  {
    id: 'art-5',
    title: '[Draf Contoh] Rencana Evaluasi Program Semester Pertama',
    slug: 'rencana-evaluasi-program-semester-pertama',
    excerpt:
      'Draf internal contoh untuk meninjau capaian kegiatan, partisipasi anggota, dan prioritas semester mendatang.',
    content: `CATATAN: Artikel ini berstatus draf dan hanya tampil pada dashboard pengurus.`,
    coverImage: assets.diskusiKreatif,
    category: 'Pengumuman',
    authorId: 'usr-2',
    authorName: '[Administrator — Contoh]',
    featured: false,
    readTimeMinutes: 2,
    status: 'draft',
    publishedAt: null,
    createdAt: '2026-12-15T10:00:00.000Z',
    updatedAt: '2026-12-15T10:00:00.000Z',
  },
];

export const seedEvents: Event[] = [
  {
    id: 'evt-1',
    title: '[Contoh] Kajian Pemuda & Silaturahmi Akhir Bulan',
    slug: 'kajian-pemuda-silaturahmi-akhir-bulan',
    category: 'Keagamaan',
    summary:
      'Pertemuan kajian contoh untuk mempererat ukhuwah dan membahas peran pemuda dalam kehidupan sehari-hari.',
    description:
      'CATATAN: Data kegiatan ini adalah contoh untuk pratinjau. Waktu, lokasi, dan detail pembicara wajib diperbarui oleh pengurus sebelum dipublikasikan secara resmi.\n\nAgenda ini mencakup pembacaan pembukaan, penyampaian materi tematik interaktif, sesi tanya jawab santai, serta ramah tamah bersama anggota dan warga sekitar.',
    location: '[Lokasi kegiatan perlu dikonfirmasi — Sorowajan, Bantul]',
    startDate: '2027-01-16T19:30:00.000Z',
    endDate: '2027-01-16T21:30:00.000Z',
    coverImage: assets.pengajianMalam,
    capacity: 80,
    registrationStatus: 'open',
    status: 'published',
    createdAt: '2026-12-01T08:00:00.000Z',
  },
  {
    id: 'evt-2',
    title: '[Contoh] Bakti Sosial & Berbagi Buku Lingkungan',
    slug: 'bakti-sosial-berbagi-buku-lingkungan',
    category: 'Sosial Kemasyarakatan',
    summary:
      'Aksi gotong royong contoh untuk menyalurkan paket sembako sederhana dan koleksi bacaan anak.',
    description:
      'CATATAN: Data kegiatan ini bersifat contoh untuk keperluan pratinjau sistem pendaftaran.\n\nRelawan akan dibagi ke dalam kelompok persiapan logistik, pendataan penerima, dan distribusi ramah warga di area sekitar Sorowajan.',
    location: '[Titik kumpul perlu dikonfirmasi — Sorowajan, Bantul]',
    startDate: '2027-01-24T07:00:00.000Z',
    endDate: '2027-01-24T11:30:00.000Z',
    coverImage: assets.baktiSosial,
    capacity: 50,
    registrationStatus: 'open',
    status: 'published',
    createdAt: '2026-12-05T08:00:00.000Z',
  },
  {
    id: 'evt-3',
    title: '[Contoh] Lokakarya Perencanaan Program & Media Kreatif',
    slug: 'lokakarya-perencanaan-program-media-kreatif',
    category: 'Kreativitas & Kewirausahaan',
    summary:
      'Sesi praktik contoh mengenai dasar dokumentasi foto, penulisan berita kegiatan, dan perancangan poster publikasi.',
    description:
      'CATATAN: Data kegiatan ini bersifat contoh.\n\nPeserta diharapkan membawa buku catatan atau perangkat pribadi untuk latihan menyusun dokumentasi kegiatan komunitas secara rapi dan konsisten.',
    location: '[Ruang belajar perlu dikonfirmasi — Sorowajan, Bantul]',
    startDate: '2027-02-07T09:00:00.000Z',
    endDate: '2027-02-07T12:30:00.000Z',
    coverImage: assets.diskusiKreatif,
    capacity: 30,
    registrationStatus: 'open',
    status: 'published',
    createdAt: '2026-12-10T08:00:00.000Z',
  },
  {
    id: 'evt-4',
    title: '[Arsip Contoh] Olahraga Persahabatan Pemuda Lingkungan',
    slug: 'olahraga-persahabatan-pemuda-lingkungan',
    category: 'Olahraga & Rekreasi',
    summary:
      'Kegiatan sore contoh yang mempertemukan pemuda untuk menjaga kebugaran dan mempererat keakraban.',
    description:
      'CATATAN: Dokumentasi contoh kegiatan yang telah terlaksana. Gunakan halaman ini sebagai referensi tampilan arsip kegiatan.',
    location: '[Lapangan warga — Contoh]',
    startDate: '2026-11-08T15:30:00.000Z',
    endDate: '2026-11-08T17:30:00.000Z',
    coverImage: assets.kebersamaanOlah,
    capacity: 40,
    registrationStatus: 'closed',
    status: 'published',
    createdAt: '2026-10-25T08:00:00.000Z',
  },
  {
    id: 'evt-5',
    title: '[Arsip Contoh] Diskusi Literasi & Bedah Buku Pemuda',
    slug: 'diskusi-literasi-bedah-buku-pemuda',
    category: 'Pendidikan Islam',
    summary:
      'Sesi diskusi contoh yang membahas pentingnya kebiasaan membaca dan berdiskusi secara sehat.',
    description:
      'CATATAN: Arsip kegiatan contoh untuk pratinjau filter kegiatan lampau.',
    location: '[Ruang pertemuan warga — Contoh]',
    startDate: '2026-10-18T13:30:00.000Z',
    endDate: '2026-10-18T15:30:00.000Z',
    coverImage: assets.literasiPemuda,
    capacity: 35,
    registrationStatus: 'closed',
    status: 'published',
    createdAt: '2026-10-01T08:00:00.000Z',
  },
];

export const seedRegistrations: EventRegistration[] = [
  {
    id: 'reg-1',
    eventId: 'evt-1',
    fullName: '[Peserta Contoh A]',
    phone: '0800-0000-0001',
    email: 'peserta-a@contoh-lokal.id',
    note: 'Hadir insyaAllah',
    registrationStatus: 'confirmed',
    createdAt: '2026-12-16T09:00:00.000Z',
  },
  {
    id: 'reg-2',
    eventId: 'evt-1',
    fullName: '[Peserta Contoh B]',
    phone: '0800-0000-0002',
    email: 'peserta-b@contoh-lokal.id',
    registrationStatus: 'confirmed',
    createdAt: '2026-12-17T11:20:00.000Z',
  },
  {
    id: 'reg-3',
    eventId: 'evt-2',
    fullName: '[Relawan Contoh C]',
    phone: '0800-0000-0003',
    email: 'relawan-c@contoh-lokal.id',
    note: 'Siap membantu bagian logistik',
    registrationStatus: 'pending',
    createdAt: '2026-12-18T07:45:00.000Z',
  },
  {
    id: 'reg-4',
    eventId: 'evt-3',
    fullName: '[Peserta Contoh D]',
    phone: '0800-0000-0004',
    email: 'peserta-d@contoh-lokal.id',
    registrationStatus: 'confirmed',
    createdAt: '2026-12-19T14:15:00.000Z',
  },
];

export const seedAlbums: Album[] = [
  {
    id: 'alb-1',
    title: '[Album Contoh] Kebersamaan & Kajian Pemuda',
    category: 'Keagamaan',
    description:
      'Kumpulan foto contoh suasana pertemuan, dialog, dan kegiatan keagamaan bersama pemuda.',
    coverImage: assets.heroCommunity,
    date: '2026-12-01',
    createdAt: '2026-12-01T08:00:00.000Z',
  },
  {
    id: 'alb-2',
    title: '[Album Contoh] Bakti Sosial Lingkungan',
    category: 'Sosial',
    description:
      'Dokumentasi contoh gotong royong pemuda menyiapkan bantuan kebutuhan pokok dan buku bacaan.',
    coverImage: assets.baktiSosial,
    date: '2026-11-20',
    createdAt: '2026-11-20T08:00:00.000Z',
  },
  {
    id: 'alb-3',
    title: '[Album Contoh] Ruang Literasi & Kolaborasi',
    category: 'Pendidikan',
    description:
      'Dokumentasi contoh sesi membaca, merangkum gagasan, dan perencanaan program bersama.',
    coverImage: assets.literasiPemuda,
    date: '2026-10-18',
    createdAt: '2026-10-18T08:00:00.000Z',
  },
  {
    id: 'alb-4',
    title: '[Album Contoh] Olahraga & Rekreasi Sore',
    category: 'Olahraga',
    description:
      'Potret contoh kebersamaan olahraga santai akhir pekan di lingkungan sekitar.',
    coverImage: assets.kebersamaanOlah,
    date: '2026-11-08',
    createdAt: '2026-11-08T08:00:00.000Z',
  },
];

export const seedGalleryItems: GalleryItem[] = [
  {
    id: 'gal-1',
    albumId: 'alb-1',
    mediaType: 'photo',
    category: 'Kebersamaan',
    imageURL: assets.heroCommunity,
    caption: '[Contoh] Bincang santai sore hari di pelataran tempat berkumpul pemuda.',
    createdAt: '2026-12-01T08:00:00.000Z',
  },
  {
    id: 'gal-2',
    albumId: 'alb-1',
    mediaType: 'photo',
    category: 'Keagamaan',
    imageURL: assets.pengajianMalam,
    caption: '[Contoh] Suasana kajian malam bersama dengan diskusi terbuka.',
    createdAt: '2026-12-02T08:00:00.000Z',
  },
  {
    id: 'gal-3',
    albumId: 'alb-2',
    mediaType: 'photo',
    category: 'Sosial',
    imageURL: assets.baktiSosial,
    caption: '[Contoh] Penataan paket bantuan dan buku bacaan untuk kegiatan sosial warga.',
    createdAt: '2026-11-20T08:00:00.000Z',
  },
  {
    id: 'gal-4',
    albumId: 'alb-3',
    mediaType: 'photo',
    category: 'Pendidikan',
    imageURL: assets.literasiPemuda,
    caption: '[Contoh] Sesi belajar bersama dan diskusi literasi akhir pekan.',
    createdAt: '2026-10-18T08:00:00.000Z',
  },
  {
    id: 'gal-5',
    albumId: 'alb-4',
    mediaType: 'photo',
    category: 'Olahraga',
    imageURL: assets.kebersamaanOlah,
    caption: '[Contoh] Pertandingan persahabatan sore hari untuk menjaga keakraban.',
    createdAt: '2026-11-08T08:00:00.000Z',
  },
  {
    id: 'gal-6',
    albumId: 'alb-3',
    mediaType: 'photo',
    category: 'Kreativitas',
    imageURL: assets.diskusiKreatif,
    caption: '[Contoh] Rapat perencanaan konsep program dan materi publikasi kreatif.',
    createdAt: '2026-11-28T08:00:00.000Z',
  },
  {
    id: 'gal-7',
    albumId: 'alb-1',
    mediaType: 'video',
    category: 'Keagamaan',
    imageURL: assets.pengajianMalam,
    videoURL: '',
    duration: '03:20',
    caption: '[Video Contoh] Cuplikan kajian pemuda — tautan video resmi dapat diisi melalui admin.',
    createdAt: '2026-12-03T08:00:00.000Z',
  },
  {
    id: 'gal-8',
    albumId: 'alb-2',
    mediaType: 'video',
    category: 'Sosial',
    imageURL: assets.baktiSosial,
    videoURL: '',
    duration: '04:15',
    caption: '[Video Contoh] Rekap kegiatan bakti sosial lingkungan — tautan video belum diisi.',
    createdAt: '2026-11-21T08:00:00.000Z',
  },
];

export const seedPeriods: OrganizationPeriod[] = [
  {
    id: 'per-1',
    name: '[Periode Aktif — Contoh] 2025–2027',
    startYear: 2025,
    endYear: 2027,
    status: 'active',
  },
  {
    id: 'per-2',
    name: '[Arsip Periode — Contoh] 2023–2025',
    startYear: 2023,
    endYear: 2025,
    status: 'archived',
  },
];

export const seedDepartments: Department[] = [
  {
    id: 'dep-core',
    name: 'Pengurus Inti',
    description: 'Koordinasi umum, kesekretariatan, dan tata kelola keuangan organisasi.',
    order: 1,
  },
  {
    id: 'dep-rel',
    name: 'Divisi Keagamaan & Pendidikan',
    description: 'Mengelola kajian rutin, peringatan hari besar Islam, dan literasi keislaman.',
    order: 2,
  },
  {
    id: 'dep-soc',
    name: 'Divisi Sosial & Kemasyarakatan',
    description: 'Menggerakkan bakti sosial, layanan warga, dan kerja bakti lingkungan.',
    order: 3,
  },
  {
    id: 'dep-media',
    name: 'Divisi Media, Kreatif & Dokumentasi',
    description: 'Mengelola dokumentasi foto/video, publikasi informasi, dan arsip digital.',
    order: 4,
  },
  {
    id: 'dep-youth',
    name: 'Divisi Olahraga, Minat & Bakat',
    description: 'Menyusun agenda kebugaran, rekreasi, dan pengembangan potensi anggota.',
    order: 5,
  },
];

export const seedPositions: Position[] = [
  { id: 'pos-ketua', title: 'Ketua Umum', departmentId: 'dep-core', level: 'core', order: 1 },
  { id: 'pos-wakil', title: 'Wakil Ketua', departmentId: 'dep-core', level: 'core', order: 2 },
  { id: 'pos-sekre', title: 'Sekretaris', departmentId: 'dep-core', level: 'core', order: 3 },
  { id: 'pos-benda', title: 'Bendahara', departmentId: 'dep-core', level: 'core', order: 4 },
  { id: 'pos-rel-head', title: 'Koordinator Keagamaan', departmentId: 'dep-rel', level: 'head', order: 1 },
  { id: 'pos-soc-head', title: 'Koordinator Sosial', departmentId: 'dep-soc', level: 'head', order: 1 },
  { id: 'pos-med-head', title: 'Koordinator Media & Kreatif', departmentId: 'dep-media', level: 'head', order: 1 },
  { id: 'pos-yth-head', title: 'Koordinator Olahraga & Bakat', departmentId: 'dep-youth', level: 'head', order: 1 },
];

export const seedMembers: OrganizationMember[] = [
  {
    id: 'mem-1',
    periodId: 'per-1',
    name: '[Nama Ketua Umum]',
    positionId: 'pos-ketua',
    departmentId: 'dep-core',
    photoURL: '',
    bio: 'Profil contoh — silakan perbarui dengan nama dan biografi singkat pengurus resmi.',
  },
  {
    id: 'mem-2',
    periodId: 'per-1',
    name: '[Nama Wakil Ketua]',
    positionId: 'pos-wakil',
    departmentId: 'dep-core',
    photoURL: '',
    bio: 'Profil contoh — mendampingi koordinasi program lintas divisi.',
  },
  {
    id: 'mem-3',
    periodId: 'per-1',
    name: '[Nama Sekretaris]',
    positionId: 'pos-sekre',
    departmentId: 'dep-core',
    photoURL: '',
    bio: 'Profil contoh — mengelola administrasi surat, notulensi, dan arsip organisasi.',
  },
  {
    id: 'mem-4',
    periodId: 'per-1',
    name: '[Nama Bendahara]',
    positionId: 'pos-benda',
    departmentId: 'dep-core',
    photoURL: '',
    bio: 'Profil contoh — mengelola pencatatan kas dan pelaporan keuangan secara transparan.',
  },
  {
    id: 'mem-5',
    periodId: 'per-1',
    name: '[Koordinator Keagamaan]',
    positionId: 'pos-rel-head',
    departmentId: 'dep-rel',
    photoURL: '',
    bio: 'Profil contoh — mengoordinasikan jadwal kajian dan pembelajaran Islam.',
  },
  {
    id: 'mem-6',
    periodId: 'per-1',
    name: '[Koordinator Sosial]',
    positionId: 'pos-soc-head',
    departmentId: 'dep-soc',
    photoURL: '',
    bio: 'Profil contoh — mengelola kegiatan bakti sosial dan kepedulian warga.',
  },
  {
    id: 'mem-7',
    periodId: 'per-1',
    name: '[Koordinator Media]',
    positionId: 'pos-med-head',
    departmentId: 'dep-media',
    photoURL: '',
    bio: 'Profil contoh — bertanggung jawab atas dokumentasi dan publikasi digital.',
  },
  {
    id: 'mem-8',
    periodId: 'per-1',
    name: '[Koordinator Olahraga]',
    positionId: 'pos-yth-head',
    departmentId: 'dep-youth',
    photoURL: '',
    bio: 'Profil contoh — menyusun kegiatan olahraga dan ruang minat bakat anggota.',
  },
  {
    id: 'mem-9',
    periodId: 'per-2',
    name: '[Nama Ketua Periode Sebelumnya]',
    positionId: 'pos-ketua',
    departmentId: 'dep-core',
    photoURL: '',
    bio: 'Contoh data arsip periode kepengurusan sebelumnya.',
  },
  {
    id: 'mem-10',
    periodId: 'per-2',
    name: '[Nama Sekretaris Periode Sebelumnya]',
    positionId: 'pos-sekre',
    departmentId: 'dep-core',
    photoURL: '',
    bio: 'Contoh data arsip periode kepengurusan sebelumnya.',
  },
];

export const seedApplications: MembershipApplication[] = [
  {
    id: 'app-1',
    fullName: '[Calon Anggota Contoh 1]',
    phone: '0800-1111-2222',
    email: 'calon1@contoh-lokal.id',
    address: 'Sorowajan — [Alamat Contoh]',
    interest: 'Bakti Sosial',
    motivation: 'Ingin ikut berkontribusi dalam kegiatan sosial dan mengenal lebih banyak pemuda sekitar.',
    privacyConsent: true,
    status: 'pending',
    adminNotes: '',
    createdAt: '2026-12-18T10:00:00.000Z',
  },
  {
    id: 'app-2',
    fullName: '[Calon Anggota Contoh 2]',
    phone: '0800-3333-4444',
    email: 'calon2@contoh-lokal.id',
    address: 'Sorowajan — [Alamat Contoh]',
    interest: 'Kreativitas & Kewirausahaan',
    motivation: 'Tertarik membantu dokumentasi dan desain publikasi kegiatan organisasi.',
    privacyConsent: true,
    status: 'approved',
    adminNotes: 'Sudah dihubungi untuk sesi perkenalan contoh.',
    createdAt: '2026-12-12T15:30:00.000Z',
  },
  {
    id: 'app-3',
    fullName: '[Calon Anggota Contoh 3]',
    phone: '0800-5555-6666',
    email: 'calon3@contoh-lokal.id',
    address: 'Area sekitar Bantul — [Alamat Contoh]',
    interest: 'Pendidikan Islam',
    motivation: 'Ingin mengikuti kajian rutin dan belajar berorganisasi.',
    privacyConsent: true,
    status: 'pending',
    adminNotes: '',
    createdAt: '2026-12-19T08:10:00.000Z',
  },
];

export const seedAnnouncements: Announcement[] = [
  {
    id: 'ann-1',
    title: '[Contoh] Pendaftaran Minat Anggota Baru Terbuka',
    content:
      'Pemuda dan pemudi di wilayah Sorowajan dan sekitarnya dapat mengisi formulir minat keanggotaan. Pengurus akan meninjau setiap pengajuan secara berkala.',
    publishedAt: '2026-12-15T08:00:00.000Z',
    status: 'published',
  },
  {
    id: 'ann-2',
    title: '[Contoh] Pembaruan Jadwal Kegiatan Januari 2027',
    content:
      'Harap seluruh divisi menyerahkan draf rencana kegiatan paling lambat pekan pertama bulan depan untuk diverifikasi bersama.',
    publishedAt: null,
    status: 'draft',
  },
];

export const seedContactMessages: ContactMessage[] = [
  {
    id: 'msg-1',
    fullName: '[Pengirim Contoh]',
    email: 'pengirim@contoh-lokal.id',
    phone: '0800-7777-8888',
    subject: 'Pertanyaan Kolaborasi Kegiatan',
    message: 'Ini adalah contoh pesan masuk melalui halaman kontak untuk keperluan pratinjau.',
    createdAt: '2026-12-17T09:30:00.000Z',
  },
];
