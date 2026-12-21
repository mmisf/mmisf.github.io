import schemaJson from '@/src/config/pageContent.schema.json';
import { SITE_CONFIG } from '@/src/config/site';

/**
 * Konten halaman publik yang dapat diedit Super Admin (koleksi `siteContent/{pageId}`).
 * Sumber tunggal: pageContent.schema.json — dipakai untuk isi bawaan, form editor,
 * dan aturan Firestore (scripts/generate-content-rules.mjs).
 */

export type ContentFieldType = 'text' | 'textarea' | 'lines' | 'image' | 'url' | 'toggle';

export interface ContentField {
  key: string;
  label: string;
  type: ContentFieldType;
  max: number;
  default: string;
  /** true = boleh dikosongkan (bagian disembunyikan). false = kosong → pakai isi bawaan. */
  optional?: boolean;
  hint?: string;
}

export interface ContentGroup {
  title: string;
  fields: ContentField[];
}

export interface ContentPage {
  id: string;
  label: string;
  path: string;
  groups: ContentGroup[];
}

interface ContentSchema {
  version: number;
  tokens: Record<string, string>;
  pages: ContentPage[];
}

export const PAGE_CONTENT_SCHEMA = schemaJson as ContentSchema;

export type PageId =
  | 'about'
  | 'programs'
  | 'events'
  | 'articles'
  | 'gallery'
  | 'organization'
  | 'join'
  | 'contact'
  | 'branding'
  | 'navigation';

export const PAGE_IDS = PAGE_CONTENT_SCHEMA.pages.map((p) => p.id) as PageId[];

export function getPageDef(pageId: string): ContentPage | undefined {
  return PAGE_CONTENT_SCHEMA.pages.find((p) => p.id === pageId);
}

export function getPageFields(pageId: string): ContentField[] {
  return getPageDef(pageId)?.groups.flatMap((g) => g.fields) ?? [];
}

/** Identitas organisasi (dari Pengaturan Umum) untuk penanda {name}, {location}, dst. */
export interface SiteIdentity {
  name: string;
  shortName: string;
  location: string;
  locationShort: string;
  description: string;
}

export const DEFAULT_IDENTITY: SiteIdentity = {
  name: SITE_CONFIG.name,
  shortName: SITE_CONFIG.shortName,
  location: SITE_CONFIG.locationFull,
  locationShort: SITE_CONFIG.locationShort,
  description: SITE_CONFIG.heroDescription,
};

/** Dua bagian pertama lokasi: "Sorowajan, Bantul, DIY, Indonesia" → "Sorowajan, Bantul". */
export function shortenLocation(location: string): string {
  const parts = location.split(',').map((p) => p.trim()).filter(Boolean);
  return parts.slice(0, 2).join(', ') || location;
}

export function fillTokens(text: string, identity: SiteIdentity): string {
  return text
    .replaceAll('{name}', identity.name)
    .replaceAll('{shortName}', identity.shortName)
    .replaceAll('{locationShort}', identity.locationShort)
    .replaceAll('{location}', identity.location)
    .replaceAll('{description}', identity.description)
    .replaceAll('{year}', String(new Date().getFullYear()));
}

/** Nilai mentah untuk form editor: data tersimpan, atau isi bawaan bila belum ada. */
export function getEditableValues(pageId: string, stored: Record<string, unknown> | null | undefined): Record<string, string> {
  const out: Record<string, string> = {};
  for (const f of getPageFields(pageId)) {
    const v = stored?.[f.key];
    out[f.key] = typeof v === 'string' ? v : f.default;
  }
  return out;
}

/**
 * Nilai siap tampil: data tersimpan digabung isi bawaan, lalu penanda diisi identitas.
 * Field wajib yang kosong memakai isi bawaan; field opsional yang kosong tetap kosong (disembunyikan).
 */
export function resolvePageContent(
  pageId: string,
  stored: Record<string, unknown> | null | undefined,
  identity: SiteIdentity = DEFAULT_IDENTITY
): Record<string, string> {
  const out: Record<string, string> = {};
  for (const f of getPageFields(pageId)) {
    const v = stored?.[f.key];
    let value = typeof v === 'string' ? v : f.default;
    if (!f.optional && !value.trim()) value = f.default;
    out[f.key] = fillTokens(value, identity);
  }
  return out;
}

/** Validasi klien (cermin aturan Firestore). Mengembalikan pesan error pertama atau null. */
export function validatePageContent(pageId: string, values: Record<string, string>): string | null {
  const fields = getPageFields(pageId);
  if (!fields.length) return 'Halaman tidak dikenal.';
  for (const f of fields) {
    const v = values[f.key] ?? '';
    if (f.type === 'toggle') {
      if (v !== 'true' && v !== 'false') return `${f.label} tidak valid.`;
      continue;
    }
    if (v.length > f.max) return `${f.label} maksimal ${f.max} karakter.`;
    if (!f.optional && !v.trim()) return `${f.label} wajib diisi.`;
    if ((f.type === 'image' || f.type === 'url') && v && !/^(https?:\/\/|\/)/.test(v)) {
      return `${f.label} harus diawali https://, http://, atau /.`;
    }
  }
  return null;
}

/** "Satu butir per baris" → daftar tanpa baris kosong. */
export function splitLines(text: string): string[] {
  return text.split('\n').map((l) => l.trim()).filter(Boolean);
}
