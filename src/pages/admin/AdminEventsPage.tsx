import React, { useMemo, useState } from 'react';
import {
  IconCheckFilled,
  IconCircleXFilled,
  IconPencilFilled,
  IconPlusFilled,
  IconSearchFilled,
  IconTrashFilled,
  IconUserFilled,
} from '@tabler/icons-react';
import { ImageUploadField } from '@/src/components/admin/ImageUploadField';
import { ConfirmDialog } from '@/src/components/common/ConfirmDialog';
import { EmptyState, LoadingState, PreviewDataNotice } from '@/src/components/common/StateViews';
import { StatusLabel } from '@/src/components/common/StatusLabel';
import { Pagination } from '@/src/components/ui/Pagination';
import { EVENT_CATEGORIES, SITE_CONFIG } from '@/src/config/site';
import { useDataStore } from '@/src/hooks/useDataStore';
import { STORAGE_PATHS } from '@/src/services/firebase';
import type { Event, EventRegistrationStatus } from '@/src/types/models';
import { formatDateID, slugify, normalizeImageUrl } from '@/src/utils/format';

const PAGE_SIZE = 5;

export function AdminEventsPage() {
  const {
    events,
    registrations,
    dataSource,
    loading,
    notify,
    createEvent,
    updateEvent,
    deleteEvent,
    updateRegistrationStatus,
  } = useDataStore();
  const isFirebaseMode = dataSource === 'firebase';

  const [query, setQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<'all' | EventRegistrationStatus>('all');
  const [page, setPage] = useState(1);

  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<Event | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<Event | null>(null);
  const [participantEvent, setParticipantEvent] = useState<Event | null>(null);
  const [formError, setFormError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  const [title, setTitle] = useState('');
  const [category, setCategory] = useState<string>(EVENT_CATEGORIES[0]);
  const [summary, setSummary] = useState('');
  const [description, setDescription] = useState('');
  const [location, setLocation] = useState('');
  const [coverImage, setCoverImage] = useState<string>(SITE_CONFIG.assets.pengajianMalam);
  const [startDate, setStartDate] = useState('2027-02-20T19:00');
  const [endDate, setEndDate] = useState('2027-02-20T21:00');
  const [capacity, setCapacity] = useState(50);
  const [regStatus, setRegStatus] = useState<EventRegistrationStatus>('open');

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return events
      .filter((e) => (statusFilter === 'all' ? true : e.registrationStatus === statusFilter))
      .filter((e) =>
        q
          ? e.title.toLowerCase().includes(q) ||
            e.location.toLowerCase().includes(q) ||
            e.category.toLowerCase().includes(q)
          : true
      );
  }, [events, query, statusFilter]);

  const safePage = Math.min(page, Math.max(1, Math.ceil(filtered.length / PAGE_SIZE)));
  const paged = filtered.slice((safePage - 1) * PAGE_SIZE, safePage * PAGE_SIZE);

  function openNew() {
    setEditing(null);
    setTitle('');
    setCategory(EVENT_CATEGORIES[0]);
    setSummary('');
    setDescription('');
    setLocation('Sorowajan, Bantul');
    setCoverImage(SITE_CONFIG.assets.pengajianMalam);
    setStartDate('2027-02-20T19:00');
    setEndDate('2027-02-20T21:00');
    setCapacity(50);
    setRegStatus('open');
    setFormError(null);
    setModalOpen(true);
  }

  function openEdit(evt: Event) {
    setEditing(evt);
    setTitle(evt.title);
    setCategory(evt.category);
    setSummary(evt.summary);
    setDescription(evt.description);
    setLocation(evt.location);
    setCoverImage(evt.coverImage);
    setStartDate(evt.startDate.slice(0, 16));
    setEndDate(evt.endDate.slice(0, 16));
    setCapacity(evt.capacity);
    setRegStatus(evt.registrationStatus);
    setFormError(null);
    setModalOpen(true);
  }

  async function handleSave(e: React.FormEvent) {
    e.preventDefault();
    setFormError(null);

    if (title.trim().length < 4) {
      setFormError('Nama kegiatan minimal 4 karakter.');
      return;
    }
    if (location.trim().length < 3) {
      setFormError('Lokasi kegiatan wajib diisi.');
      return;
    }
    if (new Date(endDate).getTime() <= new Date(startDate).getTime()) {
      setFormError('Waktu selesai harus lebih akhir dari waktu mulai.');
      return;
    }
    if (Number(capacity) < 1) {
      setFormError('Kuota peserta minimal 1.');
      return;
    }
    if (summary.trim().length < 10) {
      setFormError('Ringkasan kegiatan minimal 10 karakter.');
      return;
    }
    const normalizedCover = normalizeImageUrl(coverImage);
    if (normalizedCover && !/^(https?:\/\/|\/)/i.test(normalizedCover)) {
      setFormError('URL gambar sampul harus diawali dengan https://, http://, atau /.');
      return;
    }

    const payload = {
      title: title.trim(),
      slug: slugify(title) || `kegiatan-${Date.now()}`,
      category,
      summary: summary.trim(),
      description: description.trim() || summary.trim(),
      location: location.trim(),
      startDate: new Date(startDate).toISOString(),
      endDate: new Date(endDate).toISOString(),
      capacity: Math.max(1, Number(capacity) || 1),
      registrationStatus: regStatus,
      coverImage: normalizeImageUrl(coverImage) || SITE_CONFIG.assets.pengajianMalam,
      status: editing?.status ?? 'published',
    };

    setSaving(true);
    try {
      if (editing) {
        await updateEvent(editing.id, payload);
      } else {
        await createEvent(payload);
      }
      setModalOpen(false);
    } catch (err) {
      setFormError(
        err instanceof Error
          ? err.message
          : 'Gagal menyimpan kegiatan. Periksa koneksi atau izin akses Anda.'
      );
    } finally {
      setSaving(false);
    }
  }

  const participants = participantEvent
    ? registrations.filter((r) => r.eventId === participantEvent.id)
    : [];

  if (loading) return <LoadingState label="Memuat daftar kegiatan..." />;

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
              placeholder="Cari kegiatan..."
              aria-label="Cari kegiatan"
              className="pl-9 pr-3 py-2 text-sm bg-white border border-[#E0D8C8] rounded-lg w-56 focus:border-[#174D38]"
            />
          </div>
          <select
            value={statusFilter}
            onChange={(e) => {
              setStatusFilter(e.target.value as 'all' | EventRegistrationStatus);
              setPage(1);
            }}
            aria-label="Filter status pendaftaran kegiatan"
            className="px-3 py-2 text-sm bg-white border border-[#E0D8C8] rounded-lg focus:border-[#174D38]"
          >
            <option value="all">Semua Status</option>
            <option value="open">Dibuka</option>
            <option value="closed">Ditutup</option>
            <option value="full">Penuh</option>
            <option value="not_required">Tanpa Pendaftaran</option>
          </select>
        </div>

        <button
          type="button"
          onClick={openNew}
          className="inline-flex items-center justify-center gap-2 px-4 py-2 text-sm font-semibold text-white bg-[#174D38] hover:bg-[#103629] rounded-lg editorial-btn whitespace-nowrap cursor-pointer"
        >
          <IconPlusFilled size={17} />
          Tambah Kegiatan
        </button>
      </div>

      {filtered.length === 0 ? (
        <EmptyState
          title="Belum ada kegiatan"
          description="Tidak ditemukan kegiatan sesuai pencarian atau filter."
          actionLabel="Tambah Kegiatan"
          onAction={openNew}
        />
      ) : (
        <div className="bg-white border border-[#E0D8C8] rounded-xl overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse min-w-[780px]">
              <thead>
                <tr className="border-b border-[#E0D8C8] text-xs font-semibold text-[#565B56] bg-[#FAF8F3]">
                  <th className="py-3.5 px-4">Kegiatan</th>
                  <th className="py-3.5 px-4">Tanggal</th>
                  <th className="py-3.5 px-4">Pendaftaran</th>
                  <th className="py-3.5 px-4 text-right">Peserta / Kuota</th>
                  <th className="py-3.5 px-4 text-right">Aksi</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E0D8C8] text-sm">
                {paged.map((evt) => {
                  const count = registrations.filter((r) => r.eventId === evt.id).length;
                  return (
                    <tr key={evt.id} className="hover:bg-[#FAF8F3]/70 transition-colors">
                      <td className="py-3.5 px-4 max-w-xs">
                        <p className="font-semibold text-[#292D29] truncate">{evt.title}</p>
                        <p className="text-xs text-[#565B56] truncate mt-0.5">{evt.location}</p>
                      </td>
                      <td className="py-3.5 px-4 text-xs text-[#565B56] whitespace-nowrap tabular-nums">
                        {formatDateID(evt.startDate)}
                      </td>
                      <td className="py-3.5 px-4">
                        <StatusLabel status={evt.registrationStatus} />
                      </td>
                      <td className="py-3.5 px-4 text-xs text-right tabular-nums text-[#292D29]">
                        {count} / {evt.capacity}
                      </td>
                      <td className="py-3.5 px-4">
                        <div className="flex items-center justify-end gap-1.5">
                          <button
                            type="button"
                            onClick={() => setParticipantEvent(evt)}
                            title="Lihat Peserta"
                            aria-label="Lihat daftar peserta"
                            className="inline-flex items-center gap-1 px-2.5 py-1 text-xs font-medium text-[#174D38] hover:bg-[#E9EFEA] rounded cursor-pointer"
                          >
                            <IconUserFilled size={15} />
                            Peserta
                          </button>
                          <button
                            type="button"
                            onClick={() => openEdit(evt)}
                            title="Sunting"
                            aria-label="Sunting kegiatan"
                            className="p-1.5 text-[#292D29] hover:bg-[#F5F1E8] rounded cursor-pointer"
                          >
                            <IconPencilFilled size={16} />
                          </button>
                          <button
                            type="button"
                            onClick={() => setDeleteTarget(evt)}
                            title="Hapus"
                            aria-label="Hapus kegiatan"
                            className="p-1.5 text-[#9E2A2B] hover:bg-[#FDF2F2] rounded cursor-pointer"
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

      {modalOpen && (
        <div
          className="fixed inset-0 z-50 bg-[#103629]/50 flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
        >
          <form
            onSubmit={handleSave}
            noValidate
            className="bg-white border border-[#E0D8C8] rounded-xl w-full max-w-2xl max-h-[90vh] overflow-y-auto p-6 space-y-4"
          >
            <div className="flex items-center justify-between pb-3 border-b border-[#E0D8C8]">
              <h2 className="text-lg font-bold text-[#103629]">
                {editing ? 'Sunting Kegiatan' : 'Tambah Kegiatan Baru'}
              </h2>
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                className="p-1 text-[#565B56] cursor-pointer"
                aria-label="Tutup form"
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
              <label className="block text-xs font-medium text-[#292D29] mb-1">Nama Kegiatan *</label>
              <input
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                className="w-full px-3 py-2 text-sm bg-[#FAF8F3] border border-[#E0D8C8] rounded-lg"
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-medium text-[#292D29] mb-1">Kategori</label>
                <select
                  value={category}
                  onChange={(e) => setCategory(e.target.value)}
                  className="w-full px-3 py-2 text-sm bg-[#FAF8F3] border border-[#E0D8C8] rounded-lg"
                >
                  {EVENT_CATEGORIES.map((c) => (
                    <option key={c} value={c}>
                      {c}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-xs font-medium text-[#292D29] mb-1">Status Pendaftaran</label>
                <select
                  value={regStatus}
                  onChange={(e) => setRegStatus(e.target.value as EventRegistrationStatus)}
                  className="w-full px-3 py-2 text-sm bg-[#FAF8F3] border border-[#E0D8C8] rounded-lg"
                >
                  <option value="open">Dibuka</option>
                  <option value="closed">Ditutup</option>
                  <option value="full">Penuh</option>
                  <option value="not_required">Tanpa Pendaftaran</option>
                </select>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <div>
                <label className="block text-xs font-medium text-[#292D29] mb-1">Mulai</label>
                <input
                  type="datetime-local"
                  value={startDate}
                  onChange={(e) => setStartDate(e.target.value)}
                  className="w-full px-3 py-2 text-sm bg-[#FAF8F3] border border-[#E0D8C8] rounded-lg"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-[#292D29] mb-1">Selesai</label>
                <input
                  type="datetime-local"
                  value={endDate}
                  onChange={(e) => setEndDate(e.target.value)}
                  className="w-full px-3 py-2 text-sm bg-[#FAF8F3] border border-[#E0D8C8] rounded-lg"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-[#292D29] mb-1">Kuota</label>
                <input
                  type="number"
                  min={1}
                  value={capacity}
                  onChange={(e) => setCapacity(Number(e.target.value))}
                  className="w-full px-3 py-2 text-sm bg-[#FAF8F3] border border-[#E0D8C8] rounded-lg tabular-nums"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-medium text-[#292D29] mb-1">Lokasi *</label>
              <input
                value={location}
                onChange={(e) => setLocation(e.target.value)}
                className="w-full px-3 py-2 text-sm bg-[#FAF8F3] border border-[#E0D8C8] rounded-lg"
              />
            </div>

            <ImageUploadField
              label="Gambar Sampul"
              value={coverImage}
              onChange={setCoverImage}
              folder={STORAGE_PATHS.events}
              isFirebaseMode={isFirebaseMode}
            />

            <div>
              <label className="block text-xs font-medium text-[#292D29] mb-1">Ringkasan *</label>
              <textarea
                rows={2}
                value={summary}
                onChange={(e) => setSummary(e.target.value)}
                className="w-full px-3 py-2 text-sm bg-[#FAF8F3] border border-[#E0D8C8] rounded-lg"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-[#292D29] mb-1">Deskripsi Lengkap</label>
              <textarea
                rows={4}
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                className="w-full px-3 py-2 text-sm bg-[#FAF8F3] border border-[#E0D8C8] rounded-lg"
              />
            </div>

            <div className="pt-3 border-t border-[#E0D8C8] flex justify-end gap-3">
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                className="px-4 py-2 text-sm font-medium bg-[#F5F1E8] text-[#292D29] rounded-lg cursor-pointer"
              >
                Batal
              </button>
              <button
                type="submit"
                disabled={saving}
                className="px-5 py-2 text-sm font-semibold bg-[#174D38] hover:bg-[#103629] text-white rounded-lg disabled:opacity-50 cursor-pointer"
              >
                {saving ? 'Menyimpan...' : 'Simpan Kegiatan'}
              </button>
            </div>
          </form>
        </div>
      )}

      {participantEvent && (
        <div
          className="fixed inset-0 z-50 bg-[#103629]/50 flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
        >
          <div className="bg-white border border-[#E0D8C8] rounded-xl w-full max-w-2xl max-h-[85vh] flex flex-col overflow-hidden">
            <div className="px-6 py-4 border-b border-[#E0D8C8] flex items-center justify-between">
              <div className="min-w-0">
                <h2 className="text-base font-bold text-[#103629] truncate">
                  Daftar Peserta: {participantEvent.title}
                </h2>
                <p className="text-xs text-[#565B56] tabular-nums">
                  {participants.length} terdaftar / {participantEvent.capacity} kuota
                </p>
              </div>
              <button
                type="button"
                onClick={() => setParticipantEvent(null)}
                className="p-1 text-[#565B56] cursor-pointer"
                aria-label="Tutup daftar peserta"
              >
                <IconCircleXFilled size={22} />
              </button>
            </div>
            <div className="overflow-y-auto divide-y divide-[#E0D8C8]">
              {participants.length === 0 ? (
                <p className="p-6 text-sm text-[#565B56]">Belum ada peserta mendaftar.</p>
              ) : (
                participants.map((p) => (
                  <div key={p.id} className="px-6 py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                    <div className="min-w-0">
                      <p className="text-sm font-medium text-[#292D29]">{p.fullName}</p>
                      <p className="text-xs text-[#565B56]">
                        {p.phone} · {p.email}
                      </p>
                      {p.note && <p className="text-xs text-[#565B56] mt-0.5 italic">Catatan: {p.note}</p>}
                    </div>
                    <div className="flex items-center gap-2 shrink-0">
                      <StatusLabel status={p.registrationStatus} />
                      {p.registrationStatus !== 'confirmed' && (
                        <button
                          type="button"
                          onClick={() => void updateRegistrationStatus(p.id, 'confirmed')}
                          className="p-1.5 text-[#174D38] hover:bg-[#E9EFEA] rounded cursor-pointer"
                          title="Konfirmasi peserta"
                        >
                          <IconCheckFilled size={16} />
                        </button>
                      )}
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      )}

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title="Hapus Kegiatan?"
        description={
          isFirebaseMode
            ? `Kegiatan "${deleteTarget?.title}" akan dihapus secara permanen dari Cloud Firestore.`
            : `Kegiatan "${deleteTarget?.title}" beserta data pesertanya akan dihapus dari mode pratinjau.`
        }
        confirmLabel="Hapus"
        destructive
        onCancel={() => setDeleteTarget(null)}
        onConfirm={async () => {
          if (deleteTarget) {
            try {
              await deleteEvent(deleteTarget.id);
              setDeleteTarget(null);
            } catch (err) {
              notify(err instanceof Error ? err.message : 'Gagal menghapus kegiatan.', 'error');
            }
          }
        }}
      />
    </div>
  );
}
