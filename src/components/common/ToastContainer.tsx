import {
  IconAlertCircleFilled,
  IconCircleCheckFilled,
  IconCircleXFilled,
  IconInfoCircleFilled,
} from '@tabler/icons-react';
import { useDataStore } from '@/src/hooks/useDataStore';

export function ToastContainer() {
  const { toasts, dismissToast } = useDataStore();

  if (toasts.length === 0) return null;

  return (
    <div
      className="print:hidden fixed bottom-5 right-5 z-50 flex flex-col gap-2.5 max-w-sm w-[calc(100vw-2.5rem)]"
      aria-live="polite"
      aria-label="Notifikasi"
    >
      {toasts.map((toast) => {
        const icon =
          toast.type === 'success' ? (
            <IconCircleCheckFilled size={19} className="text-[#174D38] shrink-0" />
          ) : toast.type === 'error' ? (
            <IconAlertCircleFilled size={19} className="text-[#9E2A2B] shrink-0" />
          ) : (
            <IconInfoCircleFilled size={19} className="text-[#987838] shrink-0" />
          );

        return (
          <div
            key={toast.id}
            role="status"
            className="flex items-start gap-3 bg-white border border-[#E0D8C8] text-[#292D29] px-4 py-3.5 rounded-xl shadow-[0_14px_32px_-12px_rgba(16,54,41,0.22)]"
          >
            <div className="mt-0.5">{icon}</div>
            <p className="text-sm leading-snug flex-1">{toast.message}</p>
            <button
              type="button"
              onClick={() => dismissToast(toast.id)}
              className="text-[#565B56] hover:text-[#103629] p-0.5 shrink-0 cursor-pointer transition-colors"
              aria-label="Tutup notifikasi"
            >
              <IconCircleXFilled size={18} />
            </button>
          </div>
        );
      })}
    </div>
  );
}
