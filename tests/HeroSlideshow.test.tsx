import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import { HeroSlideshow } from '@/src/components/common/HeroSlideshow';

describe('HeroSlideshow', () => {
  it('satu foto: tanpa tombol geser', () => {
    const html = renderToStaticMarkup(<HeroSlideshow images={['/a.jpg']} alt="Foto" variant="banner" />);
    expect(html).toContain('src="/a.jpg"');
    expect(html).not.toContain('Foto berikutnya');
  });
  it('banner beberapa foto: tombol geser, titik per foto, penghitung, dan zoom pada foto aktif', () => {
    const html = renderToStaticMarkup(<HeroSlideshow images={['/a.jpg', '/b.jpg', '/c.jpg']} alt="Foto" variant="banner" />);
    expect(html).toContain('Foto berikutnya');
    expect(html).toContain('Foto sebelumnya');
    expect(html.match(/Tampilkan foto \d/g)).toHaveLength(3);
    expect(html).toContain('01 / 03');
    expect(html).toContain('hero-kenburns');
    // Foto ketiga belum dimuat di awal (hemat kuota).
    expect(html).not.toContain('src="/c.jpg"');
  });
  it('selama konten belum siap: blok kosong, bukan foto', () => {
    const html = renderToStaticMarkup(<HeroSlideshow images={['/a.jpg', '/b.jpg']} alt="Foto" pending />);
    expect(html).not.toContain('<img');
    expect(html).toContain('animate-pulse');
  });
});
