import { useMemo, useState } from 'react';
import {
  IconCheckFilled,
  IconCircleXFilled,
  IconSearchFilled,
  IconTrashFilled,
} from '@tabler/icons-react';
import { ConfirmDialog } from '@/src/components/common/ConfirmDialog';
import { EmptyState, LoadingState, PreviewDataNotice } from '@/src/components/common/StateViews';
import { StatusLabel } from '@/src/components/common/StatusLabel';
import { Pagination } from '@/src/components/ui/Pagination';
import { useDataStore } from '@/src/hooks/useDataStore';
import type { MembershipApplication, MembershipStatus } from '@/src/types/models';
import { formatDateID } from '@/src/utils/format';

const PAGE_SIZE = 5;

export function AdminMembershipsPage() {
  const { applications, loading, dataSource, notify, updateMembershipStatus, deleteMembership } =
    useDataStore();
  const isFirebaseMode = dataSource === 'firebase';
  const [filter, setFilter] = useState<'all' | MembershipStatus>('all');
  const [query, setQuery] = useState('');
  const [page, setPage] = useState(1);

  const [reviewing, setReviewing] = useState<MembershipApplication | null>(null);
  const [notes, setNotes] = useState('');
  const [reviewError, setReviewError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState<MembershipApplication | null>(null);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return applications
      .filter((a) => (filter === 'all' ? true : a.status === filter))
      .filter((a) =>
        q
          ? a.fullName.toLowerCase().includes(q) ||
            a.email.toLowerCase().includes(q) ||
            a.interest.toLowerCase().includes(q)
          : true
      );
  }, [applications, filter, query]);

  const safePage = Math.min(page, Math.max(1, Math.ceil(filtered.length / PAGE_SIZE)));
  const paged = filtered.slice((safePage - 1) * PAGE_SIZE, safePage * PAGE_SIZE);

  function openReview(app: MembershipApplication) {
    setReviewing(app);
    setNotes(app.adminNotes ?? '');
    setReviewError(null);
  }

  async function handleReviewAction(status: MembershipStatus) {
    if (!reviewing) return;
    setReviewError(null);
    try {
      setSaving(true);
      await updateMembershipStatus(reviewing.id, status, notes.trim());
      setReviewing(null);
    } catch (err) {
      setReviewError(err instanceof Error ? err.message : 'Gagal memperbarui status pengajuan.');
    } finally {
      setSaving(false);
    }
  }

  if (loading) return <LoadingState label="Memuat pengajuan keanggotaan..." />;

  return (
    <div className="space-y-6">
      <PreviewDataNotice compact />

      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div className="flex flex-wrap items-center gap-3">
          <div className="relative">
            <IconSearchFilled
              size={16}
              className="text-[#565B56] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none"
            />
            <input
              type="search"
              value={query}
              onChange={(e) => {
                setQuery(e.target.value);
                setPage(1);
              }}
              placeholder="Cari nama atau minat..."
              aria-label="Cari pengajuan anggota"
              className="pl-9 pr-3 py-2 text-sm bg-white border border-[#E0D8C8] rounded-lg w-56 focus:border-[#174D38]"
            />
          </div>
          <div className="flex flex-wrap gap-1.5">
            {(
              [
                { id: 'all', label: 'Semua' },
                { id: 'pending', label: 'Menunggu' },
                { id: 'approved', label: 'Disetujui' },
                { id: 'rejected', label: 'Ditolak' },
              ] as const
            ).map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => {
                  setFilter(tab.id);
                  setPage(1);
                }}
                className={`px-3 py-1.5 text-xs font-medium rounded-lg border cursor-pointer ${
                  filter === tab.id
                    ? 'bg-[#174D38] text-white border-[#174D38]'
                    : 'bg-white text-[#292D29] border-[#E0D8C8]'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>
        </div>
        <p className="text-xs text-[#565B56]">
          Pengajuan baru tidak otomatis menjadi anggota aktif sebelum disetujui pengurus.
        </p>
      </div>

      {filtered.length === 0 ? (
        <EmptyState
          title="Tidak ada pengajuan"
          description="Belum ada formulir minat anggota yang cocok dengan pencarian atau filter."
        />
      ) : (
        <div className="bg-white border border-[#E0D8C8] rounded-xl overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse min-w-[760px]">
              <thead>
                <tr className="border-b border-[#E0D8C8] text-xs font-semibold text-[#565B56] bg-[#FAF8F3]">
                  <th className="py-3.5 px-4">Calon Anggota</th>
                  <th className="py-3.5 px-4">Bidang Minat</th>
                  <th className="py-3.5 px-4">Tanggal</th>
                  <th className="py-3.5 px-4">Status</th>
                  <th className="py-3.5 px-4 text-right">Aksi</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E0D8C8] text-sm">
                {paged.map((app) => (
                  <tr key={app.id} className="hover:bg-[#FAF8F3]/70 transition-colors">
                    <td className="py-3.5 px-4 max-w-xs">
                      <p className="font-semibold text-[#292D29]">{app.fullName}</p>
                      <p className="text-xs text-[#565B56] truncate">
                        {app.email} · {app.phone}
                      </p>
                    </td>
                    <td className="py-3.5 px-4 text-xs text-[#292D29]">{app.interest}</td>
                    <td className="py-3.5 px-4 text-xs text-[#565B56] tabular-nums whitespace-nowrap">
                      {formatDateID(app.createdAt)}
                    </td>
                    <td className="py-3.5 px-4">
                      <StatusLabel status={app.status} />
                    </td>
                    <td className="py-3.5 px-4">
                      <div className="flex items-center justify-end gap-2">
                        <button
                          type="button"
                          onClick={() => openReview(app)}
                          className="px-3 py-1.5 text-xs font-semibold text-[#174D38] bg-[#E9EFEA] hover:bg-[#DAE5DC] rounded-md cursor-pointer"
                        >
                          Tinjau
                        </button>
                        <button
                          type="button"
                          onClick={() => setDeleteTarget(app)}
                          className="p-1.5 text-[#9E2A2B] hover:bg-[#FDF2F2] rounded-md cursor-pointer"
                          aria-label="Hapus pengajuan"
                        >
                          <IconTrashFilled size={15} />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <Pagination
            currentPage={safePage}
            pageSize={PAGE_SIZE}
            totalItems={filtered.length}
            onPageChange={setPage}
          />
        </div>
      )}

      {reviewing && (
        <div
          className="fixed inset-0 z-50 bg-[#103629]/50 flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
        >
          <div className="bg-white border border-[#E0D8C8] rounded-xl w-full max-w-lg p-6 space-y-4">
            <div className="flex items-center justify-between pb-3 border-b border-[#E0D8C8]">
              <h2 className="text-base font-bold text-[#103629]">Tinjau Pengajuan Anggota</h2>
              <button
                type="button"
                onClick={() => setReviewing(null)}
                aria-label="Tutup dialog tinjauan"
                className="p-1 cursor-pointer text-[#565B56] hover:text-[#103629]"
              >
                <IconCircleXFilled size={20} />
              </button>
            </div>
            {reviewError && (
              <p
                role="alert"
                className="text-xs text-[#9E2A2B] bg-[#FDF2F2] border border-[#F2CCCC] rounded-lg px-3.5 py-2.5"
              >
                {reviewError}
              </p>
            )}
            <dl className="text-sm space-y-2.5">
              <div>
                <dt className="text-xs text-[#565B56]">Nama</dt>
                <dd className="font-semibold text-[#292D29]">{reviewing.fullName}</dd>
              </div>
              <div>
                <dt className="text-xs text-[#565B56]">Kontak</dt>
                <dd>
                  {reviewing.phone} · {reviewing.email}
                </dd>
              </div>
              <div>
                <dt className="text-xs text-[#565B56]">Alamat</dt>
                <dd>{reviewing.address}</dd>
              </div>
              <div>
                <dt className="text-xs text-[#565B56]">Bidang Minat</dt>
                <dd>{reviewing.interest}</dd>
              </div>
              <div>
                <dt className="text-xs text-[#565B56]">Motivasi</dt>
                <dd className="text-[#565B56] leading-relaxed">{reviewing.motivation}</dd>
              </div>
            </dl>
            <div>
              <label htmlFor="mem-notes" className="block text-xs font-medium text-[#292D29] mb-1">
                Catatan Internal Pengurus
              </label>
              <textarea
                id="mem-notes"
                rows={3}
                maxLength={1000}
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                placeholder="Tambahkan catatan hasil tinjauan..."
                className="w-full px-3 py-2 text-sm bg-[#FAF8F3] border border-[#E0D8C8] rounded-lg"
              />
            </div>
            <div className="pt-3 border-t border-[#E0D8C8] flex flex-wrap justify-end gap-2">
              <button
                type="button"
                disabled={saving}
                onClick={() => void handleReviewAction('rejected')}
                className="px-4 py-2 text-xs font-semibold text-[#9E2A2B] border border-[#E5B8B8] hover:bg-[#FDF2F2] disabled:opacity-60 rounded-lg cursor-pointer"
              >
                Tolak
              </button>
              <button
                type="button"
                disabled={saving}
                onClick={() => void handleReviewAction('pending')}
                className="px-4 py-2 text-xs font-medium text-[#292D29] bg-[#F5F1E8] hover:bg-[#EAE3D3] disabled:opacity-60 rounded-lg cursor-pointer"
              >
                Simpan Catatan
              </button>
              <button
                type="button"
                disabled={saving}
                onClick={() => void handleReviewAction('approved')}
                className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-white bg-[#174D38] hover:bg-[#103629] disabled:opacity-60 rounded-lg cursor-pointer"
              >
                <IconCheckFilled size={15} />
                {saving ? 'Menyimpan...' : 'Setujui'}
              </button>
            </div>
          </div>
        </div>
      )}

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title="Hapus Pengajuan?"
        description={
          isFirebaseMode
            ? `Pengajuan dari "${deleteTarget?.fullName}" akan dihapus secara permanen.`
            : `Pengajuan dari "${deleteTarget?.fullName}" akan dihapus dari data pratinjau.`
        }
        confirmLabel="Hapus"
        destructive
        onCancel={() => setDeleteTarget(null)}
        onConfirm={async () => {
          if (deleteTarget) {
            try {
              await deleteMembership(deleteTarget.id);
              setDeleteTarget(null);
            } catch (err) {
              notify(err instanceof Error ? err.message : 'Gagal menghapus pengajuan.', 'error');
            }
          }
        }}
      />
    </div>
  );
}
