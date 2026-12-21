import { Link } from 'react-router-dom';
import { IconCircleArrowRightFilled, IconMapPinFilled } from '@tabler/icons-react';
import { ImageWithFallback } from '@/src/components/common/ImageWithFallback';
import { PreviewDataNotice } from '@/src/components/common/StateViews';
import { splitLines } from '@/src/config/pageContent';
import { useDataStore } from '@/src/hooks/useDataStore';
import { usePageContent, useSiteIdentity } from '@/src/hooks/useSiteContent';

export function AboutPage() {
  const c = usePageContent('about');
  const identity = useSiteIdentity();
  const { siteContentReady } = useDataStore();
  const objectives = [1, 2, 3, 4]
    .map((n) => ({ n, title: c[`objective${n}Title`], text: c[`objective${n}Text`] }))
    .filter((o) => o.title.trim());
  const missionItems = splitLines(c.missionItems);

  return (
    <div>
      <section className="bg-[#F5F1E8] geometric-lattice border-b border-[#E0D8C8]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-14 sm:py-20">
          <p className="section-kicker mb-3">{c.kicker}</p>
          <h1 className="text-3xl sm:text-5xl font-extrabold text-[#103629] leading-[1.12] max-w-3xl">
            {c.title}
          </h1>
          <p className="mt-5 inline-flex items-center gap-2 text-sm font-medium text-[#565B56]">
            <IconMapPinFilled size={16} className="text-[#987838] shrink-0" />
            <span>{identity.location}</span>
          </p>
        </div>
      </section>

      <section className="bg-white border-b border-[#E0D8C8]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-14 sm:py-20 space-y-12">
          <PreviewDataNotice />

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-14 items-start">
            <div className="lg:col-span-6 space-y-5 text-[15px] sm:text-base text-[#565B56] leading-[1.75]">
              <h2 className="text-2xl sm:text-3xl font-bold text-[#103629]">{c.overviewTitle}</h2>
              <p className="whitespace-pre-line">{c.overviewParagraph1}</p>
              {c.overviewParagraph2.trim() && <p className="whitespace-pre-line">{c.overviewParagraph2}</p>}
              {(c.historyTitle.trim() || c.historyText.trim()) && (
                <div className="pt-4 space-y-3">
                  {c.historyTitle.trim() && (
                    <h3 className="text-xl font-bold text-[#103629]">{c.historyTitle}</h3>
                  )}
                  {c.historyText.trim() && (
                    <p className="p-6 bg-[#FAF8F3] border border-dashed border-[#CEC4AF] rounded-xl text-sm leading-relaxed whitespace-pre-line">
                      {c.historyText}
                    </p>
                  )}
                </div>
              )}
            </div>
            <div className="lg:col-span-6">
              <div className="rounded-xl overflow-hidden border border-[#E0D8C8] aspect-[4/3] bg-[#EBE5D8]">
                <ImageWithFallback
                  src={c.image}
                  alt={c.imageAlt}
                  pending={!siteContentReady}
                  className="w-full h-full"
                />
              </div>
              {c.imageCaption.trim() && <p className="mt-3 text-xs text-[#565B56]">{c.imageCaption}</p>}
            </div>
          </div>
        </div>
      </section>

      <section className="bg-[#F5F1E8] border-b border-[#E0D8C8]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-14 sm:py-20">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-7">
            <div className="bg-white border border-[#E0D8C8] rounded-xl p-8">
              <p className="section-kicker mb-3">{c.visionKicker}</p>
              <h2 className="text-2xl font-bold text-[#103629] mb-4">{c.visionTitle}</h2>
              <p className="text-[15px] text-[#565B56] leading-[1.75] whitespace-pre-line">{c.visionText}</p>
            </div>
            <div className="bg-white border border-[#E0D8C8] rounded-xl p-8">
              <p className="section-kicker mb-3">{c.missionKicker}</p>
              <h2 className="text-2xl font-bold text-[#103629] mb-4">{c.missionTitle}</h2>
              <ul className="space-y-3 text-sm text-[#565B56] leading-[1.7] list-disc pl-5">
                {missionItems.map((item, i) => (
                  <li key={i}>{item}</li>
                ))}
              </ul>
            </div>
          </div>
        </div>
      </section>

      <section className="bg-white border-b border-[#E0D8C8]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-14 sm:py-20">
          <div className="space-y-3 mb-10">
            <p className="section-kicker">{c.objectivesKicker}</p>
            <h2 className="text-3xl font-bold text-[#103629]">{c.objectivesTitle}</h2>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 border-t border-[#E0D8C8]">
            {objectives.map((obj, idx) => (
              <div
                key={obj.n}
                className={`py-7 border-b border-[#E0D8C8] ${
                  idx % 2 === 1 ? 'md:pl-9 md:border-l' : 'md:pr-9'
                }`}
              >
                <span className="text-sm font-bold text-[#987838] tabular-nums">
                  {String(idx + 1).padStart(2, '0')}
                </span>
                <h3 className="mt-2.5 text-lg font-bold text-[#103629]">{obj.title}</h3>
                <p className="mt-2 text-sm text-[#565B56] leading-[1.7] whitespace-pre-line">{obj.text}</p>
              </div>
            ))}
          </div>

          <div className="mt-10 pt-8 border-t border-[#E0D8C8] flex flex-wrap items-center justify-between gap-4">
            <p className="text-sm text-[#565B56]">{c.closingText}</p>
            <Link
              to="/kepengurusan"
              className="inline-flex items-center gap-2 px-5 py-3 text-sm font-semibold text-white bg-[#174D38] hover:bg-[#103629] rounded-lg editorial-btn min-h-[44px]"
            >
              <span>{c.closingButton}</span>
              <IconCircleArrowRightFilled size={17} className="text-[#D5B778]" />
            </Link>
          </div>
        </div>
      </section>
    </div>
  );
}
