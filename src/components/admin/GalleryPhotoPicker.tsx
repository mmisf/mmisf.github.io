import { useEffect, useMemo, useState } from 'react';
import { IconCheck, IconPhotoFilled, IconX } from '@tabler/icons-react';
import { ImageWithFallback } from '@/src/components/common/ImageWithFallback';
import type { Album, GalleryItem } from '@/src/types/models';
import { normalizeImageUrl } from '@/src/utils/format';

export interface PickablePhoto {
  url: string;
  label: string;
  group: string;
}

/** Foto yang bisa dipilih: sampul album + semua foto galeri, tanpa duplikat, terbaru dulu. */
export function collectGalleryPhotos(albums: Album[], items: GalleryItem[]): PickablePhoto[] {
  const albumTitle = new Map(albums.map((a) => [a.id, a.title]));
  const out: PickablePhoto[] = [];
  const seen = new Set<string>();
  const add = (raw: string, label: string, group: string) => {
    const url = normalizeImageUrl((raw ?? '').trim());
    if (!url || !/^(https?:\/\/|\/)/.test(url) || seen.has(url)) return;
    seen.add(url);
    out.push({ url, label, group });
  };
  const sortedItems = [...items].sort((a, b) => (b.createdAt ?? '').localeCompare(a.createdAt ?? ''));
  for (const it of sortedItems) {
    if (it.mediaType !== 'photo') continue;
    add(it.imageURL, it.caption || 'Foto galeri', albumTitle.get(it.albumId) ?? 'Galeri');
  }
  for (const a of albums) add(a.coverImage, a.title, 'Sampul album');
  return out;
}

interface GalleryPhotoPickerProps {
  open: boolean;
  title: string;
  photos: PickablePhoto[];
  /** Jumlah foto yang boleh dipilih sekaligus (1 = pilih satu). */
  max: number;
  /** URL yang sudah dipakai (ditandai, tidak bisa dipilih lagi). */
  used?: string[];
  onClose: () => void;
  onPick: (urls: string[]) => void;
}

export function GalleryPhotoPicker({ open, title, photos, max, used = [], onClose, onPick }: GalleryPhotoPickerProps) {
  const [selected, setSelected] = useState<string[]>([]);
  const [filter, setFilter] = useState('Semua');

  useEffect(() => {
    if (open) {
      setSelected([]);
      setFilter('Semua');
    }
  }, [open]);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && onClose();
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, onClose]);

  const groups = useMemo(() => ['Semua', ...Array.from(new Set(photos.map((p) => p.group)))], [photos]);
  const visible = filter === 'Semua' ? photos : photos.filter((p) => p.group === filter);

  if (!open) return null;

  const toggle = (url: string) => {
    if (max === 1) {
      setSelected([url]);
      return;
    }
    setSelected((prev) =>
      prev.includes(url) ? prev.filter((u) => u !== url) : prev.length >= max ? prev : [...prev, url]
    );
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#103629]/55 p-3 sm:p-6"
      role="dialog"
      aria-modal="true"
      aria-label={title}
      onClick={onClose}
    >
      <div
        className="w-full max-w-4xl max-h-[90vh] flex flex-col bg-white rounded-2xl shadow-xl overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-3 px-5 py-4 border-b border-[#E0D8C8]">
          <div>
            <h2 className="text-base font-bold text-[#103629]">{title}</h2>
            <p className="text-xs text-[#565B56] mt-0.5">
              {max === 1 ? 'Klik satu foto.' : `Klik foto untuk memilih (maksimal ${max}). Urutan klik = urutan tampil.`}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Tutup"
            className="p-1.5 rounded-md text-[#565B56] hover:bg-[#F5F1E8] cursor-pointer"
          >
            <IconX size={18} />
          </button>
        </div>

        {photos.length > 0 && groups.length > 2 && (
          <div className="flex gap-1.5 overflow-x-auto px-5 py-3 border-b border-[#E0D8C8]">
            {groups.map((g) => (
              <button
                key={g}
                type="button"
                onClick={() => setFilter(g)}
                className={`px-3 py-1.5 text-xs font-medium rounded-full whitespace-nowrap cursor-pointer ${
                  filter === g ? 'bg-[#174D38] text-white' : 'bg-[#F5F1E8] text-[#292D29] hover:bg-[#EDE6D6]'
                }`}
              >
                {g}
              </button>
            ))}
          </div>
        )}

        <div className="flex-1 overflow-y-auto p-5">
          {photos.length === 0 ? (
            <div className="flex flex-col items-center justify-center text-center py-14 text-sm text-[#565B56]">
              <IconPhotoFilled size={30} className="text-[#174D38]/60 mb-3" />
              Belum ada foto di Galeri. Tambahkan foto lewat menu Galeri, atau unggah langsung di formulir ini.
            </div>
          ) : (
            <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-3">
              {visible.map((p) => {
                const order = selected.indexOf(p.url);
                const isUsed = used.includes(p.url);
                return (
                  <button
                    key={p.url}
                    type="button"
                    disabled={isUsed}
                    onClick={() => toggle(p.url)}
                    aria-pressed={order >= 0}
                    className={`group relative aspect-[4/3] rounded-lg overflow-hidden border-2 text-left cursor-pointer disabled:cursor-not-allowed ${
                      order >= 0 ? 'border-[#174D38] ring-2 ring-[#D5B778]' : 'border-transparent hover:border-[#BFDCCB]'
                    }`}
                  >
                    <ImageWithFallback src={p.url} alt={p.label} className="w-full h-full" />
                    <span className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/70 to-transparent px-2 pt-6 pb-1.5 text-[11px] text-white line-clamp-1">
                      {p.label}
                    </span>
                    {order >= 0 && (
                      <span className="absolute top-2 right-2 w-6 h-6 rounded-full bg-[#174D38] text-white text-xs font-bold flex items-center justify-center">
                        {max === 1 ? <IconCheck size={14} /> : order + 1}
                      </span>
                    )}
                    {isUsed && (
                      <span className="absolute inset-0 bg-white/70 flex items-center justify-center text-[11px] font-semibold text-[#103629]">
                        Sudah dipakai
                      </span>
                    )}
                  </button>
                );
              })}
            </div>
          )}
        </div>

        <div className="flex items-center justify-between gap-3 px-5 py-3 border-t border-[#E0D8C8] bg-[#FDFCF9]">
          <span className="text-xs text-[#565B56] tabular-nums">{selected.length} dipilih</span>
          <div className="flex gap-2">
            <button
              type="button"
              onClick={onClose}
              className="px-3 py-2 text-sm font-medium text-[#292D29] bg-[#F5F1E8] hover:bg-[#EDE6D6] rounded-lg cursor-pointer"
            >
              Batal
            </button>
            <button
              type="button"
              disabled={selected.length === 0}
              onClick={() => {
                onPick(selected);
                onClose();
              }}
              className="px-4 py-2 text-sm font-semibold text-white bg-[#174D38] hover:bg-[#103629] rounded-lg disabled:opacity-50 cursor-pointer"
            >
              Pakai foto
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
