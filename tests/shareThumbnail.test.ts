/** Memastikan thumbnail berbagi link tetap terpasang dengan benar. */
import { readFileSync, statSync } from 'node:fs';
import { describe, expect, it } from 'vitest';

const html = readFileSync('index.html', 'utf8');
const meta = (attr: string, key: string) =>
  html.match(new RegExp(`<meta\\s+${attr}="${key}"\\s+content="([^"]+)"`))?.[1];

describe('thumbnail berbagi link (Open Graph)', () => {
  it('og:image & twitter:image memakai alamat lengkap https ke file di public/', () => {
    const og = meta('property', 'og:image');
    expect(og).toBe('https://mmisf.my.id/og-image.jpg');
    expect(meta('name', 'twitter:image')).toBe(og);
    expect(meta('property', 'og:url')).toBe('https://mmisf.my.id/');
  });
  it('ukuran gambar 1200×630 dan file cukup kecil untuk WhatsApp', () => {
    expect(meta('property', 'og:image:width')).toBe('1200');
    expect(meta('property', 'og:image:height')).toBe('630');
    const buf = readFileSync('public/og-image.jpg');
    expect(buf[0]).toBe(0xff);
    expect(buf[1]).toBe(0xd8); // JPEG
    // Cari penanda SOF0/SOF2 untuk membaca dimensi sebenarnya.
    let i = 2;
    while (i < buf.length) {
      const marker = buf[i + 1];
      const len = buf.readUInt16BE(i + 2);
      if (marker === 0xc0 || marker === 0xc2) {
        expect(buf.readUInt16BE(i + 5)).toBe(630);
        expect(buf.readUInt16BE(i + 7)).toBe(1200);
        break;
      }
      i += 2 + len;
    }
    expect(statSync('public/og-image.jpg').size).toBeLessThan(300 * 1024);
  });
});
