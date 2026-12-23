import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import { GalleryPhotoPicker, collectGalleryPhotos } from '@/src/components/admin/GalleryPhotoPicker';
import type { Album, GalleryItem } from '@/src/types/models';

const album = (id: string, coverImage: string): Album => ({
  id, title: `Album ${id}`, category: 'Kegiatan', description: '', coverImage, date: '2026-01-01', createdAt: '2026-01-01',
});
const item = (id: string, imageURL: string, createdAt: string, mediaType: 'photo' | 'video' = 'photo'): GalleryItem => ({
  id, albumId: 'A', mediaType, category: 'Kegiatan', imageURL, caption: `Foto ${id}`, createdAt,
});

describe('pilih foto hero dari Galeri', () => {
  it('mengumpulkan foto galeri (terbaru dulu) + sampul album, tanpa video/duplikat/URL tidak aman', () => {
    const photos = collectGalleryPhotos(
      [album('A', '/cover.jpg'), album('B', '/x1.jpg')],
      [
        item('1', '/x1.jpg', '2026-01-01'),
        item('2', '/x2.jpg', '2026-03-01'),
        item('3', '/v.jpg', '2026-04-01', 'video'),
        item('4', 'javascript:alert(1)', '2026-05-01'),
      ]
    );
    expect(photos.map((p) => p.url)).toEqual(['/x2.jpg', '/x1.jpg', '/cover.jpg']);
    expect(photos[0].group).toBe('Album A');
    expect(photos[2].group).toBe('Sampul album');
  });
  it('link halaman Google Drive diubah jadi link gambar', () => {
    const [p] = collectGalleryPhotos([], [item('1', 'https://drive.google.com/file/d/ABCdef123456/view', '2026-01-01')]);
    expect(p.url).toBe('https://lh3.googleusercontent.com/d/ABCdef123456');
  });
  it('tertutup → tidak menampilkan apa pun; galeri kosong → pesan petunjuk', () => {
    const noop = () => {};
    expect(renderToStaticMarkup(<GalleryPhotoPicker open={false} title="x" photos={[]} max={1} onClose={noop} onPick={noop} />)).toBe('');
    expect(
      renderToStaticMarkup(<GalleryPhotoPicker open title="Pilih" photos={[]} max={3} onClose={noop} onPick={noop} />)
    ).toContain('Belum ada foto di Galeri');
  });
});
