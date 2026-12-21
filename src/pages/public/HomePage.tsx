import { Link } from 'react-router-dom';
import {
  IconBookFilled,
  IconBulbFilled,
  IconCalendarEventFilled,
  IconCircleArrowRightFilled,
  IconHeartFilled,
  IconMapPinFilled,
  IconMoonFilled,
  IconPhotoFilled,
  IconSchoolFilled,
  IconShieldCheckFilled,
  IconTrophyFilled,
  IconUserFilled,
} from '@tabler/icons-react';
import { ArticleCard } from '@/src/components/cards/ArticleCard';
import { EventCard } from '@/src/components/cards/EventCard';
import { ImageWithFallback } from '@/src/components/common/ImageWithFallback';
import { LoadingState, PreviewDataNotice } from '@/src/components/common/StateViews';
import { SITE_CONFIG } from '@/src/config/site';
import { useDataStore } from '@/src/hooks/useDataStore';
import { isUpcomingEvent } from '@/src/utils/format';

const VALUES = [
  {
    number: '01',
    title: 'Ukhuwah & Kebersamaan',
    description:
      'Merawat persaudaraan yang hangat, inklusif, dan saling menguatkan antar generasi muda dan warga sekitar.',
  },
  {
    number: '02',
    title: 'Ilmu & Literasi',
    description:
      'Mendorong budaya belajar sepanjang hayat, kajian yang berimbang, serta ruang diskusi yang sehat.',
  },
  {
    number: '03',
    title: 'Kepedulian Sosial',
    description:
      'Menghadirkan manfaat nyata melalui kerja sama, gotong royong, dan kepekaan terhadap kebutuhan lingkungan.',
  },
  {
    number: '04',
    title: 'Amanah & Kolaborasi',
    description:
      'Menjalankan peran organisasi secara bertanggung jawab, terbuka, dan bersinergi dengan masyarakat.',
  },
];

function ProgramIcon({ iconKey }: { iconKey: string }) {
  const cls = 'text-[#174D38]';
  switch (iconKey) {
    case 'book':
      return <IconBookFilled size={20} className={cls} />;
    case 'moon':
      return <IconMoonFilled size={20} className={cls} />;
    case 'heart':
      return <IconHeartFilled size={20} className={cls} />;
    case 'school':
      return <IconSchoolFilled size={20} className={cls} />;
    case 'sport':
      return <IconTrophyFilled size={20} className={cls} />;
    case 'bulb':
      return <IconBulbFilled size={20} className={cls} />;
    case 'community':
      return <IconShieldCheckFilled size={20} className={cls} />;
    default:
      return <IconUserFilled size={20} className={cls} />;
  }
}

