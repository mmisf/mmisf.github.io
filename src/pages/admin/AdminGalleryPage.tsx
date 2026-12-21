import React, { useMemo, useState } from 'react';
import {
  IconCircleXFilled,
  IconFileUploadFilled,
  IconFolderFilled,
  IconLibraryPlusFilled,
  IconPencilFilled,
  IconPlayerPlayFilled,
  IconPlusFilled,
  IconSearchFilled,
  IconTrashFilled,
} from '@tabler/icons-react';
import { ConfirmDialog } from '@/src/components/common/ConfirmDialog';
import { ImageWithFallback } from '@/src/components/common/ImageWithFallback';
import { EmptyState, LoadingState, PreviewDataNotice } from '@/src/components/common/StateViews';
import { Pagination } from '@/src/components/ui/Pagination';
import { GALLERY_CATEGORIES, SITE_CONFIG } from '@/src/config/site';
import { useAuth } from '@/src/contexts/AuthContext';
import { useDataStore } from '@/src/hooks/useDataStore';
import { getMaxUploadMB } from '@/src/config/media';
import { STORAGE_PATHS, uploadMediaFile, validateUploadFile } from '@/src/services/firebase';
import type { Album, GalleryItem, GalleryMediaType } from '@/src/types/models';
import { formatDateID, normalizeImageUrl } from '@/src/utils/format';

const PAGE_SIZE = 6;

interface AlbumFormErrors {
  title?: string;
  date?: string;
  coverImage?: string;
}

interface ItemFormErrors {
  albumId?: string;
  caption?: string;
  imageURL?: string;
  videoURL?: string;
}

