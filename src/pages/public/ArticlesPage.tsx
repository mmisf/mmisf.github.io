import { useMemo, useState } from 'react';
import { IconSearchFilled } from '@tabler/icons-react';
import { ArticleCard } from '@/src/components/cards/ArticleCard';
import { EmptyState, LoadingState, PreviewDataNotice } from '@/src/components/common/StateViews';
import { ARTICLE_CATEGORIES } from '@/src/config/site';
import { useDataStore } from '@/src/hooks/useDataStore';
import { usePageContent } from '@/src/hooks/useSiteContent';

export function ArticlesPage() {
  const pc = usePageContent('articles');
  const { articles, loading } = useDataStore();
  const [category, setCategory] = useState('Semua');
  const [query, setQuery] = useState('');

  const published = useMemo(
    () =>
      articles
        .filter((a) => a.status === 'published')
        .sort(
          (a, b) =>
            new Date(b.publishedAt ?? b.createdAt).getTime() -
            new Date(a.publishedAt ?? a.createdAt).getTime()
        ),
    [articles]
  );

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return published
      .filter((a) => (category === 'Semua' ? true : a.category === category))
      .filter((a) =>
        q
          ? a.title.toLowerCase().includes(q) ||
            a.excerpt.toLowerCase().includes(q) ||
            a.content.toLowerCase().includes(q)
          : true
      );
  }, [published, category, query]);

  const showLead = category === 'Semua' && !query.trim() && filtered.length > 0;
  const featured = showLead ? filtered.find((a) => a.featured) ?? filtered[0] : null;
  const list = featured ? filtered.filter((a) => a.id !== featured.id) : filtered;

  return (
    <div>
      <section className="bg-[#F5F1E8] geometric-lattice border-b border-[#E0D8C8]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-14 sm:py-20">
          <p className="section-kicker mb-3">{pc.kicker}</p>
          <h1 className="text-3xl sm:text-5xl font-extrabold text-[#103629] leading-[1.12]">
            {pc.title}
          </h1>
          {pc.description.trim() && (
            <p className="mt-4 text-base text-[#5A5F5A] max-w-2xl leading-relaxed whitespace-pre-line">{pc.description}</p>
          )}
        </div>
      </section>

      <section className="bg-white border-b border-[#E2DACB]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 sm:py-14 space-y-8">
          <PreviewDataNotice />

          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
            <div className="flex flex-wrap gap-2" role="tablist" aria-label="Filter kategori artikel">
              {['Semua', ...ARTICLE_CATEGORIES].map((cat) => {
                const active = category === cat;
                return (
                  <button
                    key={cat}
                    type="button"
                    role="tab"
                    aria-selected={active}
                    onClick={() => setCategory(cat)}
                    className={`px-3.5 py-2 text-xs sm:text-sm font-medium rounded-md border transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                      active
                        ? 'bg-[#174D38] text-white border-[#174D38]'
                        : 'bg-[#FAF8F3] text-[#292D29] border-[#E2DACB] hover:border-[#174D38]'
                    }`}
                  >
                    {cat}
                  </button>
                );
              })}
            </div>

            <div className="relative">
              <IconSearchFilled
                size={16}
                className="text-[#565B56] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none"
              />
              <input
                type="search"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Cari artikel..."
                aria-label="Cari artikel"
                className="w-full lg:w-64 pl-9 pr-3 py-2 text-sm bg-[#FAF8F3] border border-[#E2DACB] rounded-md text-[#292D29] focus:border-[#174D38]"
              />
            </div>
          </div>

          {loading ? (
            <LoadingState />
          ) : filtered.length === 0 ? (
            <EmptyState
              title="Artikel tidak ditemukan"
              description="Belum ada artikel yang cocok dengan filter atau kata kunci Anda."
              actionLabel="Atur Ulang Filter"
              onAction={() => {
                setCategory('Semua');
                setQuery('');
              }}
            />
          ) : (
            <div className="space-y-8">
              {featured && (
                <div>
                  <h2 className="text-sm font-semibold text-[#5A5F5A] mb-3">Artikel Pilihan</h2>
                  <ArticleCard article={featured} featured />
                </div>
              )}
              {list.length > 0 && (
                <div>
                  <h2 className="text-sm font-semibold text-[#5A5F5A] mb-3">
                    {featured ? 'Publikasi Terbaru' : 'Hasil Pencarian'}
                  </h2>
                  <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                    {list.map((article) => (
                      <ArticleCard key={article.id} article={article} />
                    ))}
                  </div>
                </div>
              )}
            </div>
          )}
        </div>
      </section>
    </div>
  );
}
