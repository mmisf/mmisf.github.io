import { useMemo, useState } from 'react';
import { IconSearchFilled } from '@tabler/icons-react';
import { EventCard } from '@/src/components/cards/EventCard';
import { EmptyState, LoadingState, PreviewDataNotice } from '@/src/components/common/StateViews';
import { EVENT_CATEGORIES } from '@/src/config/site';
import { useDataStore } from '@/src/hooks/useDataStore';
import { usePageContent } from '@/src/hooks/useSiteContent';
import { isUpcomingEvent } from '@/src/utils/format';

export function EventsPage() {
  const pc = usePageContent('events');
  const { events, loading } = useDataStore();
  const [tab, setTab] = useState<'upcoming' | 'past'>('upcoming');
  const [category, setCategory] = useState('Semua');
  const [query, setQuery] = useState('');

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return events
      .filter((e) => e.status === 'published')
      .filter((e) => {
        const upcoming = isUpcomingEvent(e.startDate, e.endDate);
        return tab === 'upcoming' ? upcoming : !upcoming;
      })
      .filter((e) => (category === 'Semua' ? true : e.category === category))
      .filter((e) =>
        q
          ? e.title.toLowerCase().includes(q) ||
            e.summary.toLowerCase().includes(q) ||
            e.location.toLowerCase().includes(q)
          : true
      )
      .sort((a, b) => {
        const ta = new Date(a.startDate).getTime();
        const tb = new Date(b.startDate).getTime();
        return tab === 'upcoming' ? ta - tb : tb - ta;
      });
  }, [events, tab, category, query]);

  return (
    <div>
      <section className="bg-[#F5F1E8] geometric-lattice border-b border-[#E0D8C8]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-14 sm:py-20">
          <p className="section-kicker mb-3">{pc.kicker}</p>
          <h1 className="text-3xl sm:text-5xl font-extrabold text-[#103629] leading-[1.12]">
            {pc.title}
          </h1>
          {pc.description.trim() && (
            <p className="mt-4 text-base text-[#565B56] max-w-2xl leading-[1.7] whitespace-pre-line">{pc.description}</p>
          )}
        </div>
      </section>

      <section className="bg-white border-b border-[#E0D8C8]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 sm:py-16 space-y-9">
          <PreviewDataNotice />

          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
            <div className="inline-flex p-1 bg-[#F5F1E8] border border-[#E0D8C8] rounded-lg self-start">
              <button
                type="button"
                onClick={() => setTab('upcoming')}
                className={`px-4 py-2 min-h-[40px] text-sm font-medium rounded-md transition-colors whitespace-nowrap cursor-pointer ${
                  tab === 'upcoming'
                    ? 'bg-white text-[#174D38] shadow-xs font-semibold'
                    : 'text-[#565B56] hover:text-[#292D29]'
                }`}
              >
                Kegiatan Mendatang
              </button>
              <button
                type="button"
                onClick={() => setTab('past')}
                className={`px-4 py-2 min-h-[40px] text-sm font-medium rounded-md transition-colors whitespace-nowrap cursor-pointer ${
                  tab === 'past'
                    ? 'bg-white text-[#174D38] shadow-xs font-semibold'
                    : 'text-[#565B56] hover:text-[#292D29]'
                }`}
              >
                Kegiatan Lampau
              </button>
            </div>

            <div className="flex flex-col sm:flex-row gap-3">
              <div className="relative">
                <IconSearchFilled
                  size={16}
                  className="text-[#565B56] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none"
                />
                <input
                  type="search"
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  placeholder="Cari kegiatan..."
                  aria-label="Cari kegiatan"
                  className="w-full sm:w-64 pl-9 pr-3 py-2.5 text-sm bg-[#FAF8F3] border border-[#E0D8C8] rounded-lg text-[#292D29] focus:border-[#174D38]"
                />
              </div>
              <select
                value={category}
                onChange={(e) => setCategory(e.target.value)}
                aria-label="Filter kategori kegiatan"
                className="px-3.5 py-2.5 text-sm bg-[#FAF8F3] border border-[#E0D8C8] rounded-lg text-[#292D29] focus:border-[#174D38]"
              >
                <option value="Semua">Semua Kategori</option>
                {EVENT_CATEGORIES.map((cat) => (
                  <option key={cat} value={cat}>
                    {cat}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {loading ? (
            <LoadingState />
          ) : filtered.length === 0 ? (
            <EmptyState
              title="Kegiatan tidak ditemukan"
              description="Coba ubah filter kategori atau kata kunci pencarian."
              actionLabel="Atur Ulang Filter"
              onAction={() => {
                setCategory('Semua');
                setQuery('');
              }}
            />
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 lg:gap-7">
              {filtered.map((event) => (
                <EventCard key={event.id} event={event} />
              ))}
            </div>
          )}
        </div>
      </section>
    </div>
  );
}
