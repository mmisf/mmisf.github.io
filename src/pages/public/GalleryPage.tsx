import { useEffect, useMemo, useState } from 'react';
import {
  IconCircleChevronLeftFilled,
  IconCircleChevronRightFilled,
  IconCircleXFilled,
  IconFolderFilled,
  IconPlayerPlayFilled,
} from '@tabler/icons-react';
import { ImageWithFallback } from '@/src/components/common/ImageWithFallback';
import { EmptyState, LoadingState, PreviewDataNotice } from '@/src/components/common/StateViews';
import { GALLERY_CATEGORIES } from '@/src/config/site';
import { useDataStore } from '@/src/hooks/useDataStore';
import { usePageContent } from '@/src/hooks/useSiteContent';
import type { GalleryItem } from '@/src/types/models';
import { formatDateID } from '@/src/utils/format';

export function GalleryPage() {
  const pc = usePageContent('gallery');
  const { albums, galleryItems, loading } = useDataStore();
  const [mediaTab, setMediaTab] = useState<'photo' | 'video' | 'albums'>('photo');
  const [category, setCategory] = useState('Semua');
  const [selectedAlbumId, setSelectedAlbumId] = useState<string | null>(null);
  const [lightboxIndex, setLightboxIndex] = useState<number | null>(null);

  const visiblePhotos = useMemo(() => {
    return galleryItems
      .filter((g) => g.mediaType === 'photo')
      .filter((g) => (selectedAlbumId ? g.albumId === selectedAlbumId : true))
      .filter((g) => (category === 'Semua' ? true : g.category === category));
  }, [galleryItems, selectedAlbumId, category]);

  const visibleVideos = useMemo(() => {
    return galleryItems
      .filter((g) => g.mediaType === 'video')
      .filter((g) => (category === 'Semua' ? true : g.category === category));
  }, [galleryItems, category]);

  const visibleAlbums = useMemo(
    () =>
      category === 'Semua' ? albums : albums.filter((a) => a.category === category),
    [albums, category]
  );

  useEffect(() => {
    if (lightboxIndex === null) return;
    function onKeyDown(e: KeyboardEvent) {
      if (e.key === 'Escape') setLightboxIndex(null);
      if (e.key === 'ArrowRight') {
        setLightboxIndex((idx) =>
          idx === null ? null : (idx + 1) % visiblePhotos.length
        );
      }
      if (e.key === 'ArrowLeft') {
        setLightboxIndex((idx) =>
          idx === null ? null : (idx - 1 + visiblePhotos.length) % visiblePhotos.length
        );
      }
    }
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [lightboxIndex, visiblePhotos.length]);

  const activePhoto: GalleryItem | null =
    lightboxIndex !== null ? visiblePhotos[lightboxIndex] ?? null : null;
  const activeAlbum = selectedAlbumId
    ? albums.find((a) => a.id === selectedAlbumId) ?? null
    : null;

  return (
    <div>
      <section className="bg-[#F5F1E8] geometric-lattice border-b border-[#E0D8C8]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-14 sm:py-20">
          <p className="section-kicker mb-3">{pc.kicker}</p>
          <h1 className="text-3xl sm:text-5xl font-extrabold text-[#103629] leading-[1.12]">
            {pc.title}
          </h1>
          {pc.description.trim() && (
            <p className="mt-4 text-base text-[#5A5F5A] max-w-2xl leading-relaxed whitespace-pre-line">{pc.description}</p>
          )}
        </div>
      </section>

      <section className="bg-white border-b border-[#E2DACB]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 sm:py-14 space-y-8">
          <PreviewDataNotice />

          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
            <div className="inline-flex p-1 bg-[#F5F1E8] border border-[#E2DACB] rounded-lg self-start">
              {(
                [
                  { id: 'photo', label: 'Semua Foto' },
                  { id: 'albums', label: 'Album Foto' },
                  { id: 'video', label: 'Video' },
                ] as const
              ).map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => {
                    setMediaTab(tab.id);
                    setSelectedAlbumId(null);
                  }}
                  className={`px-4 py-2 text-sm font-medium rounded-md transition-colors whitespace-nowrap cursor-pointer ${
                    mediaTab === tab.id
                      ? 'bg-white text-[#174D38] shadow-xs'
                      : 'text-[#5A5F5A] hover:text-[#292D29]'
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>

            <div className="flex flex-wrap gap-2">
              {['Semua', ...GALLERY_CATEGORIES].map((cat) => (
                <button
                  key={cat}
                  type="button"
                  onClick={() => setCategory(cat)}
                  className={`px-3 py-1.5 text-xs font-medium rounded-md border transition-colors whitespace-nowrap cursor-pointer ${
                    category === cat
                      ? 'bg-[#174D38] text-white border-[#174D38]'
                      : 'bg-[#FAF8F3] text-[#292D29] border-[#E2DACB] hover:border-[#174D38]'
                  }`}
                >
                  {cat}
                </button>
              ))}
            </div>
          </div>

          {activeAlbum && mediaTab === 'photo' && (
            <div className="flex items-center justify-between gap-3 px-4 py-3 bg-[#FAF8F3] border border-[#E2DACB] rounded-lg text-sm">
              <div className="flex items-center gap-2 min-w-0">
                <IconFolderFilled size={18} className="text-[#174D38] shrink-0" />
                <span className="font-medium text-[#292D29] truncate">
                  Menampilkan album: {activeAlbum.title}
                </span>
              </div>
              <button
                type="button"
                onClick={() => setSelectedAlbumId(null)}
                className="text-xs font-medium text-[#174D38] hover:underline whitespace-nowrap cursor-pointer"
              >
                Tampilkan semua foto
              </button>
            </div>
          )}

          {loading ? (
            <LoadingState />
          ) : mediaTab === 'albums' ? (
            visibleAlbums.length === 0 ? (
              <EmptyState
                title="Album belum tersedia"
                description="Belum ada album foto untuk kategori yang dipilih."
              />
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                {visibleAlbums.map((album) => {
                  const count = galleryItems.filter(
                    (g) => g.albumId === album.id && g.mediaType === 'photo'
                  ).length;
                  return (
                    <button
                      key={album.id}
                      type="button"
                      onClick={() => {
                        setSelectedAlbumId(album.id);
                        setMediaTab('photo');
                      }}
                      className="text-left group flex flex-col bg-[#FAF8F3] border border-[#E2DACB] rounded-xl overflow-hidden hover:border-[#174D38]/40 transition-colors cursor-pointer"
                    >
                      <div className="aspect-[4/3] overflow-hidden bg-[#EBE5D8]">
                        <ImageWithFallback
                          src={album.coverImage}
                          alt={album.title}
                          className="w-full h-full group-hover:scale-[1.03] transition-transform duration-300"
                        />
                      </div>
                      <div className="p-5 flex-1">
                        <div className="flex items-center gap-2 text-xs text-[#5A5F5A]">
                          <span className="font-semibold text-[#174D38]">{album.category}</span>
                          <span aria-hidden="true">·</span>
                          <span className="tabular-nums">{count} foto</span>
                          <span aria-hidden="true">·</span>
                          <span>{formatDateID(album.date)}</span>
                        </div>
                        <h2 className="mt-2 text-lg font-semibold text-[#292D29] group-hover:text-[#174D38] transition-colors">
                          {album.title}
                        </h2>
                        <p className="mt-1.5 text-sm text-[#5A5F5A] line-clamp-2">
                          {album.description}
                        </p>
                      </div>
                    </button>
                  );
                })}
              </div>
            )
          ) : mediaTab === 'video' ? (
            visibleVideos.length === 0 ? (
              <EmptyState
                title="Video belum tersedia"
                description="Belum ada dokumentasi video pada kategori ini."
              />
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                {visibleVideos.map((vid) => (
                  <div
                    key={vid.id}
                    className="bg-[#FAF8F3] border border-[#E2DACB] rounded-xl overflow-hidden"
                  >
                    <div className="relative aspect-[16/9] bg-[#103629]">
                      <ImageWithFallback
                        src={vid.imageURL}
                        alt={vid.caption}
                        className="w-full h-full opacity-80"
                      />
                      <div className="absolute inset-0 bg-[#103629]/45 flex flex-col items-center justify-center p-4 text-center">
                        <div className="w-12 h-12 rounded-full bg-white text-[#174D38] flex items-center justify-center mb-2">
                          <IconPlayerPlayFilled size={22} />
                        </div>
                        <p className="text-xs font-medium text-white">
                          {vid.videoURL
                            ? 'Video siap diputar'
                            : 'Tautan video resmi belum dikonfigurasi'}
                        </p>
                        {vid.duration && (
                          <span className="mt-1 text-xs text-[#F5F1E8]/85 tabular-nums">
                            Durasi {vid.duration}
                          </span>
                        )}
                      </div>
                    </div>
                    <div className="p-4 text-sm text-[#292D29]">
                      <span className="text-xs font-semibold text-[#174D38] mr-2">
                        {vid.category}
                      </span>
                      {vid.caption}
                    </div>
                  </div>
                ))}
              </div>
            )
          ) : visiblePhotos.length === 0 ? (
            <EmptyState
              title="Foto tidak ditemukan"
              description="Belum ada foto pada filter yang dipilih."
              actionLabel="Reset Filter"
              onAction={() => {
                setCategory('Semua');
                setSelectedAlbumId(null);
              }}
            />
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
              {visiblePhotos.map((item, idx) => (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setLightboxIndex(idx)}
                  className="text-left group overflow-hidden rounded-xl border border-[#E2DACB] bg-[#FAF8F3] hover:border-[#174D38]/40 transition-colors cursor-pointer"
                >
                  <div className="aspect-[4/3] overflow-hidden bg-[#EBE5D8]">
                    <ImageWithFallback
                      src={item.imageURL}
                      alt={item.caption}
                      className="w-full h-full group-hover:scale-[1.03] transition-transform duration-300"
                    />
                  </div>
                  <div className="p-4">
                    <p className="text-xs font-semibold text-[#174D38] mb-1">{item.category}</p>
                    <p className="text-sm text-[#292D29] line-clamp-2 leading-snug">
                      {item.caption}
                    </p>
                  </div>
                </button>
              ))}
            </div>
          )}
        </div>
      </section>

      {/* Lightbox Modal */}
      {activePhoto && lightboxIndex !== null && (
        <div
          className="fixed inset-0 z-50 bg-[#103629]/92 flex items-center justify-center p-4 sm:p-8"
          role="dialog"
          aria-modal="true"
          aria-label="Pratinjau foto"
        >
          <button
            type="button"
            onClick={() => setLightboxIndex(null)}
            className="absolute top-4 right-4 w-11 h-11 rounded-full bg-white/15 hover:bg-white/25 text-white flex items-center justify-center cursor-pointer transition-colors"
            aria-label="Tutup pratinjau"
          >
            <IconCircleXFilled size={26} />
          </button>

          {visiblePhotos.length > 1 && (
            <>
              <button
                type="button"
                onClick={() =>
                  setLightboxIndex(
                    (lightboxIndex - 1 + visiblePhotos.length) % visiblePhotos.length
                  )
                }
                className="absolute left-3 sm:left-6 top-1/2 -translate-y-1/2 w-11 h-11 rounded-full bg-white/15 hover:bg-white/25 text-white flex items-center justify-center cursor-pointer transition-colors"
                aria-label="Foto sebelumnya"
              >
                <IconCircleChevronLeftFilled size={30} />
              </button>
              <button
                type="button"
                onClick={() => setLightboxIndex((lightboxIndex + 1) % visiblePhotos.length)}
                className="absolute right-3 sm:right-6 top-1/2 -translate-y-1/2 w-11 h-11 rounded-full bg-white/15 hover:bg-white/25 text-white flex items-center justify-center cursor-pointer transition-colors"
                aria-label="Foto berikutnya"
              >
                <IconCircleChevronRightFilled size={30} />
              </button>
            </>
          )}

          <figure className="max-w-4xl w-full space-y-4">
            <div className="rounded-lg overflow-hidden bg-black/30 max-h-[75vh] flex items-center justify-center">
              <ImageWithFallback
                src={activePhoto.imageURL}
                alt={activePhoto.caption}
                className="max-h-[75vh] w-auto object-contain"
              />
            </div>
            <figcaption className="text-center text-sm text-[#F5F1E8]">
              <span className="text-[#D5B778] font-medium mr-2">
                {activePhoto.category} · {lightboxIndex + 1}/{visiblePhotos.length}
              </span>
              {activePhoto.caption}
            </figcaption>
          </figure>
        </div>
      )}
    </div>
  );
}
