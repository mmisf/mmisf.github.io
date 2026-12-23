import { Link } from 'react-router-dom';
import {
  IconBookFilled,
  IconBulbFilled,
  IconCalendarEventFilled,
  IconArrowUpRight,
  IconChevronDown,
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
import { HeroSlideshow } from '@/src/components/common/HeroSlideshow';
import { ImageWithFallback } from '@/src/components/common/ImageWithFallback';
import { getHeroSlides } from '@/src/config/homepage';
import { LoadingState, PreviewDataNotice } from '@/src/components/common/StateViews';
import { useSiteIdentity } from '@/src/hooks/useSiteContent';
import { useDataStore } from '@/src/hooks/useDataStore';
import { isUpcomingEvent } from '@/src/utils/format';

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
  const {
    articles,
    events,
    programs,
    galleryItems,
    announcements,
    albums,
    loading,
    homepageContent,
    siteContentReady,
  } = useDataStore();
  const content = homepageContent;
  const identity = useSiteIdentity();

  const publishedArticles = articles.filter((a) => a.status === 'published');
  const latestArticles = publishedArticles.slice(0, 3);
  const upcomingEvents = events
    .filter((e) => e.status === 'published' && isUpcomingEvent(e.startDate, e.endDate))
    .slice(0, 3);
  const selectedPhotos = galleryItems.filter((g) => g.mediaType === 'photo').slice(0, 5);
  const highlightedPrograms = programs.slice(0, 6);
  const activeAnnouncement = announcements.find((a) => a.status === 'published');
  const heroSlides = getHeroSlides(content);
  const stats = [
    {
      label: 'Bidang Program',
      hint: 'Ruang gerak & pengabdian',
      value: programs.length,
      to: '/program',
      icon: <IconBookFilled size={24} />,
    },
    {
      label: 'Agenda Mendatang',
      hint: 'Kegiatan yang segera digelar',
      value: upcomingEvents.length,
      to: '/kegiatan',
      icon: <IconCalendarEventFilled size={24} />,
    },
    {
      label: 'Album Galeri',
      hint: 'Dokumentasi kegiatan',
      value: albums.length,
      to: '/galeri',
      icon: <IconPhotoFilled size={24} />,
    },
  ];

  return (
    <div>
      {/* 1. Hero Beranda: foto pilihan selebar layar (slideshow) dengan teks di tengah */}
      <section
        className="relative isolate overflow-hidden bg-[#103629] h-[78svh] min-h-[520px] sm:h-[min(80vh,56vw)] sm:min-h-[560px] max-h-[780px]"
        aria-label="Sorotan"
      >
        <div className="absolute inset-0">
          <HeroSlideshow
            images={heroSlides}
            alt={content.heroImageAlt}
            pending={!siteContentReady}
            variant="fullbleed"
          />
        </div>

        {/* Lapisan gelap lembut + vinyet agar teks putih selalu terbaca */}
        <div className="absolute inset-0 z-[1] pointer-events-none bg-[#0B2A1F]/45" aria-hidden="true" />
        <div
          className="absolute inset-0 z-[1] pointer-events-none bg-[radial-gradient(ellipse_at_center,transparent_30%,rgba(8,30,22,0.55)_100%)]"
          aria-hidden="true"
        />
        <div
          className="absolute inset-x-0 bottom-0 h-40 z-[1] pointer-events-none bg-gradient-to-t from-[#0B2A1F]/70 to-transparent"
          aria-hidden="true"
        />

        <div className="relative z-10 h-full pointer-events-none flex flex-col items-center justify-center text-center px-5 sm:px-10 pb-6 md:pb-16">
          <p className="hero-rise inline-flex items-center gap-2 text-[11px] sm:text-xs font-semibold uppercase tracking-[0.28em] text-[#E3C88E] mb-5">
            <IconMapPinFilled size={14} className="shrink-0" />
            {identity.locationShort}
          </p>
          <h1
            className="hero-rise max-w-5xl text-[2.1rem] sm:text-6xl lg:text-[4.6rem] font-extrabold uppercase text-white leading-[1.04] tracking-[0.01em] [text-shadow:0_3px_30px_rgba(0,0,0,0.35)]"
            style={{ animationDelay: '80ms' }}
          >
            {identity.name}
          </h1>
          <div className="hero-rise w-20 h-[3px] rounded-full bg-[#D5B778] mt-7 mb-6" style={{ animationDelay: '160ms' }} aria-hidden="true" />
          <p
            className="hero-rise max-w-2xl text-[15px] sm:text-lg text-white/90 leading-[1.7] [text-shadow:0_1px_14px_rgba(0,0,0,0.35)]"
            style={{ animationDelay: '220ms' }}
          >
            {content.heroDescription}
          </p>
          <div
            className="hero-rise mt-9 flex flex-wrap items-center justify-center gap-3 pointer-events-auto"
            style={{ animationDelay: '300ms' }}
          >
            <Link
              to="/bergabung"
              className="inline-flex items-center gap-2 px-7 py-3.5 text-sm font-semibold uppercase tracking-[0.08em] text-[#103629] bg-[#D5B778] hover:bg-[#E3C88E] rounded-full editorial-btn whitespace-nowrap min-h-[48px]"
            >
              Bergabung Bersama
              <IconArrowUpRight size={17} />
            </Link>
            <Link
              to="/program"
              className="inline-flex items-center justify-center px-7 py-3.5 text-sm font-semibold uppercase tracking-[0.08em] text-white border border-white/60 hover:bg-white hover:text-[#103629] rounded-full editorial-btn whitespace-nowrap min-h-[48px]"
            >
              Jelajahi Program
            </Link>
          </div>
        </div>

        {content.heroCaption.trim() && (
          <p className="hidden md:block absolute z-10 bottom-20 left-8 max-w-sm text-xs text-white/80 pointer-events-none">
            <span className="inline-block w-6 h-px bg-[#D5B778] align-middle mr-2" aria-hidden="true" />
            {content.heroCaption}
          </p>
        )}

        <a
          href="#beranda-lanjut"
          onClick={(e) => {
            const el = document.getElementById('beranda-lanjut');
            if (el) {
              e.preventDefault();
              el.scrollIntoView({ behavior: 'smooth' });
            }
          }}
          aria-label="Gulir ke konten berikutnya"
          className="absolute z-10 bottom-4 md:bottom-16 left-1/2 -translate-x-1/2 text-white/90 hover:text-white p-2"
        >
          <IconChevronDown size={34} stroke={1.6} className="hero-float" />
        </a>
      </section>

      {/* Ringkasan angka: kartu yang sedikit menumpuk di bawah hero */}
      <section id="beranda-lanjut" className="relative z-20 bg-[#F5F1E8] border-b border-[#E0D8C8] scroll-mt-20">
        <div className="flow-root max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 pt-6 md:pt-0 pb-10 sm:pb-14">
          <div className="md:-mt-12 bg-white rounded-2xl border border-[#E0D8C8] shadow-[0_24px_50px_-30px_rgba(16,54,41,0.45)] overflow-hidden">
            <div className="grid grid-cols-1 sm:grid-cols-3 divide-y sm:divide-y-0 sm:divide-x divide-[#ECE5D6]">
              {stats.map((st) => (
                <Link
                  key={st.label}
                  to={st.to}
                  className="group flex items-center gap-4 px-5 sm:px-6 lg:px-8 py-5 sm:py-7 hover:bg-[#FAF8F3] transition-colors"
                >
                  <span className="shrink-0 w-12 h-12 lg:w-14 lg:h-14 rounded-xl bg-[#EEF6F1] text-[#174D38] flex items-center justify-center group-hover:bg-[#174D38] group-hover:text-[#D5B778] transition-colors">
                    {st.icon}
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="block text-3xl lg:text-[2.1rem] font-extrabold text-[#103629] leading-none tabular-nums tracking-tight">
                      {st.value}
                    </span>
                    <span className="block mt-1.5 text-sm font-semibold text-[#292D29]">{st.label}</span>
                    <span className="block text-xs text-[#8A8F8A] mt-0.5">{st.hint}</span>
                  </span>
                  <IconArrowUpRight
                    size={18}
                    className="shrink-0 text-[#B9AF98] group-hover:text-[#174D38] group-hover:-translate-y-0.5 group-hover:translate-x-0.5 transition-all"
                  />
                </Link>
              ))}
            </div>

            {activeAnnouncement && (
              <div className="flex flex-col sm:flex-row sm:items-center gap-2 sm:gap-4 px-5 sm:px-6 lg:px-8 py-3.5 bg-[#FAF8F3] border-t border-[#ECE5D6] text-[13px]">
                <span className="self-start sm:self-auto inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-[#D5B778]/25 text-[11px] font-bold uppercase tracking-[0.12em] text-[#7A5E25] shrink-0">
                  <span className="w-1.5 h-1.5 rounded-full bg-[#987838] animate-pulse" aria-hidden="true" />
                  Info Terbaru
                </span>
                <p className="flex-1 min-w-0 text-[#292D29] truncate">{activeAnnouncement.title}</p>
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
                {content.introTitle}
              </h2>
            </div>
            <div className="lg:col-span-7 space-y-5 text-[15px] sm:text-base text-[#565B56] leading-[1.75] max-w-2xl">
              <p className="whitespace-pre-line">{content.introParagraph1}</p>
              <p className="whitespace-pre-line">{content.introParagraph2}</p>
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
                {content.valuesTitle}
              </h2>
            </div>
            {content.valuesNote.trim() && (
              <p className="text-sm text-[#565B56] max-w-md leading-relaxed">{content.valuesNote}</p>
            )}
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 border-t border-[#CEC4AF]">
            {content.values.map((val, idx) => (
              <div
                key={idx}
                className={`py-8 lg:px-7 border-b border-[#CEC4AF] lg:border-b-0 ${
                  idx !== 0 ? 'lg:border-l lg:border-[#CEC4AF]' : 'lg:pl-0'
                } ${idx === content.values.length - 1 ? 'lg:pr-0' : ''}`}
              >
                <span className="text-sm font-bold text-[#987838] tabular-nums tracking-[0.04em]">
                  {String(idx + 1).padStart(2, '0')}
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
              <h2 className="text-3xl sm:text-4xl lg:text-[2.65rem] font-bold text-white leading-[1.15]">
                {content.ctaTitle}
              </h2>
            </div>
            <div className="lg:col-span-5 space-y-6">
              <p className="text-[15px] sm:text-base text-[#F5F1E8]/82 leading-[1.7]">
                {content.ctaText}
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
