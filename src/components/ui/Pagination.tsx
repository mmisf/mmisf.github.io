import {
  IconCircleChevronLeftFilled,
  IconCircleChevronRightFilled,
} from '@tabler/icons-react';

interface PaginationProps {
  currentPage: number;
  pageSize: number;
  totalItems: number;
  onPageChange: (page: number) => void;
}

export function Pagination({
  currentPage,
  pageSize,
  totalItems,
  onPageChange,
}: PaginationProps) {
  const totalPages = Math.max(1, Math.ceil(totalItems / pageSize));
  if (totalItems <= pageSize) {
    return (
      <div className="px-4 py-3 text-xs text-[#565B56] border-t border-[#E0D8C8] bg-[#FAF8F3] tabular-nums">
        Menampilkan {totalItems} dari {totalItems} data
      </div>
    );
  }

  const start = (currentPage - 1) * pageSize + 1;
  const end = Math.min(currentPage * pageSize, totalItems);

  return (
    <div className="px-4 py-3 border-t border-[#E0D8C8] bg-[#FAF8F3] flex flex-col sm:flex-row sm:items-center justify-between gap-3">
      <p className="text-xs text-[#565B56] tabular-nums">
        Menampilkan <strong className="text-[#292D29]">{start}–{end}</strong> dari{' '}
        <strong className="text-[#292D29]">{totalItems}</strong> data
      </p>
      <div className="flex items-center gap-2">
        <button
          type="button"
          disabled={currentPage <= 1}
          onClick={() => onPageChange(currentPage - 1)}
          aria-label="Halaman sebelumnya"
          className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium rounded-md border border-[#E0D8C8] bg-white text-[#174D38] hover:border-[#174D38] disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer transition-colors"
        >
          <IconCircleChevronLeftFilled size={16} />
          <span>Sebelumnya</span>
        </button>
        <span className="text-xs font-medium text-[#292D29] px-2 tabular-nums">
          {currentPage} / {totalPages}
        </span>
        <button
          type="button"
          disabled={currentPage >= totalPages}
          onClick={() => onPageChange(currentPage + 1)}
          aria-label="Halaman berikutnya"
          className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium rounded-md border border-[#E0D8C8] bg-white text-[#174D38] hover:border-[#174D38] disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer transition-colors"
        >
          <span>Berikutnya</span>
          <IconCircleChevronRightFilled size={16} />
        </button>
      </div>
    </div>
  );
}
