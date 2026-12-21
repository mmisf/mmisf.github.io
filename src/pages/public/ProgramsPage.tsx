import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  IconBookFilled,
  IconBulbFilled,
  IconCircleArrowRightFilled,
  IconHeartFilled,
  IconMoonFilled,
  IconSchoolFilled,
  IconShieldCheckFilled,
  IconTrophyFilled,
  IconUserFilled,
} from '@tabler/icons-react';
import { ImageWithFallback } from '@/src/components/common/ImageWithFallback';
import { EmptyState, LoadingState, PreviewDataNotice } from '@/src/components/common/StateViews';
import { PROGRAM_INTERESTS } from '@/src/config/site';
import { useDataStore } from '@/src/hooks/useDataStore';

function renderProgramIcon(iconKey: string) {
  const cls = 'text-[#174D38]';
  switch (iconKey) {
    case 'book':
      return <IconBookFilled size={18} className={cls} />;
    case 'moon':
      return <IconMoonFilled size={18} className={cls} />;
    case 'heart':
      return <IconHeartFilled size={18} className={cls} />;
    case 'school':
      return <IconSchoolFilled size={18} className={cls} />;
    case 'sport':
      return <IconTrophyFilled size={18} className={cls} />;
    case 'bulb':
      return <IconBulbFilled size={18} className={cls} />;
    case 'community':
      return <IconShieldCheckFilled size={18} className={cls} />;
    default:
      return <IconUserFilled size={18} className={cls} />;
  }
}

export function ProgramsPage() {
  const { programs, loading } = useDataStore();
  const [selectedCategory, setSelectedCategory] = useState<string>('Semua');

  const filtered = useMemo(
    () =>
      selectedCategory === 'Semua'
        ? programs
        : programs.filter((p) => p.category === selectedCategory),
    [programs, selectedCategory]
  );

  return (
    <div>
      <section className="bg-[#F5F1E8] geometric-lattice border-b border-[#E0D8C8]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-14 sm:py-20">
          <p className="section-kicker mb-3">Program & Bidang Gerak</p>
          <h1 className="text-3xl sm:text-5xl font-extrabold text-[#103629] leading-[1.12] max-w-3xl">
            Delapan pilar kegiatan pemuda
          </h1>
          <p className="mt-4 text-base text-[#565B56] max-w-2xl leading-[1.7]">
            Kerangka program mencakup pendidikan Islam, aktivitas keagamaan, layanan sosial,
            pengembangan kapasitas pemuda, edukasi, olahraga, kreativitas, dan kolaborasi.
          </p>
        </div>
      </section>

      <section className="bg-white border-b border-[#E0D8C8]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 sm:py-16 space-y-9">
          <PreviewDataNotice />

          <div className="flex flex-wrap gap-2" role="tablist" aria-label="Filter kategori program">
            {['Semua', ...PROGRAM_INTERESTS].map((cat) => {
              const active = selectedCategory === cat;
              return (
                <button
                  key={cat}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  onClick={() => setSelectedCategory(cat)}
                  className={`px-3.5 py-2 min-h-[40px] text-xs sm:text-sm font-medium rounded-lg border transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    active
                      ? 'bg-[#174D38] text-white border-[#174D38]'
                      : 'bg-[#FAF8F3] text-[#292D29] border-[#E0D8C8] hover:border-[#174D38]'
                  }`}
                >
                  {cat}
                </button>
              );
            })}
          </div>

          {loading ? (
            <LoadingState />
          ) : filtered.length === 0 ? (
            <EmptyState
              title="Program belum tersedia"
              description="Belum ada program pada kategori yang dipilih."
              actionLabel="Tampilkan Semua"
              onAction={() => setSelectedCategory('Semua')}
            />
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6 lg:gap-7">
              {filtered.map((item) => (
                <article
                  key={item.id}
                  className="group flex flex-col sm:flex-row bg-[#FAF8F3] border border-[#E0D8C8] rounded-xl overflow-hidden editorial-card"
                >
                  <div className="sm:w-48 aspect-[16/10] sm:aspect-auto shrink-0 overflow-hidden bg-[#EBE5D8]">
                    <ImageWithFallback
                      src={item.imageURL}
                      alt={item.title}
                      className="w-full h-full editorial-img"
                    />
                  </div>
                  <div className="p-6 flex flex-col justify-between flex-1">
                    <div>
                      <div className="flex items-center gap-2 text-xs font-semibold text-[#174D38] mb-2.5">
                        {renderProgramIcon(item.iconKey)}
                        <span>{item.category}</span>
                      </div>
                      <h2 className="text-[19px] font-bold text-[#103629] leading-snug">
                        {item.title}
                      </h2>
                      <p className="mt-2 text-sm text-[#565B56] leading-[1.65]">
                        {item.description}
                      </p>
                    </div>
                    <div className="mt-5 pt-3.5 border-t border-[#E0D8C8] flex flex-wrap items-center justify-between gap-2 text-xs text-[#565B56]">
                      <span>{item.scheduleLabel}</span>
                      <Link
                        to="/bergabung"
                        className="inline-flex items-center gap-1.5 font-semibold text-[#174D38] editorial-link"
                      >
                        <span>Ikut terlibat</span>
                        <IconCircleArrowRightFilled size={15} />
                      </Link>
                    </div>
                  </div>
                </article>
              ))}
            </div>
          )}
        </div>
      </section>
    </div>
  );
}
