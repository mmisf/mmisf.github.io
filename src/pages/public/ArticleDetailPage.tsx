import { Link, useParams } from 'react-router-dom';
import { IconCalendarFilled, IconCircleArrowLeftFilled, IconUserFilled } from '@tabler/icons-react';
import { ArticleCard } from '@/src/components/cards/ArticleCard';
import { ImageWithFallback } from '@/src/components/common/ImageWithFallback';
import { ShareButtons } from '@/src/components/common/ShareButtons';
import { EmptyState, LoadingState, PreviewDataNotice } from '@/src/components/common/StateViews';
import { useDataStore } from '@/src/hooks/useDataStore';
import { formatDateID } from '@/src/utils/format';

export function ArticleDetailPage() {
  const { slug } = useParams<{ slug: string }>();
  const { articles, loading } = useDataStore();

  if (loading) return <LoadingState />;

  const article = articles.find((a) => a.slug === slug);
  if (!article) {
    return (
      <div className="max-w-4xl mx-auto px-4 py-20">
        <EmptyState
          title="Artikel tidak ditemukan"
          description="Publikasi yang Anda tuju mungkin belum diterbitkan atau telah dihapus."
          actionLabel="Kembali ke Daftar Artikel"
          onAction={() => window.history.back()}
        />
      </div>
    );
  }

  const shareUrl =
    typeof window !== 'undefined' ? `${window.location.origin}/artikel/${article.slug}` : `/artikel/${article.slug}`;

  const related = articles
    .filter((a) => a.status === 'published' && a.id !== article.id)
    .slice(0, 3);

  return (
    <article className="bg-white border-b border-[#E2DACB]">
      <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 pt-10 sm:pt-14 pb-12">
        <Link
          to="/artikel"
          className="inline-flex items-center gap-2 text-sm font-semibold text-[#174D38] editorial-link mb-8"
        >
          <IconCircleArrowLeftFilled size={18} />
          <span>Kembali ke Artikel</span>
        </Link>

        <header className="space-y-4">
          <div className="flex flex-wrap items-center gap-3 text-xs sm:text-sm text-[#5A5F5A]">
            <span className="font-semibold text-[#174D38]">{article.category}</span>
            <span aria-hidden="true">·</span>
            <span className="inline-flex items-center gap-1.5">
              <IconCalendarFilled size={15} className="text-[#174D38]" />
              {formatDateID(article.publishedAt)}
            </span>
            <span aria-hidden="true">·</span>
            <span className="inline-flex items-center gap-1.5">
              <IconUserFilled size={15} className="text-[#174D38]" />
              {article.authorName ?? 'Redaksi'}
            </span>
          </div>

          <h1 className="text-3xl sm:text-4xl lg:text-[2.6rem] font-bold text-[#103629] leading-tight">
            {article.title}
          </h1>
          <p className="text-base sm:text-lg text-[#5A5F5A] leading-relaxed">{article.excerpt}</p>
          <ShareButtons url={shareUrl} title={article.title} text={article.excerpt} className="pt-2" />
        </header>

        <figure className="mt-8">
          <div className="rounded-xl overflow-hidden border border-[#E2DACB] aspect-[16/10] bg-[#EBE5D8]">
            <ImageWithFallback
              src={article.coverImage}
              alt={article.title}
              loading="eager"
              className="w-full h-full"
            />
          </div>
          <figcaption className="mt-2.5 text-xs text-[#5A5F5A]">
            Dokumentasi ilustrasi artikel — Muda Mudi Islam Shihabul Fatta.
          </figcaption>
        </figure>

        <div className="mt-8">
          <PreviewDataNotice compact />
        </div>

        <div className="mt-8 max-w-prose mx-auto space-y-5 text-[16px] text-[#292D29] leading-[1.8]">
          {article.content.split('\n\n').map((para, idx) => (
            <p key={idx}>{para}</p>
          ))}
        </div>

        <div className="mt-12 max-w-prose mx-auto pt-6 border-t border-[#E2DACB] flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <p className="text-sm font-semibold text-[#103629]">Bermanfaat? Bagikan artikel ini.</p>
          <ShareButtons url={shareUrl} title={article.title} text={article.excerpt} label="" />
        </div>
      </div>

      {related.length > 0 && (
        <div className="bg-[#F5F1E8] border-t border-[#E2DACB] py-14">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            <h2 className="text-2xl font-bold text-[#103629] mb-6">Baca Juga</h2>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              {related.map((item) => (
                <ArticleCard key={item.id} article={item} />
              ))}
            </div>
          </div>
        </div>
      )}
    </article>
  );
}
