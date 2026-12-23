const ID_MONTHS = [
  'Januari',
  'Februari',
  'Maret',
  'April',
  'Mei',
  'Juni',
  'Juli',
  'Agustus',
  'September',
  'Oktober',
  'November',
  'Desember',
];

export function formatDateID(iso: string | null | undefined): string {
  if (!iso) return 'Belum diterbitkan';
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return iso;
  return `${date.getDate()} ${ID_MONTHS[date.getMonth()]} ${date.getFullYear()}`;
}

export function formatDateTimeID(iso: string | null | undefined): string {
  if (!iso) return '-';
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return iso;
  const hours = String(date.getHours()).padStart(2, '0');
  const minutes = String(date.getMinutes()).padStart(2, '0');
  return `${date.getDate()} ${ID_MONTHS[date.getMonth()]} ${date.getFullYear()}, ${hours}:${minutes} WIB`;
}

export function formatTimeRangeID(startIso: string, endIso: string): string {
  const start = new Date(startIso);
  const end = new Date(endIso);
  if (Number.isNaN(start.getTime())) return '-';
  const sh = String(start.getHours()).padStart(2, '0');
  const sm = String(start.getMinutes()).padStart(2, '0');
  if (Number.isNaN(end.getTime())) return `${sh}:${sm} WIB`;
  const eh = String(end.getHours()).padStart(2, '0');
  const em = String(end.getMinutes()).padStart(2, '0');
  return `${sh}:${sm} – ${eh}:${em} WIB`;
}

export function slugify(text: string): string {
  return text
    .toLowerCase()
    .trim()
    .replace(/[^\w\s-]/g, '')
    .replace(/[\s_-]+/g, '-')
    .replace(/^-+|-+$/g, '');
}

export function getInitials(name: string): string {
  const cleaned = name.replace(/\[|\]|\(.*?\)/g, '').trim();
  const parts = cleaned.split(/\s+/).filter(Boolean);
  if (parts.length === 0) return 'SF';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[1][0]}`.toUpperCase();
}

export function isUpcomingEvent(startIso: string, endIso?: string): boolean {
  const target = endIso ? new Date(endIso) : new Date(startIso);
  return target.getTime() >= Date.now();
}

export function generateId(prefix: string): string {
  return `${prefix}-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
}

export function isValidEmail(value: string): boolean {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value.trim());
}

export function isValidPhone(value: string): boolean {
  const digits = value.replace(/\D/g, '');
  return digits.length >= 9 && digits.length <= 15;
}

/**
 * Mengubah link halaman Google Drive menjadi link gambar langsung yang bisa ditampilkan di <img>.
 * Contoh yang dikenali:
 *   https://drive.google.com/file/d/<ID>/view?usp=sharing
 *   https://drive.google.com/open?id=<ID>
 *   https://drive.google.com/uc?export=view&id=<ID>
 *   https://drive.google.com/thumbnail?id=<ID>
 * Link lain dikembalikan apa adanya (sudah di-trim).
 * Berkas Drive tetap harus dibagikan "Siapa saja yang memiliki link".
 */