export function HomePage() {
  const { articles, events, programs, galleryItems, announcements, albums, loading } =
    useDataStore();

  const publishedArticles = articles.filter((a) => a.status === 'published');
  const latestArticles = publishedArticles.slice(0, 3);
  const upcomingEvents = events
    .filter((e) => e.status === 'published' && isUpcomingEvent(e.startDate, e.endDate))
    .slice(0, 3);
  const selectedPhotos = galleryItems.filter((g) => g.mediaType === 'photo').slice(0, 5);
  const highlightedPrograms = programs.slice(0, 6);
  const activeAnnouncement = announcements.find((a) => a.status === 'published');

  return (
    <div>
      {/* 1. Institutional Hero Section */}
      <section className="relative bg-[#F5F1E8] geometric-lattice border-b border-[#E0D8C8]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-12 sm:pt-16 lg:pt-20 pb-10 sm:pb-12">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-14 items-stretch">
            <div className="lg:col-span-6 flex flex-col justify-center">
              <p className="font-arabic text-2xl sm:text-[26px] text-[#174D38] mb-3" lang="ar">
                بِسْمِ اللَّهِ الرَّحْمَٰنِ الرَّحِيمِ
              </p>
              <p className="inline-flex items-center gap-2 text-xs sm:text-[13px] font-semibold tracking-[0.03em] text-[#987838] mb-4">
                <IconMapPinFilled size={15} className="text-[#987838] shrink-0" />
                <span>{SITE_CONFIG.locationFull}</span>
              </p>
              <h1 className="text-4xl sm:text-5xl lg:text-[3.65rem] font-extrabold text-[#103629] leading-[1.08] tracking-[-0.03em]">
                {SITE_CONFIG.name}
              </h1>
              <div className="w-16 h-[2px] bg-[#D5B778] mt-6 mb-5" aria-hidden="true" />
              <p className="text-base sm:text-[17px] text-[#565B56] leading-[1.7] max-w-xl">
                {SITE_CONFIG.heroDescription}
              </p>

              <div className="mt-9 flex flex-wrap items-center gap-3.5">
                <Link
                  to="/bergabung"
                  className="inline-flex items-center gap-2.5 px-6 py-3.5 text-sm font-semibold text-white bg-[#174D38] hover:bg-[#103629] rounded-lg editorial-btn whitespace-nowrap min-h-[44px]"
                >
                  <span>Bergabung Bersama</span>
                  <IconCircleArrowRightFilled size={18} className="text-[#D5B778]" />
                </Link>
                <Link
                  to="/program"
                  className="inline-flex items-center justify-center px-6 py-3.5 text-sm font-semibold text-[#174D38] bg-white border border-[#CEC4AF] hover:border-[#174D38] rounded-lg editorial-btn whitespace-nowrap min-h-[44px]"
                >
                  Jelajahi Program
                </Link>
              </div>
            </div>

            <div className="lg:col-span-6">
              <div className="relative rounded-xl overflow-hidden border border-[#CEC4AF] aspect-[16/11] lg:aspect-auto lg:h-full lg:min-h-[460px] bg-[#EBE5D8] shadow-[0_20px_48px_-28px_rgba(16,54,41,0.35)]">
                <div className="absolute inset-x-0 top-0 h-[3px] bg-[#D5B778] z-10" aria-hidden="true" />
                <ImageWithFallback
                  src={SITE_CONFIG.assets.heroCommunity}
                  alt="Suasana kebersamaan pemuda Islam di halaman masjid"
                  loading="eager"
                  className="w-full h-full"
                />
                <div className="absolute inset-x-0 bottom-0 h-32 bg-gradient-to-t from-[#103629]/85 via-[#103629]/35 to-transparent flex items-end justify-between gap-4 p-5 sm:p-6">
                  <p className="text-xs sm:text-[13px] font-medium text-[#F5F1E8]">
                    Ilustrasi kebersamaan pemuda — {SITE_CONFIG.locationShort}
                  </p>
                </div>
              </div>
            </div>
          </div>

          {/* Institutional Utility Ribbon */}
          <div className="mt-12 pt-6 border-t border-[#CEC4AF]/80 grid grid-cols-1 md:grid-cols-12 gap-5 items-center text-sm">
            <div className="md:col-span-5 flex flex-wrap items-center gap-x-6 gap-y-2 text-xs sm:text-[13px] text-[#565B56]">
              <span className="inline-flex items-center gap-1.5 font-medium text-[#103629] tabular-nums">
                <IconBookFilled size={15} className="text-[#174D38]" />
                {programs.length} Bidang Program
              </span>
              <span className="inline-flex items-center gap-1.5 font-medium text-[#103629] tabular-nums">
                <IconCalendarEventFilled size={15} className="text-[#174D38]" />
                {upcomingEvents.length} Agenda Mendatang
              </span>
              <span className="inline-flex items-center gap-1.5 font-medium text-[#103629] tabular-nums">
                <IconPhotoFilled size={15} className="text-[#174D38]" />
                {albums.length} Album Galeri
              </span>
            </div>

            {activeAnnouncement && (
              <div className="md:col-span-7 flex flex-col sm:flex-row sm:items-center sm:justify-end gap-2 sm:gap-4 text-xs sm:text-[13px] md:border-l md:border-[#CEC4AF]/70 md:pl-6">
                <p className="text-[#292D29] truncate">
                  <span className="font-semibold text-[#987838] mr-2">Info Terbaru</span>
                  {activeAnnouncement.title}
                </p>
                <Link
                  to="/bergabung"
                  className="inline-flex items-center gap-1 font-semibold text-[#174D38] editorial-link whitespace-nowrap shrink-0"
                >
                  <span>Selengkapnya</span>
                  <IconCircleArrowRightFilled size={15} />
                </Link>
              </div>
            )}
          </div>
        </div>
      </section>

      {/* 2. Organization Introduction */}
      <section className="bg-white border-b border-[#E0D8C8]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16 sm:py-20 lg:py-24">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-16 items-start">
            <div className="lg:col-span-5 space-y-4">
              <p className="section-kicker">Tentang Organisasi</p>
              <h2 className="text-3xl sm:text-[2.35rem] font-bold text-[#103629] leading-[1.16]">
                Ruang tumbuh generasi muda di tengah masyarakat
              </h2>
            </div>
            <div className="lg:col-span-7 space-y-5 text-[15px] sm:text-base text-[#565B56] leading-[1.75] max-w-2xl">
              <p>
                {SITE_CONFIG.name} merupakan organisasi kepemudaan Islam yang berbasis di{' '}
                {SITE_CONFIG.locationFull}. Platform ini hadir sebagai pusat informasi, publikasi
                kegiatan, dokumentasi visual, serta ruang partisipasi warga.
              </p>
              <p>
                Bidang gerak organisasi mencakup pembinaan keagamaan, edukasi, pelayanan sosial,
                pengembangan kapasitas pemuda, kreativitas, olahraga, dan kolaborasi lintas
                komunitas.
              </p>
              <div className="pt-2 flex flex-wrap gap-x-8 gap-y-3 text-sm font-semibold">
                <Link to="/tentang" className="editorial-link text-[#174D38]">
                  <span>Profil & sejarah organisasi</span>
                  <IconCircleArrowRightFilled size={16} />
                </Link>
                <Link to="/kepengurusan" className="editorial-link text-[#174D38]">
                  <span>Struktur kepengurusan</span>
                  <IconCircleArrowRightFilled size={16} />
                </Link>
              </div>
              <div className="pt-2">
                <PreviewDataNotice compact />
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 3. Organization Values — Architectural Hairline Ledger */}
      <section className="bg-[#F5F1E8] border-b border-[#E0D8C8]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16 sm:py-20 lg:py-24">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-5 mb-12">
            <div className="space-y-3">
              <p className="section-kicker">Nilai-Nilai Utama</p>
              <h2 className="text-3xl sm:text-4xl font-bold text-[#103629]">
                Fondasi gerak bersama
              </h2>
            </div>
            <p className="text-sm text-[#565B56] max-w-md leading-relaxed">
              Nilai kerja contoh yang dapat disesuaikan dengan Anggaran Dasar dan hasil musyawarah
              resmi organisasi.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 border-t border-[#CEC4AF]">
            {VALUES.map((val, idx) => (
              <div
                key={val.number}
                className={`py-8 lg:px-7 border-b border-[#CEC4AF] lg:border-b-0 ${
                  idx !== 0 ? 'lg:border-l lg:border-[#CEC4AF]' : 'lg:pl-0'
                } ${idx === VALUES.length - 1 ? 'lg:pr-0' : ''}`}
              >
                <span className="text-sm font-bold text-[#987838] tabular-nums tracking-[0.04em]">
                  {val.number}
                </span>
                <h3 className="mt-4 text-[19px] font-bold text-[#103629] leading-snug">
                  {val.title}
                </h3>
                <p className="mt-3 text-sm text-[#565B56] leading-[1.7]">{val.description}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* 4. Program Highlights */}
      <section className="bg-white border-b border-[#E0D8C8]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16 sm:py-20 lg:py-24">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-12">
            <div className="space-y-3">
              <p className="section-kicker">Bidang Program</p>
              <h2 className="text-3xl sm:text-4xl font-bold text-[#103629]">
                Program unggulan & bidang gerak
              </h2>
            </div>
            <Link
              to="/program"
              className="editorial-link text-sm font-semibold text-[#174D38] whitespace-nowrap"
            >
              <span>Jelajahi seluruh program</span>
              <IconCircleArrowRightFilled size={17} />
            </Link>
          </div>

          {loading ? (
            <LoadingState />
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {highlightedPrograms.map((prg) => (
                <article
                  key={prg.id}
                  className="bg-[#FAF8F3] border border-[#E0D8C8] rounded-xl p-7 flex flex-col justify-between editorial-card"
                >
                  <div>
                    <div className="flex items-center justify-between gap-3 mb-5">
                      <div className="w-10 h-10 rounded-lg bg-[#E9EFEA] flex items-center justify-center shrink-0">
                        <ProgramIcon iconKey={prg.iconKey} />
                      </div>
                      <span className="text-xs font-medium text-[#565B56] text-right">
                        {prg.category}
                      </span>
                    </div>
                    <h3 className="text-[19px] font-bold text-[#103629] leading-snug">
                      {prg.title}
                    </h3>
                    <p className="mt-2.5 text-sm text-[#565B56] leading-[1.68]">
                      {prg.description}
                    </p>
                  </div>
                  <div className="mt-6 pt-4 border-t border-[#E0D8C8] text-xs text-[#565B56]">
                    {prg.focusArea} · {prg.scheduleLabel}
                  </div>
                </article>
              ))}
            </div>
          )}
        </div>
      </section>

      {/* 5. Upcoming Events */}
      <section className="bg-[#F5F1E8] border-b border-[#E0D8C8]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16 sm:py-20 lg:py-24">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-12">
            <div className="space-y-3">
              <p className="section-kicker">Agenda Terdekat</p>
              <h2 className="text-3xl sm:text-4xl font-bold text-[#103629]">
                Kegiatan mendatang
              </h2>
            </div>
            <Link
              to="/kegiatan"
              className="editorial-link text-sm font-semibold text-[#174D38] whitespace-nowrap"
            >
              <span>Semua jadwal kegiatan</span>
              <IconCircleArrowRightFilled size={17} />
            </Link>
          </div>

          {loading ? (
            <LoadingState />
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 lg:gap-7">
              {upcomingEvents.map((event) => (
                <EventCard key={event.id} event={event} />
              ))}
            </div>
          )}
        </div>
      </section>

      {/* 6. Latest Articles — 3-Tier Editorial Salience */}
      <section className="bg-white border-b border-[#E0D8C8]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16 sm:py-20 lg:py-24">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-12">
            <div className="space-y-3">
              <p className="section-kicker">Publikasi</p>
              <h2 className="text-3xl sm:text-4xl font-bold text-[#103629]">
                Artikel & catatan terbaru
              </h2>
            </div>
            <Link
              to="/artikel"
              className="editorial-link text-sm font-semibold text-[#174D38] whitespace-nowrap"
            >
              <span>Arsip publikasi</span>
              <IconCircleArrowRightFilled size={17} />
            </Link>
          </div>

          {loading ? (
            <LoadingState />
          ) : (
            <div className="space-y-7">
              {latestArticles[0] && <ArticleCard article={latestArticles[0]} featured />}
              {latestArticles.length > 1 && (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6 lg:gap-7">
                  {latestArticles.slice(1, 3).map((article) => (
                    <ArticleCard key={article.id} article={article} />
                  ))}
                </div>
              )}
            </div>
          )}
        </div>
      </section>

      {/* 7. Selected Photo Gallery — Asymmetric Editorial Mosaic */}
      <section className="bg-[#F5F1E8] border-b border-[#E0D8C8]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16 sm:py-20 lg:py-24">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-12">
            <div className="space-y-3">
              <p className="section-kicker">Dokumentasi</p>
              <h2 className="text-3xl sm:text-4xl font-bold text-[#103629]">
                Galeri pilihan
              </h2>
            </div>
            <Link
              to="/galeri"
              className="editorial-link text-sm font-semibold text-[#174D38] whitespace-nowrap"
            >
              <span>Buka galeri lengkap</span>
              <IconCircleArrowRightFilled size={17} />
            </Link>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-12 gap-5">
            {selectedPhotos.map((item, idx) => {
              const spanClass =
                idx === 0
                  ? 'sm:col-span-2 lg:col-span-7 lg:row-span-2'
                  : idx === 1 || idx === 2
                    ? 'lg:col-span-5'
                    : 'lg:col-span-6';
              const aspectClass =
                idx === 0
                  ? 'aspect-[16/10] lg:aspect-auto lg:h-full lg:min-h-[420px]'
                  : 'aspect-[16/10]';

              return (
                <Link
                  key={item.id}
                  to="/galeri"
                  className={`group relative overflow-hidden rounded-xl border border-[#E0D8C8] bg-[#EBE5D8] block ${spanClass} ${aspectClass}`}
                >
                  <ImageWithFallback
                    src={item.imageURL}
                    alt={item.caption}
                    className="w-full h-full editorial-img"
                  />
                  <div className="absolute inset-x-0 bottom-0 h-24 bg-gradient-to-t from-[#103629]/85 via-[#103629]/35 to-transparent flex items-end p-4 sm:p-5">
                    <div className="min-w-0">
                      <p className="text-[11px] font-semibold text-[#D5B778] mb-0.5">
                        {item.category}
                      </p>
                      <p className="text-xs sm:text-sm text-[#F5F1E8] line-clamp-1">
                        {item.caption}
                      </p>
                    </div>
                  </div>
                </Link>
              );
            })}
          </div>
        </div>
      </section>

      {/* 8. Community Participation CTA */}
      <section className="bg-[#103629] text-[#F5F1E8] geometric-lattice-dark">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16 sm:py-20 lg:py-24">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-center">
            <div className="lg:col-span-7 space-y-4">
              <p className="font-arabic text-2xl sm:text-[26px] text-[#D5B778]" lang="ar">
                وَتَعَاوَنُوا عَلَى الْبِرِّ وَالتَّقْوَىٰ
              </p>
              <h2 className="text-3xl sm:text-4xl lg:text-[2.65rem] font-bold text-white leading-[1.15]">
                Mari mengambil peran dalam kebaikan bersama
              </h2>
            </div>
            <div className="lg:col-span-5 space-y-6">
              <p className="text-[15px] sm:text-base text-[#F5F1E8]/82 leading-[1.7]">
                Setiap gagasan, tenaga, dan waktu yang diluangkan akan memberi arti bagi lingkungan.
                Ajukan minat bergabung atau hubungi pengurus untuk menjalin kolaborasi.
              </p>
              <div className="flex flex-wrap items-center gap-3.5">
                <Link
                  to="/bergabung"
                  className="inline-flex items-center gap-2 px-6 py-3.5 text-sm font-semibold text-[#103629] bg-[#D5B778] hover:bg-[#E1C78E] rounded-lg editorial-btn whitespace-nowrap min-h-[44px]"
                >
                  <span>Isi Formulir Minat</span>
                  <IconCircleArrowRightFilled size={18} />
                </Link>
                <Link
                  to="/kontak"
                  className="inline-flex items-center justify-center px-6 py-3.5 text-sm font-semibold text-white border border-white/30 hover:border-white rounded-lg editorial-btn whitespace-nowrap min-h-[44px]"
                >
                  Hubungi Pengurus
                </Link>
              </div>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
