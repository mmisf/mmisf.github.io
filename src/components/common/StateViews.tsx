import {
  IconAlertCircleFilled,
  IconInfoCircleFilled,
  IconRefresh,
} from '@tabler/icons-react';
import { activeDataSource } from '@/src/services/firebase/config';

export function LoadingState({ label = 'Memuat data...' }: { label?: string }) {
  return (
    <div className="py-16 px-4 text-center" role="status" aria-live="polite">
      <div className="inline-block w-8 h-8 rounded-full border-2 border-[#E2DACB] border-t-[#174D38] animate-spin mb-3" />
      <p className="text-sm text-[#5A5F5A]">{label}</p>
    </div>
  );
}

export function ErrorState({
  message,
  onRetry,
}: {
  message: string;
  onRetry?: () => void;
}) {
  return (
    <div className="py-12 px-6 max-w-lg mx-auto text-center border border-[#E2DACB] bg-white rounded-xl">
      <IconAlertCircleFilled size={28} className="text-[#9E2A2B] mx-auto mb-3" />
      <h3 className="text-base font-semibold text-[#292D29]">Terjadi kendala</h3>
      <p className="mt-1.5 text-sm text-[#5A5F5A]">{message}</p>
      {onRetry && (
        <button
          type="button"
          onClick={onRetry}
          className="mt-5 inline-flex items-center gap-2 px-4 py-2 text-sm font-medium text-white bg-[#174D38] hover:bg-[#103629] rounded-md transition-colors cursor-pointer"
        >
          <IconRefresh size={16} />
          Muat Ulang
        </button>
      )}
    </div>
  );
}

export function EmptyState({
  title,
  description,
  actionLabel,
  onAction,
}: {
  title: string;
  description: string;
  actionLabel?: string;
  onAction?: () => void;
}) {
  return (
    <div className="py-12 px-6 text-center border border-dashed border-[#D6CEBE] bg-[#FAF8F3] rounded-xl">
      <IconInfoCircleFilled size={26} className="text-[#174D38]/70 mx-auto mb-3" />
      <h3 className="text-base font-semibold text-[#292D29]">{title}</h3>
      <p className="mt-1.5 text-sm text-[#5A5F5A] max-w-md mx-auto">{description}</p>
      {actionLabel && onAction && (
        <button
          type="button"
          onClick={onAction}
          className="mt-5 px-4 py-2 text-sm font-medium text-white bg-[#174D38] hover:bg-[#103629] rounded-md transition-colors cursor-pointer"
        >
          {actionLabel}
        </button>
      )}
    </div>
  );
}

export function PreviewDataNotice({ compact = false }: { compact?: boolean }) {
  if (activeDataSource === 'firebase') {
    return null;
  }
  return (
    <div
      className={`flex items-start gap-2.5 text-[#565B56] border border-[#E0D8C8] bg-[#FAF8F3] rounded-lg ${
        compact ? 'px-3.5 py-2.5 text-xs' : 'px-4 py-3 text-sm'
      }`}
    >
      <IconInfoCircleFilled size={compact ? 16 : 18} className="text-[#9E7E3E] shrink-0 mt-0.5" />
      <p className="leading-relaxed">
        Mode pratinjau pengembangan aktif: sebagian data, nama, jadwal, dan kontak yang bertanda
        contoh belum merupakan data resmi organisasi dan belum terhubung ke Firebase.
      </p>
    </div>
  );
}
