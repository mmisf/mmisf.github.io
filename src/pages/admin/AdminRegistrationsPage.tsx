import React, { useMemo, useState } from 'react';
import {
  IconCheckFilled,
  IconCircleXFilled,
  IconPlusFilled,
  IconSearchFilled,
  IconTrashFilled,
} from '@tabler/icons-react';
import { ConfirmDialog } from '@/src/components/common/ConfirmDialog';
import { EmptyState, LoadingState, PreviewDataNotice } from '@/src/components/common/StateViews';
import { StatusLabel } from '@/src/components/common/StatusLabel';
import { Pagination } from '@/src/components/ui/Pagination';
import { useDataStore } from '@/src/hooks/useDataStore';
import type { EventRegistration, ParticipantStatus } from '@/src/types/models';
import { formatDateTimeID, isValidEmail, isValidPhone } from '@/src/utils/format';

const PAGE_SIZE = 6;

export function AdminRegistrationsPage() {
  const {
    registrations,
    events,
    dataSource,
    loading,
    notify,
    registerForEvent,
    updateRegistrationStatus,
    deleteRegistration,
  } = useDataStore();
  const isFirebaseMode = dataSource === 'firebase';

  const [query, setQuery] = useState('');
  const [eventFilter, setEventFilter] = useState('all');
  const [statusFilter, setStatusFilter] = useState<'all' | ParticipantStatus>('all');
  const [page, setPage] = useState(1);

  const [modalOpen, setModalOpen] = useState(false);
  const [formEventId, setFormEventId] = useState('');
  const [fullName, setFullName] = useState('');
  const [phone, setPhone] = useState('');
  const [email, setEmail] = useState('');
  const [note, setNote] = useState('');
  const [formStatus, setFormStatus] = useState<ParticipantStatus>('confirmed');
  const [formError, setFormError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  const [deleteTarget, setDeleteTarget] = useState<EventRegistration | null>(null);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return registrations
      .filter((r) => (eventFilter === 'all' ? true : r.eventId === eventFilter))
      .filter((r) => (statusFilter === 'all' ? true : r.registrationStatus === statusFilter))
      .filter((r) => {
        if (!q) return true;
        const evt = events.find((e) => e.id === r.eventId);
        return (
          r.fullName.toLowerCase().includes(q) ||
          r.email.toLowerCase().includes(q) ||
          r.phone.toLowerCase().includes(q) ||
          (evt?.title.toLowerCase().includes(q) ?? false)
        );
      });
  }, [registrations, events, query, eventFilter, statusFilter]);

  const safePage = Math.min(page, Math.max(1, Math.ceil(filtered.length / PAGE_SIZE)));
  const paged = filtered.slice((safePage - 1) * PAGE_SIZE, safePage * PAGE_SIZE);

  function openNew() {
    setFormEventId(events[0]?.id ?? '');
    setFullName('');
    setPhone('');
    setEmail('');
    setNote('');
    setFormStatus('confirmed');
    setFormError(null);
    setModalOpen(true);
  }

  async function handleSave(e: React.FormEvent) {
    e.preventDefault();
    setFormError(null);
    if (!formEventId) {
      setFormError('Pilih kegiatan tujuan terlebih dahulu.');
      return;
    }
    if (fullName.trim().length < 3) {
      setFormError('Nama lengkap minimal 3 karakter.');
      return;
    }
    if (!isValidPhone(phone)) {
      setFormError('Masukkan nomor telepon yang valid (9–15 digit).');
      return;
    }
    if (!isValidEmail(email)) {
      setFormError('Masukkan alamat email yang valid.');
      return;
    }
    try {
      setSaving(true);
      await registerForEvent({
        eventId: formEventId,
        fullName: fullName.trim(),
        phone: phone.trim(),
        email: email.trim(),
        note: note.trim(),
        registrationStatus: formStatus,
      });
      setModalOpen(false);
    } catch (err) {
      setFormError(err instanceof Error ? err.message : 'Gagal menyimpan data pendaftaran.');
    } finally {
      setSaving(false);
    }
  }

  if (loading) return <LoadingState label="Memuat data pendaftaran..." />;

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
              placeholder="Cari peserta atau kegiatan..."
              aria-label="Cari pendaftaran"
              className="pl-9 pr-3 py-2 text-sm bg-white border border-[#E0D8C8] rounded-lg w-60 focus:border-[#174D38]"
            />
          </div>
          <select
            value={eventFilter}
            onChange={(e) => {
              setEventFilter(e.target.value);
              setPage(1);
            }}
            aria-label="Filter kegiatan"
            className="px-3 py-2 text-sm bg-white border border-[#E0D8C8] rounded-lg max-w-[240px] focus:border-[#174D38]"
          >
            <option value="all">Semua Kegiatan</option>
            {events.map((ev) => (
              <option key={ev.id} value={ev.id}>
                {ev.title}
              </option>
            ))}
          </select>
          <select
            value={statusFilter}
            onChange={(e) => {
              setStatusFilter(e.target.value as 'all' | ParticipantStatus);
              setPage(1);
            }}
            aria-label="Filter status pendaftaran"
            className="px-3 py-2 text-sm bg-white border border-[#E0D8C8] rounded-lg focus:border-[#174D38]"
          >
            <option value="all">Semua Status</option>
            <option value="confirmed">Terkonfirmasi</option>
            <option value="pending">Menunggu</option>
            <option value="cancelled">Dibatalkan</option>
          </select>
        </div>

        <button
          type="button"
          onClick={openNew}
          className="inline-flex items-center justify-center gap-2 px-4 py-2 text-sm font-semibold text-white bg-[#174D38] hover:bg-[#103629] rounded-lg editorial-btn whitespace-nowrap shrink-0 cursor-pointer"
        >
          <IconPlusFilled size={16} />
          Tambah Peserta
        </button>
      </div>

      {filtered.length === 0 ? (
        <EmptyState
          title="Pendaftaran tidak ditemukan"
          description="Belum ada data pendaftaran yang sesuai dengan pencarian atau filter."
          actionLabel="Tambah Peserta Manual"
          onAction={openNew}
        />
      ) : (
        <div className="bg-white border border-[#E0D8C8] rounded-xl overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse min-w-[820px]">
              <thead>
                <tr className="border-b border-[#E0D8C8] text-xs font-semibold text-[#565B56] bg-[#FAF8F3]">
                  <th className="py-3.5 px-4">Peserta</th>
                  <th className="py-3.5 px-4">Kegiatan</th>
                  <th className="py-3.5 px-4">Waktu Daftar</th>
                  <th className="py-3.5 px-4">Status</th>
                  <th className="py-3.5 px-4 text-right">Aksi</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E0D8C8] text-sm">
                {paged.map((reg) => {
                  const evt = events.find((e) => e.id === reg.eventId);
                  return (
                    <tr key={reg.id} className="hover:bg-[#FAF8F3]/70 transition-colors">
                      <td className="py-3.5 px-4 max-w-[240px]">
                        <p className="font-semibold text-[#292D29] truncate">{reg.fullName}</p>
                        <p className="text-xs text-[#565B56] truncate mt-0.5">
                          {reg.phone} · {reg.email}
                        </p>
                      </td>
                      <td className="py-3.5 px-4 max-w-[250px]">
                        <p className="text-xs font-medium text-[#103629] truncate">
                          {evt?.title ?? '[Kegiatan tidak ditemukan]'}
                        </p>
                        {reg.note && (
                          <p className="text-[11px] text-[#565B56] truncate mt-0.5">
                            Catatan: {reg.note}
                          </p>
                        )}
                      </td>
                      <td className="py-3.5 px-4 text-xs text-[#565B56] whitespace-nowrap tabular-nums">
                        {formatDateTimeID(reg.createdAt)}
                      </td>
                      <td className="py-3.5 px-4">
                        <StatusLabel status={reg.registrationStatus} />
                      </td>
                      <td className="py-3.5 px-4">
                        <div className="flex items-center justify-end gap-1.5">
                          {reg.registrationStatus !== 'confirmed' && (
                            <button
                              type="button"
                              onClick={() => void updateRegistrationStatus(reg.id, 'confirmed')}
                              title="Konfirmasi peserta"
                              aria-label="Konfirmasi peserta"
                              className="p-1.5 text-[#174D38] hover:bg-[#E9EFEA] rounded-md cursor-pointer"
                            >
                              <IconCheckFilled size={16} />
                            </button>
                          )}
                          {reg.registrationStatus !== 'cancelled' && (
                            <button
                              type="button"
                              onClick={() => void updateRegistrationStatus(reg.id, 'cancelled')}
                              title="Batalkan pendaftaran"
                              aria-label="Batalkan pendaftaran"
                              className="p-1.5 text-[#987838] hover:bg-[#F5F1E8] rounded-md cursor-pointer"
                            >
                              <IconCircleXFilled size={16} />
                            </button>
                          )}
                          <button
                            type="button"
                            onClick={() => setDeleteTarget(reg)}
                            title="Hapus"
                            aria-label="Hapus pendaftaran"
                            className="p-1.5 text-[#9E2A2B] hover:bg-[#FDF2F2] rounded-md cursor-pointer"
                          >
                            <IconTrashFilled size={16} />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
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

      {/* Create Modal */}
      {modalOpen && (
        <div
          className="fixed inset-0 z-50 bg-[#103629]/50 flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
        >
          <form
            onSubmit={handleSave}
            noValidate
            className="bg-white border border-[#E0D8C8] rounded-xl w-full max-w-lg p-6 space-y-4"
          >
            <div className="flex items-center justify-between pb-3 border-b border-[#E0D8C8]">
              <h2 className="text-lg font-bold text-[#103629]">Tambah Peserta Manual</h2>
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                aria-label="Tutup form"
                className="text-[#565B56] hover:text-[#103629] cursor-pointer"
              >
                <IconCircleXFilled size={22} />
              </button>
            </div>

            {formError && (
              <p
                role="alert"
                className="text-xs text-[#9E2A2B] bg-[#FDF2F2] border border-[#F2CCCC] rounded-lg px-3.5 py-2.5"
              >
                {formError}
              </p>
            )}

            <div>
              <label htmlFor="mr-evt" className="block text-xs font-medium text-[#292D29] mb-1">
                Kegiatan *
              </label>
              <select
                id="mr-evt"
                value={formEventId}
                onChange={(e) => setFormEventId(e.target.value)}
                className="w-full px-3 py-2 text-sm bg-[#FAF8F3] border border-[#E0D8C8] rounded-lg"
              >
                {events.map((ev) => (
                  <option key={ev.id} value={ev.id}>
                    {ev.title}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label htmlFor="mr-name" className="block text-xs font-medium text-[#292D29] mb-1">
                Nama Lengkap *
              </label>
              <input
                id="mr-name"
                maxLength={120}
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                className="w-full px-3 py-2 text-sm bg-[#FAF8F3] border border-[#E0D8C8] rounded-lg"
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label htmlFor="mr-phone" className="block text-xs font-medium text-[#292D29] mb-1">
                  Telepon / WhatsApp *
                </label>
                <input
                  id="mr-phone"
                  maxLength={25}
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  className="w-full px-3 py-2 text-sm bg-[#FAF8F3] border border-[#E0D8C8] rounded-lg"
                />
              </div>
              <div>
                <label htmlFor="mr-email" className="block text-xs font-medium text-[#292D29] mb-1">
                  Email *
                </label>
                <input
                  id="mr-email"
                  type="email"
                  maxLength={254}
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="w-full px-3 py-2 text-sm bg-[#FAF8F3] border border-[#E0D8C8] rounded-lg"
                />
              </div>
            </div>

            <div>
              <label htmlFor="mr-status" className="block text-xs font-medium text-[#292D29] mb-1">
                Status Pendaftaran
              </label>
              <select
                id="mr-status"
                value={formStatus}
                onChange={(e) => setFormStatus(e.target.value as ParticipantStatus)}
                className="w-full px-3 py-2 text-sm bg-[#FAF8F3] border border-[#E0D8C8] rounded-lg"
              >
                <option value="confirmed">Terkonfirmasi</option>
                <option value="pending">Menunggu</option>
                <option value="cancelled">Dibatalkan</option>
              </select>
            </div>

            <div>
              <label htmlFor="mr-note" className="block text-xs font-medium text-[#292D29] mb-1">
                Catatan (opsional)
              </label>
              <textarea
                id="mr-note"
                rows={2}
                maxLength={500}
                value={note}
                onChange={(e) => setNote(e.target.value)}
                className="w-full px-3 py-2 text-sm bg-[#FAF8F3] border border-[#E0D8C8] rounded-lg"
              />
            </div>

            <div className="pt-3 border-t border-[#E0D8C8] flex justify-end gap-3">
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                className="px-4 py-2 text-sm bg-[#F5F1E8] text-[#292D29] rounded-lg cursor-pointer"
              >
                Batal
              </button>
              <button
                type="submit"
                disabled={saving}
                className="px-5 py-2 text-sm font-semibold bg-[#174D38] text-white rounded-lg disabled:opacity-60 cursor-pointer"
              >
                {saving ? 'Menyimpan...' : 'Simpan Peserta'}
              </button>
            </div>
          </form>
        </div>
      )}

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title="Hapus Pendaftaran?"
        description={
          isFirebaseMode
            ? `Data pendaftaran milik "${deleteTarget?.fullName}" akan dihapus secara permanen.`
            : `Data pendaftaran milik "${deleteTarget?.fullName}" akan dihapus dari repositori pratinjau.`
        }
        confirmLabel="Hapus"
        destructive
        onCancel={() => setDeleteTarget(null)}
        onConfirm={async () => {
          if (deleteTarget) {
            try {
              await deleteRegistration(deleteTarget.id);
              setDeleteTarget(null);
            } catch (err) {
              notify(err instanceof Error ? err.message : 'Gagal menghapus pendaftaran.', 'error');
            }
          }
        }}
      />
    </div>
  );
}
