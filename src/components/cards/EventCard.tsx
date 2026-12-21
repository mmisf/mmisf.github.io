import { Link } from 'react-router-dom';
import {
  IconCalendarFilled,
  IconCircleArrowRightFilled,
  IconClockFilled,
  IconMapPinFilled,
} from '@tabler/icons-react';
import { ImageWithFallback } from '@/src/components/common/ImageWithFallback';
import { StatusLabel } from '@/src/components/common/StatusLabel';
import type { Event } from '@/src/types/models';
import { formatDateID, formatTimeRangeID } from '@/src/utils/format';

export function EventCard({ event }: { event: Event }) {
  return (
    <Link
      to={`/kegiatan/${event.slug}`}
      className="group flex flex-col bg-white border border-[#E0D8C8] rounded-xl overflow-hidden editorial-card h-full"
    >
      <div className="aspect-[16/10] overflow-hidden bg-[#EBE5D8]">
        <ImageWithFallback
          src={event.coverImage}
          alt={event.title}
          className="w-full h-full editorial-img"
        />
      </div>
      <div className="p-6 flex-1 flex flex-col justify-between">
        <div>
          <div className="flex items-center justify-between gap-2 text-xs">
            <span className="font-semibold text-[#174D38] truncate">{event.category}</span>
            <StatusLabel status={event.registrationStatus} />
          </div>
          <h3 className="mt-3 text-[19px] font-bold text-[#103629] leading-[1.3] tracking-[-0.015em] group-hover:text-[#174D38] transition-colors line-clamp-2">
            {event.title}
          </h3>
          <p className="mt-2 text-sm text-[#565B56] leading-[1.65] line-clamp-2">
            {event.summary}
          </p>

          <dl className="mt-5 pt-4 border-t border-[#E0D8C8]/70 space-y-2 text-xs text-[#565B56]">
            <div className="flex items-center gap-2.5">
              <IconCalendarFilled size={15} className="text-[#174D38] shrink-0" />
              <dd className="tabular-nums font-medium text-[#292D29]">
                {formatDateID(event.startDate)}
              </dd>
            </div>
            <div className="flex items-center gap-2.5">
              <IconClockFilled size={15} className="text-[#174D38] shrink-0" />
              <dd className="tabular-nums">{formatTimeRangeID(event.startDate, event.endDate)}</dd>
            </div>
            <div className="flex items-start gap-2.5">
              <IconMapPinFilled size={15} className="text-[#987838] shrink-0 mt-0.5" />
              <dd className="line-clamp-1">{event.location}</dd>
            </div>
          </dl>
        </div>

        <div className="mt-5 pt-4 border-t border-[#E0D8C8] flex items-center justify-between text-xs">
          <span className="text-[#565B56] tabular-nums">Kuota {event.capacity} peserta</span>
          <span className="inline-flex items-center gap-1.5 font-semibold text-[#174D38]">
            <span>Detail</span>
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
