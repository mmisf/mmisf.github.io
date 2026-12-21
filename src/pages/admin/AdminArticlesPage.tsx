import React, { useMemo, useState } from 'react';
import {
  IconArchiveFilled,
  IconCheckFilled,
  IconCircleXFilled,
  IconPencilFilled,
  IconPlusFilled,
  IconSearchFilled,
  IconTrashFilled,
} from '@tabler/icons-react';
import { ImageUploadField } from '@/src/components/admin/ImageUploadField';
import { ConfirmDialog } from '@/src/components/common/ConfirmDialog';
import { EmptyState, LoadingState, PreviewDataNotice } from '@/src/components/common/StateViews';
import { StatusLabel } from '@/src/components/common/StatusLabel';
import { Pagination } from '@/src/components/ui/Pagination';
import { ARTICLE_CATEGORIES, SITE_CONFIG } from '@/src/config/site';
import { useDataStore } from '@/src/hooks/useDataStore';
import { STORAGE_PATHS } from '@/src/services/firebase';
import type { Article, PublicationStatus } from '@/src/types/models';
import { formatDateID, slugify, normalizeImageUrl } from '@/src/utils/format';

const PAGE_SIZE = 5;

export function AdminArticlesPage() {
  const { articles, currentUser, dataSource, loading, notify, createArticle, updateArticle, deleteArticle } =
    useDataStore();
  const isFirebaseMode = dataSource === 'firebase';

  const [query, setQuery] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('all');
  const [statusFilter, setStatusFilter] = useState<'all' | PublicationStatus>('all');
  const [page, setPage] = useState(1);

  const [editing, setEditing] = useState<Article | null>(null);
  const [modalOpen, setModalOpen] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState<Article | null>(null);
  const [formError, setFormError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  const [title, setTitle] = useState('');
  const [category, setCategory] = useState<string>(ARTICLE_CATEGORIES[0]);
  const [excerpt, setExcerpt] = useState('');
  const [content, setContent] = useState('');
  const [coverImage, setCoverImage] = useState<string>(SITE_CONFIG.assets.literasiPemuda);
  const [status, setStatus] = useState<PublicationStatus>('draft');

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return articles
      .filter((a) => (statusFilter === 'all' ? true : a.status === statusFilter))
      .filter((a) => (categoryFilter === 'all' ? true : a.category === categoryFilter))
      .filter((a) =>
        q ? a.title.toLowerCase().includes(q) || a.category.toLowerCase().includes(q) : true
      );
  }, [articles, query, categoryFilter, statusFilter]);

  const safePage = Math.min(page, Math.max(1, Math.ceil(filtered.length / PAGE_SIZE)));
  const paged = filtered.slice((safePage - 1) * PAGE_SIZE, safePage * PAGE_SIZE);

  function openNew() {
    setEditing(null);
    setTitle('');
    setCategory(ARTICLE_CATEGORIES[0]);
    setExcerpt('');
    setContent('');
    setCoverImage(SITE_CONFIG.assets.literasiPemuda);
    setStatus('draft');
    setFormError(null);
    setModalOpen(true);
  }

  function openEdit(art: Article) {
    setEditing(art);
    setTitle(art.title);
    setCategory(art.category);
    setExcerpt(art.excerpt);
    setContent(art.content);
    setCoverImage(art.coverImage);
    setStatus(art.status);
    setFormError(null);
    setModalOpen(true);
  }

  async function handleSave(e: React.FormEvent) {
    e.preventDefault();
    setFormError(null);
    if (title.trim().length < 5) {
      setFormError('Judul artikel minimal 5 karakter.');
      return;
    }
    if (excerpt.trim().length < 15) {
      setFormError('Ringkasan artikel minimal 15 karakter.');
      return;
    }
    if (content.trim().length < 30) {
      setFormError('Isi artikel minimal 30 karakter.');
      return;
    }
    const normalizedCover = normalizeImageUrl(coverImage);
    if (normalizedCover && !/^(https?:\/\/|\/)/i.test(normalizedCover)) {
      setFormError('URL gambar sampul harus diawali dengan https://, http://, atau /.');
      return;
    }

    const now = new Date().toISOString();
    const publishedAt = status === 'published' ? editing?.publishedAt ?? now : null;

    setSaving(true);
    try {
      if (editing) {
        await updateArticle(editing.id, {
          title: title.trim(),
          slug: slugify(title) || editing.slug,
          category,
          excerpt: excerpt.trim(),
          content: content.trim(),
          coverImage: normalizeImageUrl(coverImage) || SITE_CONFIG.assets.literasiPemuda,
          status,
          publishedAt,
        });
      } else {
        await createArticle({
          title: title.trim(),
          slug: slugify(title) || `artikel-${Date.now()}`,
          category,
          excerpt: excerpt.trim(),
          content: content.trim(),
          coverImage: normalizeImageUrl(coverImage) || SITE_CONFIG.assets.literasiPemuda,
          authorId: currentUser?.id ?? '',
          authorName: currentUser?.name ?? 'Pengurus',
          readTimeMinutes: Math.max(1, Math.round(content.split(/\s+/).length / 180)),
          status,
          publishedAt,
        });
      }
      setModalOpen(false);
    } catch (err) {
      setFormError(
        err instanceof Error
          ? err.message
          : 'Gagal menyimpan artikel. Periksa koneksi atau izin akses Anda.'
      );
    } finally {
      setSaving(false);
    }
  }

  if (loading) return <LoadingState label="Memuat daftar artikel..." />;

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
              placeholder="Cari artikel..."
              aria-label="Cari artikel"
              className="pl-9 pr-3 py-2 text-sm bg-white border border-[#E0D8C8] rounded-lg w-56 focus:border-[#174D38]"
            />
          </div>
          <select
            value={categoryFilter}
            onChange={(e) => {
              setCategoryFilter(e.target.value);
              setPage(1);
            }}
            aria-label="Filter kategori artikel"
            className="px-3 py-2 text-sm bg-white border border-[#E0D8C8] rounded-lg focus:border-[#174D38]"
          >
            <option value="all">Semua Kategori</option>
            {ARTICLE_CATEGORIES.map((c) => (
              <option key={c} value={c}>
                {c}
              </option>
            ))}
          </select>
          <select
            value={statusFilter}
            onChange={(e) => {
              setStatusFilter(e.target.value as 'all' | PublicationStatus);
              setPage(1);
            }}
            aria-label="Filter status artikel"
            className="px-3 py-2 text-sm bg-white border border-[#E0D8C8] rounded-lg focus:border-[#174D38]"
          >
            <option value="all">Semua Status</option>
            <option value="published">Diterbitkan</option>
            <option value="draft">Draf</option>
            <option value="archived">Diarsipkan</option>
          </select>
        </div>

        <button
          type="button"
          onClick={openNew}
          className="inline-flex items-center justify-center gap-2 px-4 py-2 text-sm font-semibold text-white bg-[#174D38] hover:bg-[#103629] rounded-lg editorial-btn whitespace-nowrap shrink-0 cursor-pointer"
        >
          <IconPlusFilled size={17} />
          Tulis Artikel Baru
        </button>
      </div>

      {filtered.length === 0 ? (
        <EmptyState
          title="Belum ada artikel"
          description="Tidak ditemukan artikel sesuai filter saat ini."
          actionLabel="Tulis Artikel Baru"
          onAction={openNew}
        />
      ) : (
        <div className="bg-white border border-[#E0D8C8] rounded-xl overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse min-w-[720px]">
              <thead>
                <tr className="border-b border-[#E0D8C8] text-xs font-semibold text-[#565B56] bg-[#FAF8F3]">
                  <th className="py-3.5 px-4">Judul</th>
                  <th className="py-3.5 px-4">Kategori</th>
                  <th className="py-3.5 px-4">Status</th>
                  <th className="py-3.5 px-4">Diperbarui</th>
                  <th className="py-3.5 px-4 text-right">Aksi</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E0D8C8] text-sm">
                {paged.map((art) => (
                  <tr key={art.id} className="hover:bg-[#FAF8F3]/70 transition-colors">
                    <td className="py-3.5 px-4 max-w-xs">
                      <p className="font-semibold text-[#292D29] truncate">{art.title}</p>
                      <p className="text-xs text-[#565B56] truncate mt-0.5">{art.authorName}</p>
                    </td>
                    <td className="py-3.5 px-4 text-xs text-[#565B56] whitespace-nowrap">
                      {art.category}
                    </td>
                    <td className="py-3.5 px-4">
                      <StatusLabel status={art.status} />
                    </td>
                    <td className="py-3.5 px-4 text-xs text-[#565B56] whitespace-nowrap tabular-nums">
                      {formatDateID(art.updatedAt)}
                    </td>
                    <td className="py-3.5 px-4">
                      <div className="flex items-center justify-end gap-1.5">
                        {art.status !== 'published' && (
                          <button
                            type="button"
                            onClick={() =>
                              void updateArticle(art.id, {
                                status: 'published',
                                publishedAt: new Date().toISOString(),
                              })
                            }
                            title="Terbitkan"
                            aria-label="Terbitkan artikel"
                            className="p-1.5 text-[#174D38] hover:bg-[#E9EFEA] rounded cursor-pointer"
                          >
                            <IconCheckFilled size={16} />
                          </button>
                        )}
                        {art.status !== 'archived' && (
                          <button
                            type="button"
                            onClick={() => void updateArticle(art.id, { status: 'archived' })}
                            title="Arsipkan"
                            aria-label="Arsipkan artikel"
                            className="p-1.5 text-[#565B56] hover:bg-[#F5F1E8] rounded cursor-pointer"
                          >
                            <IconArchiveFilled size={16} />
                          </button>
                        )}
                        <button
                          type="button"
                          onClick={() => openEdit(art)}
                          title="Sunting"
                          aria-label="Sunting artikel"
                          className="p-1.5 text-[#292D29] hover:bg-[#F5F1E8] rounded cursor-pointer"
                        >
                          <IconPencilFilled size={16} />
                        </button>
                        <button
                          type="button"
                          onClick={() => setDeleteTarget(art)}
                          title="Hapus"
                          aria-label="Hapus artikel"
                          className="p-1.5 text-[#9E2A2B] hover:bg-[#FDF2F2] rounded cursor-pointer"
                        >
                          <IconTrashFilled size={16} />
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
                {editing ? 'Sunting Artikel' : 'Tulis Artikel Baru'}
              </h2>
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                className="p-1 text-[#565B56] hover:text-[#292D29] cursor-pointer"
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
              <label className="block text-xs font-medium text-[#292D29] mb-1">Judul *</label>
              <input
                type="text"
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
                  {ARTICLE_CATEGORIES.map((c) => (
                    <option key={c} value={c}>
                      {c}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-xs font-medium text-[#292D29] mb-1">Status Publikasi</label>
                <select
                  value={status}
                  onChange={(e) => setStatus(e.target.value as PublicationStatus)}
                  className="w-full px-3 py-2 text-sm bg-[#FAF8F3] border border-[#E0D8C8] rounded-lg"
                >
                  <option value="draft">Draf</option>
                  <option value="published">Diterbitkan</option>
                  <option value="archived">Diarsipkan</option>
                </select>
              </div>
            </div>

            <div>
              <label className="block text-xs font-medium text-[#292D29] mb-1">Ringkasan *</label>
              <textarea
                rows={2}
                value={excerpt}
                onChange={(e) => setExcerpt(e.target.value)}
                className="w-full px-3 py-2 text-sm bg-[#FAF8F3] border border-[#E0D8C8] rounded-lg"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-[#292D29] mb-1">Isi Artikel *</label>
              <textarea
                rows={7}
                value={content}
                onChange={(e) => setContent(e.target.value)}
                className="w-full px-3 py-2 text-sm bg-[#FAF8F3] border border-[#E0D8C8] rounded-lg"
              />
            </div>

            <ImageUploadField
              label="Gambar Sampul"
              value={coverImage}
              onChange={setCoverImage}
              folder={STORAGE_PATHS.articles}
              isFirebaseMode={isFirebaseMode}
            />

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
                {saving ? 'Menyimpan...' : 'Simpan Artikel'}
              </button>
            </div>
          </form>
        </div>
      )}

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title="Hapus Artikel?"
        description={
          isFirebaseMode
            ? `Artikel "${deleteTarget?.title}" akan dihapus secara permanen dari Cloud Firestore.`
            : `Artikel "${deleteTarget?.title}" akan dihapus dari penyimpanan pratinjau.`
        }
        confirmLabel="Hapus"
        destructive
        onCancel={() => setDeleteTarget(null)}
        onConfirm={async () => {
          if (deleteTarget) {
            try {
              await deleteArticle(deleteTarget.id);
              setDeleteTarget(null);
            } catch (err) {
              notify(err instanceof Error ? err.message : 'Gagal menghapus artikel.', 'error');
            }
          }
        }}
      />
    </div>
  );
}
