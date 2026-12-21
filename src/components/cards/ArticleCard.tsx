import { Link } from 'react-router-dom';
import { IconCircleArrowRightFilled } from '@tabler/icons-react';
import { ImageWithFallback } from '@/src/components/common/ImageWithFallback';
import type { Article } from '@/src/types/models';
import { formatDateID } from '@/src/utils/format';

export function ArticleCard({
  article,
  featured = false,
}: {
  article: Article;
  featured?: boolean;
}) {
  if (featured) {
    return (
      <Link
        to={`/artikel/${article.slug}`}
        className="group grid grid-cols-1 lg:grid-cols-12 items-stretch bg-white border border-[#E0D8C8] rounded-xl overflow-hidden editorial-card"
      >
        <div className="lg:col-span-7 aspect-[16/10] lg:aspect-auto lg:min-h-[360px] overflow-hidden bg-[#EBE5D8]">
          <ImageWithFallback
            src={article.coverImage}
            alt={article.title}
            className="w-full h-full editorial-img"
          />
        </div>
        <div className="lg:col-span-5 p-7 sm:p-9 flex flex-col justify-between">
          <div>
            <div className="flex flex-wrap items-center gap-2 text-xs text-[#565B56]">
              <span className="font-semibold text-[#174D38]">{article.category}</span>
              <span aria-hidden="true">·</span>
              <span className="tabular-nums">{formatDateID(article.publishedAt)}</span>
              {article.readTimeMinutes && (
                <>
                  <span aria-hidden="true">·</span>
                  <span className="tabular-nums">{article.readTimeMinutes} mnt baca</span>
                </>
              )}
            </div>
            <h3 className="mt-4 text-2xl sm:text-[28px] font-bold text-[#103629] leading-[1.22] tracking-[-0.02em] group-hover:text-[#174D38] transition-colors">
              {article.title}
            </h3>
            <p className="mt-4 text-[15px] text-[#565B56] leading-[1.7] line-clamp-4">
              {article.excerpt}
            </p>
          </div>
          <div className="mt-8 pt-5 border-t border-[#E0D8C8] flex items-center justify-between text-sm">
            <span className="text-[#565B56] truncate pr-3">{article.authorName ?? 'Redaksi'}</span>
            <span className="inline-flex items-center gap-1.5 font-semibold text-[#174D38] whitespace-nowrap shrink-0">
              <span>Baca selengkapnya</span>
              <IconCircleArrowRightFilled
                size={18}
                className="text-[#174D38] group-hover:translate-x-0.5 transition-transform"
              />
            </span>
          </div>
        </div>
      </Link>
    );
  }

  return (
    <Link
      to={`/artikel/${article.slug}`}
      className="group flex flex-col bg-white border border-[#E0D8C8] rounded-xl overflow-hidden editorial-card h-full"
    >
      <div className="aspect-[16/10] overflow-hidden bg-[#EBE5D8]">
        <ImageWithFallback
          src={article.coverImage}
          alt={article.title}
          className="w-full h-full editorial-img"
        />
      </div>
      <div className="p-6 flex-1 flex flex-col justify-between">
        <div>
          <div className="flex flex-wrap items-center gap-2 text-xs text-[#565B56]">
            <span className="font-semibold text-[#174D38]">{article.category}</span>
            <span aria-hidden="true">·</span>
            <span className="tabular-nums">{formatDateID(article.publishedAt)}</span>
          </div>
          <h3 className="mt-3 text-[19px] font-bold text-[#103629] leading-[1.3] tracking-[-0.015em] group-hover:text-[#174D38] transition-colors line-clamp-2">
            {article.title}
          </h3>
          <p className="mt-2.5 text-sm text-[#565B56] leading-[1.65] line-clamp-3">
            {article.excerpt}
          </p>
        </div>
        <div className="mt-6 pt-4 border-t border-[#E0D8C8] flex items-center justify-between text-xs text-[#565B56]">
          <span className="truncate pr-2">{article.authorName ?? 'Redaksi'}</span>
          <span className="inline-flex items-center gap-1.5 font-semibold text-[#174D38] shrink-0">
            <span>Baca</span>
            <IconCircleArrowRightFilled
              size={16}
              className="group-hover:translate-x-0.5 transition-transform"
            />
          </span>
        </div>
      </div>
    </Link>
  );
}
