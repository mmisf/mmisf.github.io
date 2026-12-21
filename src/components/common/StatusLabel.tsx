import {
  IconArchiveFilled,
  IconCircleCheckFilled,
  IconCircleXFilled,
  IconClockFilled,
  IconInfoCircleFilled,
} from '@tabler/icons-react';

type StatusVariant =
  | 'published'
  | 'draft'
  | 'archived'
  | 'open'
  | 'closed'
  | 'full'
  | 'not_required'
  | 'pending'
  | 'approved'
  | 'rejected'
  | 'confirmed'
  | 'cancelled'
  | 'active'
  | 'planned';

const STATUS_META: Record<
  StatusVariant,
  { label: string; colorClass: string; kind: 'ok' | 'warn' | 'err' | 'muted' }
> = {
  published: { label: 'Diterbitkan', colorClass: 'text-[#174D38]', kind: 'ok' },
  draft: { label: 'Draf', colorClass: 'text-[#876B2F]', kind: 'warn' },
  archived: { label: 'Diarsipkan', colorClass: 'text-[#5A5F5A]', kind: 'muted' },
  open: { label: 'Pendaftaran Dibuka', colorClass: 'text-[#174D38]', kind: 'ok' },
  closed: { label: 'Ditutup', colorClass: 'text-[#5A5F5A]', kind: 'muted' },
  full: { label: 'Kuota Penuh', colorClass: 'text-[#9E2A2B]', kind: 'err' },
  not_required: { label: 'Tanpa Pendaftaran', colorClass: 'text-[#5A5F5A]', kind: 'muted' },
  pending: { label: 'Menunggu Tinjauan', colorClass: 'text-[#876B2F]', kind: 'warn' },
  approved: { label: 'Disetujui', colorClass: 'text-[#174D38]', kind: 'ok' },
  rejected: { label: 'Ditolak', colorClass: 'text-[#9E2A2B]', kind: 'err' },
  confirmed: { label: 'Terkonfirmasi', colorClass: 'text-[#174D38]', kind: 'ok' },
  cancelled: { label: 'Dibatalkan', colorClass: 'text-[#9E2A2B]', kind: 'err' },
  active: { label: 'Periode Aktif', colorClass: 'text-[#174D38]', kind: 'ok' },
  planned: { label: 'Direncanakan', colorClass: 'text-[#876B2F]', kind: 'warn' },
};

export function StatusLabel({ status }: { status: StatusVariant }) {
  const meta = STATUS_META[status];
  const Icon =
    meta.kind === 'ok'
      ? IconCircleCheckFilled
      : meta.kind === 'warn'
        ? IconClockFilled
        : meta.kind === 'err'
          ? IconCircleXFilled
          : status === 'archived'
            ? IconArchiveFilled
            : IconInfoCircleFilled;

  return (
    <span
      className={`inline-flex items-center gap-1.5 text-xs font-medium whitespace-nowrap ${meta.colorClass}`}
    >
      <Icon size={14} className="shrink-0" />
      <span>{meta.label}</span>
    </span>
  );
}