export function normalizeImageUrl(url: string | null | undefined): string {
  const value = (url ?? '').trim();
  if (!value) return '';
  const m =
    value.match(/^https?:\/\/drive\.google\.com\/file\/d\/([A-Za-z0-9_-]{10,})/) ||
    value.match(/^https?:\/\/drive\.google\.com\/(?:open|uc|thumbnail)\?(?:[^#]*&)?id=([A-Za-z0-9_-]{10,})/) ||
    value.match(/^https?:\/\/docs\.google\.com\/uc\?(?:[^#]*&)?id=([A-Za-z0-9_-]{10,})/);
  return m ? `https://lh3.googleusercontent.com/d/${m[1]}` : value;
}

/**
 * Daftar alamat gambar untuk dicoba berurutan. Untuk gambar Google Drive, alamat cadangan
 * `drive.google.com/thumbnail` dicoba bila `lh3.googleusercontent.com` gagal dimuat
 * (mis. diblokir pengaturan privasi browser).
 */
export function imageCandidates(url: string | null | undefined): string[] {
  const primary = normalizeImageUrl(url);
  if (!primary) return [];
  const m = primary.match(/^https:\/\/lh3\.googleusercontent\.com\/d\/([A-Za-z0-9_-]+)/);
  return m ? [primary, `https://drive.google.com/thumbnail?id=${m[1]}&sz=w2000`] : [primary];
}

/**
 * Mengubah isian Instagram di Pengaturan ("@akun", "akun", "instagram.com/akun",
 * atau link profil lengkap) menjadi link profil + label "@akun".
 * Mengembalikan null bila isian bukan nama akun yang valid (mis. teks placeholder).
 */
export function instagramProfile(raw: string | null | undefined): { href: string; label: string } | null {
  const value = (raw ?? '').trim();
  if (!value) return null;
  const fromUrl = value.match(/^(?:https?:\/\/)?(?:www\.|m\.)?(?:instagram\.com|instagr\.am)\/([A-Za-z0-9._]{1,30})\/?(?:[?#].*)?$/i);
  const fromHandle = value.match(/^@?([A-Za-z0-9._]{1,30})$/);
  const username = (fromUrl ?? fromHandle)?.[1];
  if (!username || /^(p|reel|reels|explore|stories|accounts)$/i.test(username) || /^\.|\.$|\.\./.test(username)) {
    return null;
  }
  return { href: `https://www.instagram.com/${username}/`, label: `@${username}` };
}

/** Link WhatsApp (wa.me) dari nomor seperti "0812-3456-7890", "+62 812…", atau "62812…". */
export function whatsappLink(raw: string | null | undefined): string | null {
  const value = (raw ?? '').trim();
  if (!value || /[A-Za-z[\]]/.test(value)) return null;
  let digits = value.replace(/\D/g, '');
  if (digits.startsWith('0')) digits = `62${digits.slice(1)}`;
  else if (digits.startsWith('8')) digits = `62${digits}`;
  if (digits.length < 10 || digits.length > 15) return null;
  return `https://wa.me/${digits}`;
}

/** Link email (mailto:) bila alamatnya valid. */
export function emailLink(raw: string | null | undefined): string | null {
  const value = (raw ?? '').trim();
  return value && isValidEmail(value) ? `mailto:${value}` : null;
}

/** Link pencarian Google Maps untuk alamat/lokasi. Teks placeholder ("[...]") tidak ditautkan. */
export function mapsLink(raw: string | null | undefined): string | null {
  const value = (raw ?? '').trim();
  if (!value || value.startsWith('[')) return null;
  return `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(value)}`;
}

/** true bila URL adalah link Google Maps (termasuk link pendek maps.app.goo.gl). */
export function isGoogleMapsUrl(raw: string | null | undefined): boolean {
  const value = (raw ?? '').trim();
  return /^https:\/\/(maps\.app\.goo\.gl|goo\.gl\/maps|maps\.google\.[a-z.]+|(www\.)?google\.[a-z.]+\/maps)(\/|\?|$)/i.test(value);
}

/**
 * Link lokasi sekretariat: link Google Maps dari Pengaturan → link bawaan →
 * pencarian Maps berdasarkan alamat → berdasarkan lokasi.
 */
export function addressMapLink(
  settings: { mapsUrl?: string; address?: string } | null | undefined,
  fallbackMapsUrl: string,
  location: string
): string | null {
  if (isGoogleMapsUrl(settings?.mapsUrl)) return settings!.mapsUrl!.trim();
  if (isGoogleMapsUrl(fallbackMapsUrl)) return fallbackMapsUrl.trim();
  return mapsLink(settings?.address) ?? mapsLink(location);
}