export function AdminGalleryPage() {
  const { isFirebaseMode } = useAuth();
  const {
    loading,
    albums,
    galleryItems,
    createAlbum,
    updateAlbum,
    deleteAlbum,
    createGalleryItem,
    updateGalleryItem,
    deleteGalleryItem,
    notify,
  } = useDataStore();

  // Filters & Pagination
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedAlbumFilter, setSelectedAlbumFilter] = useState<string>('all');
  const [selectedCategoryFilter, setSelectedCategoryFilter] = useState<string>('all');
  const [selectedMediaTypeFilter, setSelectedMediaTypeFilter] = useState<'all' | GalleryMediaType>('all');
  const [currentPage, setCurrentPage] = useState(1);

  // Album Modal state
  const [albumModalOpen, setAlbumModalOpen] = useState(false);
  const [editingAlbum, setEditingAlbum] = useState<Album | null>(null);
  const [albumTitle, setAlbumTitle] = useState('');
  const [albumCategory, setAlbumCategory] = useState<string>(GALLERY_CATEGORIES[0]);
  const [albumDesc, setAlbumDesc] = useState('');
  const [albumDate, setAlbumDate] = useState(new Date().toISOString().slice(0, 10));
  const [albumCover, setAlbumCover] = useState<string>(SITE_CONFIG.assets.heroCommunity);
  const [albumErrors, setAlbumErrors] = useState<AlbumFormErrors>({});

  // Media Item Modal state
  const [itemModalOpen, setItemModalOpen] = useState(false);
  const [editingItem, setEditingItem] = useState<GalleryItem | null>(null);
  const [itemAlbumId, setItemAlbumId] = useState<string>('');
  const [itemMediaType, setItemMediaType] = useState<GalleryMediaType>('photo');
  const [itemCategory, setItemCategory] = useState<string>(GALLERY_CATEGORIES[0]);
  const [itemCaption, setItemCaption] = useState('');
  const [itemURL, setItemURL] = useState<string>(SITE_CONFIG.assets.diskusiKreatif);
  const [itemVideoURL, setItemVideoURL] = useState('');
  const [itemDuration, setItemDuration] = useState('');
  const [itemErrors, setItemErrors] = useState<ItemFormErrors>({});

  // Delete confirm dialogs
  const [deleteAlbumTarget, setDeleteAlbumTarget] = useState<Album | null>(null);
  const [deleteItemTarget, setDeleteItemTarget] = useState<GalleryItem | null>(null);

  const [submitting, setSubmitting] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [uploadProgress, setUploadProgress] = useState(0);
  const [albumSubmitError, setAlbumSubmitError] = useState<string | null>(null);
  const [itemSubmitError, setItemSubmitError] = useState<string | null>(null);

  const filteredItems = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return galleryItems.filter((item) => {
      if (selectedAlbumFilter !== 'all' && item.albumId !== selectedAlbumFilter) return false;
      if (selectedCategoryFilter !== 'all' && item.category !== selectedCategoryFilter) return false;
      if (selectedMediaTypeFilter !== 'all' && item.mediaType !== selectedMediaTypeFilter) return false;
      if (!q) return true;
      const albumTitleMatch =
        albums.find((a) => a.id === item.albumId)?.title.toLowerCase().includes(q) ?? false;
      return (
        item.caption.toLowerCase().includes(q) ||
        item.category.toLowerCase().includes(q) ||
        albumTitleMatch
      );
    });
  }, [
    galleryItems,
    albums,
    searchQuery,
    selectedAlbumFilter,
    selectedCategoryFilter,
    selectedMediaTypeFilter,
  ]);

  const totalPages = Math.max(1, Math.ceil(filteredItems.length / PAGE_SIZE));
  const safePage = Math.min(currentPage, totalPages);
  const paginatedItems = useMemo(() => {
    const start = (safePage - 1) * PAGE_SIZE;
    return filteredItems.slice(start, start + PAGE_SIZE);
  }, [filteredItems, safePage]);

  function openCreateAlbum() {
    setEditingAlbum(null);
    setAlbumTitle('');
    setAlbumCategory(GALLERY_CATEGORIES[0]);
    setAlbumDesc('');
    setAlbumDate(new Date().toISOString().slice(0, 10));
    setAlbumCover(SITE_CONFIG.assets.heroCommunity);
    setAlbumErrors({});
    setAlbumModalOpen(true);
  }

  function openEditAlbum(album: Album) {
    setEditingAlbum(album);
    setAlbumTitle(album.title);
    setAlbumCategory(album.category);
    setAlbumDesc(album.description);
    setAlbumDate(album.date || new Date().toISOString().slice(0, 10));
    setAlbumCover(album.coverImage);
    setAlbumErrors({});
    setAlbumModalOpen(true);
  }

  function validateAlbum(): boolean {
    const errs: AlbumFormErrors = {};
    if (albumTitle.trim().length < 3) {
      errs.title = 'Judul album minimal 3 karakter.';
    }
    if (!albumDate) {
      errs.date = 'Tanggal album wajib diisi.';
    }
    if (albumCover.trim() && !/^(https?:\/\/|\/|data:image\/)/.test(albumCover.trim())) {
      errs.coverImage = 'URL sampul harus diawali http://, https://, atau path lokal /.';
    }
    setAlbumErrors(errs);
    return Object.keys(errs).length === 0;
  }

  async function handleSubmitAlbum(e: React.FormEvent) {
    e.preventDefault();
    setAlbumSubmitError(null);
    if (!validateAlbum()) return;
    setSubmitting(true);
    try {
      const payload = {
        title: albumTitle.trim(),
        category: albumCategory,
        description: albumDesc.trim(),
        coverImage: albumCover.trim() || SITE_CONFIG.assets.heroCommunity,
        date: albumDate,
      };
      if (editingAlbum) {
        await updateAlbum(editingAlbum.id, payload);
      } else {
        await createAlbum(payload);
      }
      setAlbumModalOpen(false);
    } catch (err) {
      setAlbumSubmitError(
        err instanceof Error ? err.message : 'Gagal menyimpan album. Periksa koneksi atau izin akses.'
      );
    } finally {
      setSubmitting(false);
    }
  }

  function openCreateItem() {
    setEditingItem(null);
    setItemAlbumId(selectedAlbumFilter !== 'all' ? selectedAlbumFilter : (albums[0]?.id ?? ''));
    setItemMediaType('photo');
    setItemCategory(GALLERY_CATEGORIES[0]);
    setItemCaption('');
    setItemURL(SITE_CONFIG.assets.diskusiKreatif);
    setItemVideoURL('');
    setItemDuration('');
    setItemErrors({});
    setItemModalOpen(true);
  }

  function openEditItem(item: GalleryItem) {
    setEditingItem(item);
    setItemAlbumId(item.albumId);
    setItemMediaType(item.mediaType);
    setItemCategory(item.category);
    setItemCaption(item.caption);
    setItemURL(item.imageURL);
    setItemVideoURL(item.videoURL ?? '');
    setItemDuration(item.duration ?? '');
    setItemErrors({});
    setItemModalOpen(true);
  }

  async function handleFilePreview(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    setItemSubmitError(null);

    if (isFirebaseMode) {
      const validationErr = validateUploadFile(file);
      if (validationErr) {
        setItemErrors((prev) => ({ ...prev, imageURL: validationErr }));
        return;
      }
      setUploading(true);
      setUploadProgress(0);
      try {
        const result = await uploadMediaFile({
          folder: STORAGE_PATHS.gallery,
          file,
          onProgress: (pct) => setUploadProgress(pct),
        });
        setItemURL(result.downloadURL);
        setItemErrors((prev) => ({ ...prev, imageURL: undefined }));
        notify('Gambar berhasil diunggah.');
      } catch (err) {
        setItemErrors((prev) => ({
          ...prev,
          imageURL:
            err instanceof Error ? err.message : 'Gagal mengunggah gambar.',
        }));
      } finally {
        setUploading(false);
      }
      return;
    }

    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        setItemURL(reader.result);
        setItemErrors((prev) => ({ ...prev, imageURL: undefined }));
      }
    };
    reader.readAsDataURL(file);
  }

  function validateItem(): boolean {
    const errs: ItemFormErrors = {};
    if (!itemAlbumId) {
      errs.albumId = 'Pilih album tujuan terlebih dahulu.';
    }
    if (itemCaption.trim().length < 5) {
      errs.caption = 'Keterangan / caption minimal 5 karakter.';
    }
    if (!itemURL.trim()) {
      errs.imageURL = 'Unggah gambar atau isi URL thumbnail gambar.';
    } else if (!/^(https?:\/\/|\/|data:image\/)/.test(itemURL.trim())) {
      errs.imageURL = 'URL gambar harus diawali http://, https://, atau path lokal /.';
    }
    if (itemMediaType === 'video') {
      if (!itemVideoURL.trim()) {
        errs.videoURL = 'URL video wajib diisi untuk media bertipe video.';
      } else if (!/^https?:\/\//.test(itemVideoURL.trim())) {
        errs.videoURL = 'URL video harus diawali http:// atau https://.';
      }
    }
    setItemErrors(errs);
    return Object.keys(errs).length === 0;
  }

  async function handleSubmitItem(e: React.FormEvent) {
    e.preventDefault();
    setItemSubmitError(null);
    if (!validateItem()) return;
    setSubmitting(true);
    try {
      const payload = {
        albumId: itemAlbumId,
        mediaType: itemMediaType,
        category: itemCategory,
        imageURL: normalizeImageUrl(itemURL),
        videoURL: itemMediaType === 'video' ? itemVideoURL.trim() : undefined,
        duration: itemMediaType === 'video' && itemDuration.trim() ? itemDuration.trim() : undefined,
        caption: itemCaption.trim(),
      };
      if (editingItem) {
        await updateGalleryItem(editingItem.id, payload);
      } else {
        await createGalleryItem(payload);
      }
      setItemModalOpen(false);
    } catch (err) {
      setItemSubmitError(
        err instanceof Error ? err.message : 'Gagal menyimpan media. Periksa koneksi atau izin akses.'
      );
    } finally {
      setSubmitting(false);
    }
  }

  function resetFilters() {
    setSearchQuery('');
    setSelectedAlbumFilter('all');
    setSelectedCategoryFilter('all');
    setSelectedMediaTypeFilter('all');
    setCurrentPage(1);
  }

  const hasActiveFilters =
    searchQuery.trim() !== '' ||
    selectedAlbumFilter !== 'all' ||
    selectedCategoryFilter !== 'all' ||
    selectedMediaTypeFilter !== 'all';

  if (loading) {
    return <LoadingState label="Memuat data galeri dan dokumentasi..." />;
  }

  return (
    <div className="space-y-8">
      <PreviewDataNotice compact />

      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <p className="text-sm text-[#565B56]">
            {isFirebaseMode
              ? 'Kelola album foto dan dokumentasi video kegiatan. Berkas yang diunggah akan disimpan ke penyimpanan media website.'
              : 'Kelola album foto dan dokumentasi video kegiatan. Unggah berkas dibaca secara lokal di browser pada mode pratinjau.'}
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            onClick={openCreateAlbum}
            className="inline-flex items-center gap-1.5 px-4 py-2 text-sm font-medium bg-white border border-[#E0D8C8] hover:border-[#174D38] text-[#174D38] rounded-md transition-colors cursor-pointer"
          >
            <IconPlusFilled size={16} />
            Album Baru
          </button>
          <button
            type="button"
            onClick={openCreateItem}
            disabled={albums.length === 0}
            className="inline-flex items-center gap-1.5 px-4 py-2 text-sm font-semibold bg-[#174D38] hover:bg-[#103629] text-white rounded-md transition-colors disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer"
          >
            <IconLibraryPlusFilled size={16} />
            Tambah Media
          </button>
        </div>
      </div>

      {/* Albums Section */}
      <section className="space-y-3">
        <div className="flex items-center justify-between gap-3">
          <h2 className="text-base font-semibold text-[#103629] tabular-nums">
            Daftar Album ({albums.length})
          </h2>
          {selectedAlbumFilter !== 'all' && (
            <button
              type="button"
              onClick={() => {
                setSelectedAlbumFilter('all');
                setCurrentPage(1);
              }}
              className="text-xs font-medium text-[#174D38] hover:underline cursor-pointer"
            >
              Tampilkan semua album
            </button>
          )}
        </div>

        {albums.length === 0 ? (
          <EmptyState
            title="Belum ada album"
            description="Buat album pertama untuk mulai mengelompokkan foto dan video kegiatan."
            actionLabel="Buat Album"
            onAction={openCreateAlbum}
          />
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {albums.map((alb) => {
              const count = galleryItems.filter((i) => i.albumId === alb.id).length;
              const isSelected = selectedAlbumFilter === alb.id;
              return (
                <div
                  key={alb.id}
                  className={`bg-white border rounded-xl overflow-hidden flex flex-col transition-colors ${
                    isSelected ? 'border-[#174D38]' : 'border-[#E0D8C8]'
                  }`}
                >
                  <div className="aspect-[16/10] bg-[#EBE5D8]">
                    <ImageWithFallback
                      src={alb.coverImage}
                      alt={alb.title}
                      className="w-full h-full"
                    />
                  </div>
                  <div className="p-4 flex-1 flex flex-col justify-between gap-3">
                    <div>
                      <p className="text-xs font-medium text-[#174D38]">{alb.category}</p>
                      <h3 className="text-sm font-semibold text-[#292D29] mt-0.5 line-clamp-2">
                        {alb.title}
                      </h3>
                      <p className="text-xs text-[#565B56] mt-1 tabular-nums">
                        {count} media · {alb.date ? formatDateID(alb.date) : '-'}
                      </p>
                    </div>
                    <div className="pt-2.5 border-t border-[#E0D8C8] flex items-center justify-between gap-2">
                      <button
                        type="button"
                        onClick={() => {
                          setSelectedAlbumFilter(isSelected ? 'all' : alb.id);
                          setCurrentPage(1);
                        }}
                        className="inline-flex items-center gap-1 text-xs font-medium text-[#174D38] hover:underline cursor-pointer"
                      >
                        <IconFolderFilled size={14} />
                        {isSelected ? 'Sedang dipilih' : 'Lihat isi'}
                      </button>
                      <div className="flex items-center gap-1">
                        <button
                          type="button"
                          onClick={() => openEditAlbum(alb)}
                          className="p-1.5 text-[#174D38] hover:bg-[#FAF8F3] rounded cursor-pointer"
                          aria-label={`Ubah album ${alb.title}`}
                        >
                          <IconPencilFilled size={15} />
                        </button>
                        <button
                          type="button"
                          onClick={() => setDeleteAlbumTarget(alb)}
                          className="p-1.5 text-[#9E2A2B] hover:bg-[#FDF2F2] rounded cursor-pointer"
                          aria-label={`Hapus album ${alb.title}`}
                        >
                          <IconTrashFilled size={15} />
                        </button>
                      </div>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </section>

      {/* Media Items Section */}
      <section className="bg-white border border-[#E0D8C8] rounded-xl overflow-hidden">
        <div className="px-5 py-4 border-b border-[#E0D8C8] flex flex-col lg:flex-row lg:items-center justify-between gap-3">
          <h2 className="text-base font-semibold text-[#103629] tabular-nums">
            Item Dokumentasi ({filteredItems.length})
          </h2>

          <div className="flex flex-wrap items-center gap-2.5">
            <div className="relative flex-1 min-w-[200px] sm:flex-none">
              <IconSearchFilled
                size={15}
                className="text-[#565B56] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none"
              />
              <input
                type="search"
                value={searchQuery}
                onChange={(e) => {
                  setSearchQuery(e.target.value);
                  setCurrentPage(1);
                }}
                placeholder="Cari keterangan atau album..."
                aria-label="Cari media galeri"
                className="w-full sm:w-56 pl-8 pr-3 py-1.5 text-sm bg-[#FAF8F3] border border-[#E0D8C8] rounded-md text-[#292D29] focus:outline-none focus:border-[#174D38]"
              />
            </div>

            <select
              value={selectedAlbumFilter}
              onChange={(e) => {
                setSelectedAlbumFilter(e.target.value);
                setCurrentPage(1);
              }}
              aria-label="Filter berdasarkan album"
              className="px-3 py-1.5 text-sm bg-[#FAF8F3] border border-[#E0D8C8] rounded-md text-[#292D29]"
            >
              <option value="all">Semua Album</option>
              {albums.map((a) => (
                <option key={a.id} value={a.id}>
                  {a.title}
                </option>
              ))}
            </select>

            <select
              value={selectedCategoryFilter}
              onChange={(e) => {
                setSelectedCategoryFilter(e.target.value);
                setCurrentPage(1);
              }}
              aria-label="Filter berdasarkan kategori"
              className="px-3 py-1.5 text-sm bg-[#FAF8F3] border border-[#E0D8C8] rounded-md text-[#292D29]"
            >
              <option value="all">Semua Kategori</option>
              {GALLERY_CATEGORIES.map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </select>

            <select
              value={selectedMediaTypeFilter}
              onChange={(e) => {
                setSelectedMediaTypeFilter(e.target.value as 'all' | GalleryMediaType);
                setCurrentPage(1);
              }}
              aria-label="Filter berdasarkan jenis media"
              className="px-3 py-1.5 text-sm bg-[#FAF8F3] border border-[#E0D8C8] rounded-md text-[#292D29]"
            >
              <option value="all">Semua Jenis</option>
              <option value="photo">Foto</option>
              <option value="video">Video</option>
            </select>

            {hasActiveFilters && (
              <button
                type="button"
                onClick={resetFilters}
                className="text-xs font-medium text-[#174D38] hover:underline px-1 cursor-pointer"
              >
                Reset
              </button>
            )}
          </div>
        </div>

        <div className="p-5">
          {filteredItems.length === 0 ? (
            <EmptyState
              title="Media tidak ditemukan"
              description={
                hasActiveFilters
                  ? 'Tidak ada item galeri yang cocok dengan pencarian atau filter aktif.'
                  : 'Belum ada foto atau video yang ditambahkan ke galeri.'
              }
              actionLabel={hasActiveFilters ? 'Reset Filter' : albums.length > 0 ? 'Tambah Media' : undefined}
              onAction={hasActiveFilters ? resetFilters : albums.length > 0 ? openCreateItem : undefined}
            />
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
              {paginatedItems.map((item) => {
                const album = albums.find((a) => a.id === item.albumId);
                return (
                  <div
                    key={item.id}
                    className="bg-white border border-[#E0D8C8] rounded-xl overflow-hidden flex flex-col"
                  >
                    <div className="relative aspect-[4/3] bg-[#EBE5D8]">
                      <ImageWithFallback
                        src={item.imageURL}
                        alt={item.caption}
                        className="w-full h-full"
                      />
                      {item.mediaType === 'video' && (
                        <div className="absolute inset-0 bg-[#103629]/35 flex items-center justify-center">
                          <span className="w-10 h-10 rounded-full bg-[#174D38] text-white flex items-center justify-center">
                            <IconPlayerPlayFilled size={18} />
                          </span>
                        </div>
                      )}
                    </div>
                    <div className="p-4 flex-1 flex flex-col justify-between gap-3">
                      <div>
                        <p className="text-xs text-[#565B56]">
                          <span className="font-semibold text-[#174D38]">{item.category}</span>
                          {' · '}
                          <span>
                            {item.mediaType === 'video'
                              ? `Video${item.duration ? ` (${item.duration})` : ''}`
                              : 'Foto'}
                          </span>
                        </p>
                        <p className="text-sm text-[#292D29] mt-1 line-clamp-2">{item.caption}</p>
                        <p className="text-xs text-[#565B56] mt-1 truncate">
                          Album: {album?.title ?? 'Tidak diketahui'}
                        </p>
                      </div>
                      <div className="flex items-center justify-between pt-2.5 border-t border-[#E0D8C8] gap-2">
                        {album && item.mediaType === 'photo' ? (
                          <button
                            type="button"
                            onClick={() =>
                              void updateAlbum(album.id, { coverImage: item.imageURL })
                            }
                            className="text-xs font-medium text-[#174D38] hover:underline cursor-pointer"
                          >
                            {album.coverImage === item.imageURL ? 'Sampul album' : 'Jadikan sampul'}
                          </button>
                        ) : (
                          <span className="text-xs text-[#565B56] truncate">
                            {item.videoURL ? 'Tautan video tersedia' : ''}
                          </span>
                        )}
                        <div className="flex items-center gap-1 shrink-0">
                          <button
                            type="button"
                            onClick={() => openEditItem(item)}
                            className="p-1.5 text-[#174D38] hover:bg-[#FAF8F3] rounded cursor-pointer"
                            aria-label="Ubah media"
                          >
                            <IconPencilFilled size={15} />
                          </button>
                          <button
                            type="button"
                            onClick={() => setDeleteItemTarget(item)}
                            className="p-1.5 text-[#9E2A2B] hover:bg-[#FDF2F2] rounded cursor-pointer"
                            aria-label="Hapus media"
                          >
                            <IconTrashFilled size={15} />
                          </button>
                        </div>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        <Pagination
          currentPage={safePage}
          pageSize={PAGE_SIZE}
          totalItems={filteredItems.length}
          onPageChange={setCurrentPage}
        />
      </section>

      {/* Album Modal (Create / Edit) */}
      {albumModalOpen && (
        <div
          className="fixed inset-0 z-50 bg-[#103629]/50 flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="album-modal-title"
        >
          <form
            onSubmit={handleSubmitAlbum}
            noValidate
            className="bg-white border border-[#E0D8C8] rounded-xl w-full max-w-md max-h-[90vh] overflow-y-auto p-6 space-y-4"
          >
            <div className="flex items-center justify-between pb-3 border-b border-[#E0D8C8]">
              <h3 id="album-modal-title" className="text-base font-bold text-[#103629]">
                {editingAlbum ? 'Ubah Album' : 'Buat Album Baru'}
              </h3>
              <button
                type="button"
                onClick={() => setAlbumModalOpen(false)}
                className="p-1 text-[#565B56] hover:text-[#103629] cursor-pointer"
                aria-label="Tutup dialog album"
              >
                <IconCircleXFilled size={20} />
              </button>
            </div>

            {albumSubmitError && (
              <p
                role="alert"
                className="text-xs text-[#9E2A2B] bg-[#FDF2F2] border border-[#E5B8B8] rounded-md px-3 py-2"
              >
                {albumSubmitError}
              </p>
            )}

            <div>
              <label htmlFor="album-title" className="block text-xs font-medium text-[#292D29] mb-1">
                Judul Album *
              </label>
              <input
                id="album-title"
                value={albumTitle}
                onChange={(e) => {
                  setAlbumTitle(e.target.value);
                  setAlbumErrors((prev) => ({ ...prev, title: undefined }));
                }}
                placeholder="Contoh: Dokumentasi Kajian Rutin"
                className="w-full px-3 py-2 text-sm bg-[#FAF8F3] border border-[#E0D8C8] rounded-md focus:outline-none focus:border-[#174D38]"
              />
              {albumErrors.title && (
                <p className="mt-1 text-xs text-[#9E2A2B]">{albumErrors.title}</p>
              )}
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label
                  htmlFor="album-category"
                  className="block text-xs font-medium text-[#292D29] mb-1"
                >
                  Kategori
                </label>
                <select
                  id="album-category"
                  value={albumCategory}
                  onChange={(e) => setAlbumCategory(e.target.value)}
                  className="w-full px-3 py-2 text-sm bg-[#FAF8F3] border border-[#E0D8C8] rounded-md focus:outline-none focus:border-[#174D38]"
                >
                  {GALLERY_CATEGORIES.map((c) => (
                    <option key={c} value={c}>
                      {c}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label htmlFor="album-date" className="block text-xs font-medium text-[#292D29] mb-1">
                  Tanggal *
                </label>
                <input
                  id="album-date"
                  type="date"
                  value={albumDate}
                  onChange={(e) => {
                    setAlbumDate(e.target.value);
                    setAlbumErrors((prev) => ({ ...prev, date: undefined }));
                  }}
                  className="w-full px-3 py-2 text-sm bg-[#FAF8F3] border border-[#E0D8C8] rounded-md tabular-nums focus:outline-none focus:border-[#174D38]"
                />
                {albumErrors.date && (
                  <p className="mt-1 text-xs text-[#9E2A2B]">{albumErrors.date}</p>
                )}
              </div>
            </div>

            <div>
              <label htmlFor="album-desc" className="block text-xs font-medium text-[#292D29] mb-1">
                Deskripsi
              </label>
              <textarea
                id="album-desc"
                rows={3}
                value={albumDesc}
                onChange={(e) => setAlbumDesc(e.target.value)}
                placeholder="Ringkasan singkat isi album dokumentasi"
                className="w-full px-3 py-2 text-sm bg-[#FAF8F3] border border-[#E0D8C8] rounded-md focus:outline-none focus:border-[#174D38]"
              />
            </div>

            <div>
              <label htmlFor="album-cover" className="block text-xs font-medium text-[#292D29] mb-1">
                URL Gambar Sampul
              </label>
              <input
                id="album-cover"
                value={albumCover}
                onChange={(e) => {
                  setAlbumCover(e.target.value);
                  setAlbumErrors((prev) => ({ ...prev, coverImage: undefined }));
                }}
                placeholder="/src/assets/images/..."
                className="w-full px-3 py-2 text-sm bg-[#FAF8F3] border border-[#E0D8C8] rounded-md focus:outline-none focus:border-[#174D38]"
              />
              {albumErrors.coverImage && (
                <p className="mt-1 text-xs text-[#9E2A2B]">{albumErrors.coverImage}</p>
              )}
            </div>

            <div className="flex justify-end gap-2 pt-2 border-t border-[#E0D8C8]">
              <button
                type="button"
                onClick={() => setAlbumModalOpen(false)}
                className="px-4 py-2 text-sm font-medium bg-[#F5F1E8] hover:bg-[#EBE5D8] text-[#292D29] rounded-md cursor-pointer"
              >
                Batal
              </button>
              <button
                type="submit"
                disabled={submitting}
                className="px-4 py-2 text-sm font-semibold bg-[#174D38] hover:bg-[#103629] text-white rounded-md disabled:opacity-50 cursor-pointer"
              >
                {editingAlbum ? 'Simpan Perubahan' : 'Simpan Album'}
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Media Item Modal (Create / Edit) */}
      {itemModalOpen && (
        <div
          className="fixed inset-0 z-50 bg-[#103629]/50 flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="item-modal-title"
        >
          <form
            onSubmit={handleSubmitItem}
            noValidate
            className="bg-white border border-[#E0D8C8] rounded-xl w-full max-w-lg max-h-[90vh] overflow-y-auto p-6 space-y-4"
          >
            <div className="flex items-center justify-between pb-3 border-b border-[#E0D8C8]">
              <h3 id="item-modal-title" className="text-base font-bold text-[#103629]">
                {editingItem ? 'Ubah Item Media' : 'Tambah Media Baru'}
              </h3>
              <button
                type="button"
                onClick={() => setItemModalOpen(false)}
                className="p-1 text-[#565B56] hover:text-[#103629] cursor-pointer"
                aria-label="Tutup dialog media"
              >
                <IconCircleXFilled size={20} />
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label htmlFor="item-album" className="block text-xs font-medium text-[#292D29] mb-1">
                  Pilih Album *
                </label>
                <select
                  id="item-album"
                  value={itemAlbumId}
                  onChange={(e) => {
                    setItemAlbumId(e.target.value);
                    setItemErrors((prev) => ({ ...prev, albumId: undefined }));
                  }}
                  className="w-full px-3 py-2 text-sm bg-[#FAF8F3] border border-[#E0D8C8] rounded-md focus:outline-none focus:border-[#174D38]"
                >
                  <option value="">— Pilih album —</option>
                  {albums.map((a) => (
                    <option key={a.id} value={a.id}>
                      {a.title}
                    </option>
                  ))}
                </select>
                {itemErrors.albumId && (
                  <p className="mt-1 text-xs text-[#9E2A2B]">{itemErrors.albumId}</p>
                )}
              </div>

              <div>
                <label htmlFor="item-type" className="block text-xs font-medium text-[#292D29] mb-1">
                  Jenis Media
                </label>
                <select
                  id="item-type"
                  value={itemMediaType}
                  onChange={(e) => {
                    setItemMediaType(e.target.value as GalleryMediaType);
                    setItemErrors((prev) => ({ ...prev, videoURL: undefined }));
                  }}
                  className="w-full px-3 py-2 text-sm bg-[#FAF8F3] border border-[#E0D8C8] rounded-md focus:outline-none focus:border-[#174D38]"
                >
                  <option value="photo">Foto</option>
                  <option value="video">Video</option>
                </select>
              </div>
            </div>

            <div>
              <label htmlFor="item-category" className="block text-xs font-medium text-[#292D29] mb-1">
                Kategori
              </label>
              <select
                id="item-category"
                value={itemCategory}
                onChange={(e) => setItemCategory(e.target.value)}
                className="w-full px-3 py-2 text-sm bg-[#FAF8F3] border border-[#E0D8C8] rounded-md focus:outline-none focus:border-[#174D38]"
              >
                {GALLERY_CATEGORIES.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
            </div>

            {itemSubmitError && (
              <p
                role="alert"
                className="text-xs text-[#9E2A2B] bg-[#FDF2F2] border border-[#E5B8B8] rounded-md px-3 py-2"
              >
                {itemSubmitError}
              </p>
            )}

            <div>
              <label className="block text-xs font-medium text-[#292D29] mb-1">
                {itemMediaType === 'video'
                  ? isFirebaseMode
                    ? `Unggah Thumbnail Video (JPG/PNG/WebP, maks ${getMaxUploadMB()} MB)`
                    : 'Unggah Thumbnail Video (Pratinjau Lokal)'
                  : isFirebaseMode
                  ? `Unggah Gambar (JPG/PNG/WebP, maks ${getMaxUploadMB()} MB)`
                  : 'Unggah Berkas Gambar (Pratinjau Lokal)'}
              </label>
              <label className="flex items-center justify-center gap-2 border border-dashed border-[#D6CEBE] bg-[#FAF8F3] rounded-md py-3 px-4 text-xs font-medium text-[#174D38] hover:border-[#174D38] transition-colors cursor-pointer">
                <IconFileUploadFilled size={16} />
                <span>
                  {uploading
                    ? `Mengunggah... ${uploadProgress}%`
                    : 'Pilih berkas gambar dari perangkat'}
                </span>
                <input
                  type="file"
                  accept="image/jpeg,image/png,image/webp"
                  disabled={uploading}
                  onChange={handleFilePreview}
                  className="sr-only"
                />
              </label>
              {uploading && (
                <div className="mt-2 h-1.5 w-full bg-[#EBE5D8] rounded-full overflow-hidden">
                  <div
                    className="h-full bg-[#174D38] transition-all duration-150"
                    style={{ width: `${uploadProgress}%` }}
                  />
                </div>
              )}
            </div>

            <div>
              <label htmlFor="item-url" className="block text-xs font-medium text-[#292D29] mb-1">
                {itemMediaType === 'video' ? 'URL Gambar Thumbnail *' : 'Atau URL Gambar *'}
              </label>
              <input
                id="item-url"
                value={itemURL}
                onChange={(e) => {
                  setItemURL(e.target.value);
                  setItemErrors((prev) => ({ ...prev, imageURL: undefined }));
                }}
                onBlur={() => setItemURL((v) => normalizeImageUrl(v))}
                placeholder="https://... (link Google Drive otomatis diubah)"
                className="w-full px-3 py-2 text-sm bg-[#FAF8F3] border border-[#E0D8C8] rounded-md focus:outline-none focus:border-[#174D38]"
              />
              {itemErrors.imageURL && (
                <p className="mt-1 text-xs text-[#9E2A2B]">{itemErrors.imageURL}</p>
              )}
            </div>

            {itemMediaType === 'video' && (
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div className="sm:col-span-2">
                  <label
                    htmlFor="item-video-url"
                    className="block text-xs font-medium text-[#292D29] mb-1"
                  >
                    URL Video *
                  </label>
                  <input
                    id="item-video-url"
                    value={itemVideoURL}
                    onChange={(e) => {
                      setItemVideoURL(e.target.value);
                      setItemErrors((prev) => ({ ...prev, videoURL: undefined }));
                    }}
                    placeholder="https://youtube.com/watch?v=..."
                    className="w-full px-3 py-2 text-sm bg-[#FAF8F3] border border-[#E0D8C8] rounded-md focus:outline-none focus:border-[#174D38]"
                  />
                  {itemErrors.videoURL && (
                    <p className="mt-1 text-xs text-[#9E2A2B]">{itemErrors.videoURL}</p>
                  )}
                </div>
                <div>
                  <label
                    htmlFor="item-duration"
                    className="block text-xs font-medium text-[#292D29] mb-1"
                  >
                    Durasi
                  </label>
                  <input
                    id="item-duration"
                    value={itemDuration}
                    onChange={(e) => setItemDuration(e.target.value)}
                    placeholder="04:32"
                    className="w-full px-3 py-2 text-sm bg-[#FAF8F3] border border-[#E0D8C8] rounded-md tabular-nums focus:outline-none focus:border-[#174D38]"
                  />
                </div>
              </div>
            )}

            <div>
              <label htmlFor="item-caption" className="block text-xs font-medium text-[#292D29] mb-1">
                Keterangan / Caption *
              </label>
              <textarea
                id="item-caption"
                rows={3}
                value={itemCaption}
                onChange={(e) => {
                  setItemCaption(e.target.value);
                  setItemErrors((prev) => ({ ...prev, caption: undefined }));
                }}
                placeholder="Tuliskan deskripsi singkat dokumentasi"
                className="w-full px-3 py-2 text-sm bg-[#FAF8F3] border border-[#E0D8C8] rounded-md focus:outline-none focus:border-[#174D38]"
              />
              {itemErrors.caption && (
                <p className="mt-1 text-xs text-[#9E2A2B]">{itemErrors.caption}</p>
              )}
            </div>

            <div className="flex justify-end gap-2 pt-2 border-t border-[#E0D8C8]">
              <button
                type="button"
                onClick={() => setItemModalOpen(false)}
                className="px-4 py-2 text-sm font-medium bg-[#F5F1E8] hover:bg-[#EBE5D8] text-[#292D29] rounded-md cursor-pointer"
              >
                Batal
              </button>
              <button
                type="submit"
                disabled={submitting}
                className="px-4 py-2 text-sm font-semibold bg-[#174D38] hover:bg-[#103629] text-white rounded-md disabled:opacity-50 cursor-pointer"
              >
                {editingItem ? 'Simpan Perubahan' : 'Simpan Media'}
              </button>
            </div>
          </form>
        </div>
      )}

      <ConfirmDialog
        open={Boolean(deleteAlbumTarget)}
        title="Hapus Album?"
        description={
          isFirebaseMode
            ? `Album "${deleteAlbumTarget?.title}" akan dihapus secara permanen dari Cloud Firestore.`
            : `Album "${deleteAlbumTarget?.title}" dan seluruh item di dalamnya akan dihapus dari mode pratinjau.`
        }
        confirmLabel="Hapus Album"
        destructive
        onCancel={() => setDeleteAlbumTarget(null)}
        onConfirm={async () => {
          if (deleteAlbumTarget) {
            const removedId = deleteAlbumTarget.id;
            try {
              await deleteAlbum(removedId);
              if (selectedAlbumFilter === removedId) {
                setSelectedAlbumFilter('all');
              }
              setDeleteAlbumTarget(null);
            } catch (err) {
              notify(err instanceof Error ? err.message : 'Gagal menghapus album.', 'error');
            }
          }
        }}
      />

      <ConfirmDialog
        open={Boolean(deleteItemTarget)}
        title="Hapus Media?"
        description={`Item dokumentasi "${deleteItemTarget?.caption}" akan dihapus dari album.`}
        confirmLabel="Hapus"
        destructive
        onCancel={() => setDeleteItemTarget(null)}
        onConfirm={async () => {
          if (deleteItemTarget) {
            await deleteGalleryItem(deleteItemTarget.id);
            setDeleteItemTarget(null);
          }
        }}
      />
    </div>
  );
}
