import React, { useState } from 'react';
import { IconCheckFilled, IconCircleXFilled, IconPlusFilled, IconTrashFilled } from '@tabler/icons-react';
import { ConfirmDialog } from '@/src/components/common/ConfirmDialog';
import { EmptyState, LoadingState, PreviewDataNotice } from '@/src/components/common/StateViews';
import { StatusLabel } from '@/src/components/common/StatusLabel';
import { useDataStore } from '@/src/hooks/useDataStore';
import type { Announcement, PublicationStatus } from '@/src/types/models';
import { formatDateID } from '@/src/utils/format';

export function AdminAnnouncementsPage() {
  const {
    announcements,
    loading,
    notify,
    createAnnouncement,
    updateAnnouncement,
    deleteAnnouncement,
  } = useDataStore();
  const [modalOpen, setModalOpen] = useState(false);
  const [title, setTitle] = useState('');
  const [content, setContent] = useState('');
  const [status, setStatus] = useState<PublicationStatus>('draft');
  const [formError, setFormError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [publishingId, setPublishingId] = useState<string | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<Announcement | null>(null);

  function openNew() {
    setTitle('');
    setContent('');
    setStatus('draft');
    setFormError(null);
    setModalOpen(true);
  }

  async function handleSave(e: React.FormEvent) {
    e.preventDefault();
    setFormError(null);
    if (title.trim().length < 3) {
      setFormError('Judul pengumuman minimal 3 karakter.');
      return;
    }
    if (content.trim().length < 5) {
      setFormError('Isi pengumuman minimal 5 karakter.');
      return;
    }
    try {
      setSaving(true);
      await createAnnouncement({
        title: title.trim(),
        content: content.trim(),
        status,
        publishedAt: status === 'published' ? new Date().toISOString() : null,
      });
      setTitle('');
      setContent('');
      setStatus('draft');
      setModalOpen(false);
    } catch (err) {
      setFormError(err instanceof Error ? err.message : 'Gagal menyimpan pengumuman.');
    } finally {
      setSaving(false);
    }
  }

  async function handlePublish(id: string) {
    try {
      setPublishingId(id);
      await updateAnnouncement(id, {
        status: 'published',
        publishedAt: new Date().toISOString(),
      });
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Gagal menerbitkan pengumuman.', 'error');
    } finally {
      setPublishingId(null);
    }
  }

  if (loading) return <LoadingState label="Memuat daftar pengumuman..." />;

  return (
    <div className="space-y-6">
      <PreviewDataNotice compact />

      <div className="flex flex-wrap items-center justify-between gap-4">
        <p className="text-sm text-[#5A5F5A]">
          Pengumuman berstatus diterbitkan akan ditampilkan pada pita informasi di halaman utama.
        </p>
        <button
          type="button"
          onClick={openNew}
          className="inline-flex items-center gap-1.5 px-4 py-2 text-sm font-semibold bg-[#174D38] hover:bg-[#103629] text-white rounded-md whitespace-nowrap cursor-pointer"
        >
          <IconPlusFilled size={16} />
          Buat Pengumuman
        </button>
      </div>

      {announcements.length === 0 ? (
        <EmptyState
          title="Belum ada pengumuman"
          description="Tambahkan pengumuman internal atau informasi publik untuk ditampilkan di beranda."
          actionLabel="Buat Pengumuman"
          onAction={openNew}
        />
      ) : (
        <div className="bg-white border border-[#E2DACB] rounded-xl divide-y divide-[#E2DACB]">
          {announcements.map((ann) => (
            <div
              key={ann.id}
              className="p-5 flex flex-col sm:flex-row sm:items-start justify-between gap-4"
            >
              <div className="space-y-1.5 min-w-0">
                <div className="flex flex-wrap items-center gap-3">
                  <h3 className="text-sm font-semibold text-[#292D29]">{ann.title}</h3>
                  <StatusLabel status={ann.status} />
                </div>
                <p className="text-sm text-[#5A5F5A] leading-relaxed">{ann.content}</p>
                <p className="text-xs text-[#5A5F5A]">{formatDateID(ann.publishedAt)}</p>
              </div>
              <div className="flex items-center gap-1.5 shrink-0">
                {ann.status !== 'published' && (
                  <button
                    type="button"
                    disabled={publishingId === ann.id}
                    onClick={() => void handlePublish(ann.id)}
                    className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium text-[#174D38] bg-[#F5F1E8] hover:bg-[#EAE3D3] disabled:opacity-60 rounded cursor-pointer"
                  >
                    <IconCheckFilled size={14} />
                    {publishingId === ann.id ? 'Menerbitkan...' : 'Terbitkan'}
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => setDeleteTarget(ann)}
                  className="p-1.5 text-[#9E2A2B] hover:bg-[#FDF2F2] rounded cursor-pointer"
                  aria-label="Hapus pengumuman"
                >
                  <IconTrashFilled size={15} />
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      {modalOpen && (
        <div
          className="fixed inset-0 z-50 bg-[#103629]/50 flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="ann-modal-title"
        >
          <form
            onSubmit={handleSave}
            noValidate
            className="bg-white border border-[#E2DACB] rounded-xl w-full max-w-md p-6 space-y-4"
          >
            <div className="flex items-center justify-between pb-2 border-b border-[#E2DACB]">
              <h2 id="ann-modal-title" className="text-base font-bold text-[#103629]">
                Buat Pengumuman
              </h2>
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                aria-label="Tutup form"
                className="p-1 text-[#565B56] hover:text-[#103629] cursor-pointer"
              >
                <IconCircleXFilled size={20} />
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
              <label htmlFor="ann-title" className="block text-xs font-medium mb-1">
                Judul *
              </label>
              <input
                id="ann-title"
                required
                maxLength={200}
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                className="w-full px-3 py-2 text-sm bg-[#FAF8F3] border border-[#E2DACB] rounded-md"
              />
            </div>
            <div>
              <label htmlFor="ann-content" className="block text-xs font-medium mb-1">
                Isi Pengumuman *
              </label>
              <textarea
                id="ann-content"
                rows={3}
                required
                maxLength={5000}
                value={content}
                onChange={(e) => setContent(e.target.value)}
                className="w-full px-3 py-2 text-sm bg-[#FAF8F3] border border-[#E2DACB] rounded-md"
              />
            </div>
            <div>
              <label htmlFor="ann-status" className="block text-xs font-medium mb-1">
                Status
              </label>
              <select
                id="ann-status"
                value={status}
                onChange={(e) => setStatus(e.target.value as PublicationStatus)}
                className="w-full px-3 py-2 text-sm bg-[#FAF8F3] border border-[#E2DACB] rounded-md"
              >
                <option value="draft">Draf</option>
                <option value="published">Diterbitkan</option>
                <option value="archived">Diarsipkan</option>
              </select>
            </div>
            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                className="px-4 py-2 text-sm bg-[#F5F1E8] rounded-md cursor-pointer"
              >
                Batal
              </button>
              <button
                type="submit"
                disabled={saving}
                className="px-4 py-2 text-sm font-semibold bg-[#174D38] text-white rounded-md disabled:opacity-60 cursor-pointer"
              >
                {saving ? 'Menyimpan...' : 'Simpan'}
              </button>
            </div>
          </form>
        </div>
      )}

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title="Hapus Pengumuman?"
        description={`Pengumuman "${deleteTarget?.title}" akan dihapus.`}
        confirmLabel="Hapus"
        destructive
        onCancel={() => setDeleteTarget(null)}
        onConfirm={async () => {
          if (deleteTarget) {
            try {
              await deleteAnnouncement(deleteTarget.id);
              setDeleteTarget(null);
            } catch (err) {
              notify(err instanceof Error ? err.message : 'Gagal menghapus pengumuman.', 'error');
            }
          }
        }}
      />
    </div>
  );
}
