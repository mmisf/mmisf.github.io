import React, { useEffect, useMemo, useState } from 'react';
import { PublicLink } from '@/src/components/common/PublicLink';
import { IconDeviceFloppy, IconExternalLink, IconLockFilled, IconRestore } from '@tabler/icons-react';
import { ImageUploadField } from '@/src/components/admin/ImageUploadField';
import { ConfirmDialog } from '@/src/components/common/ConfirmDialog';
import { LoadingState, PreviewDataNotice } from '@/src/components/common/StateViews';
import {
  DEFAULT_HOMEPAGE_CONTENT,
  HOMEPAGE_LIMITS,
  mergeHomepageContent,
  validateHomepageContent,
} from '@/src/config/homepage';
import { useDataStore } from '@/src/hooks/useDataStore';
import { STORAGE_PATHS } from '@/src/services/firebase';
import type { HomepageContent } from '@/src/types/models';
import { formatDateID, normalizeImageUrl } from '@/src/utils/format';

type Draft = Omit<HomepageContent, 'updatedAt'>;

function toDraft(c: HomepageContent): Draft {
  const { updatedAt: _u, ...rest } = c;
  return { ...rest, values: rest.values.map((v) => ({ ...v })) };
}

const inputCls =
  'w-full px-3 py-2 text-sm bg-[#FAF8F3] border border-[#E0D8C8] rounded-lg focus:outline-none focus:border-[#174D38]';

function Field({
  label,
  hint,
  value,
  onChange,
  max,
  multiline = 0,
}: {
  label: string;
  hint?: string;
  value: string;
  onChange: (v: string) => void;
  max: number;
  multiline?: number;
}) {
  return (
    <div>
      <div className="flex items-baseline justify-between gap-2 mb-1">
        <label className="block text-xs font-medium text-[#292D29]">{label}</label>
        <span className={`text-[11px] tabular-nums ${value.length > max ? 'text-[#9E2A2B]' : 'text-[#8A8F8A]'}`}>
          {value.length}/{max}
        </span>
      </div>
      {multiline ? (
        <textarea rows={multiline} value={value} onChange={(e) => onChange(e.target.value)} className={inputCls} />
      ) : (
        <input value={value} onChange={(e) => onChange(e.target.value)} className={inputCls} />
      )}
      {hint && <p className="mt-1 text-[11px] text-[#565B56]">{hint}</p>}
    </div>
  );
}

function Section({ title, description, children }: { title: string; description: string; children: React.ReactNode }) {
  return (
    <section className="bg-white border border-[#E0D8C8] rounded-xl">
      <div className="px-5 py-4 border-b border-[#E0D8C8]">
        <h2 className="text-base font-bold text-[#103629]">{title}</h2>
        <p className="text-xs text-[#565B56] mt-0.5">{description}</p>
      </div>
      <div className="p-5 space-y-4">{children}</div>
    </section>
  );
}

export function AdminHomepagePage({ onDirtyChange }: { onDirtyChange?: (dirty: boolean) => void } = {}) {
  const { homepageContent, saveHomepageContent, currentUser, dataSource, loading, notify } = useDataStore();
  const isFirebaseMode = dataSource === 'firebase';
  const canEdit = !isFirebaseMode || currentUser?.role === 'super_admin';

  const [draft, setDraft] = useState<Draft>(() => toDraft(homepageContent));
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [confirmReset, setConfirmReset] = useState(false);

  // Muat ulang draf saat data dari server berubah (mis. setelah memuat atau menyimpan).
  useEffect(() => {
    setDraft(toDraft(homepageContent));
  }, [homepageContent]);

  const dirty = useMemo(
    () => JSON.stringify(draft) !== JSON.stringify(toDraft(homepageContent)),
    [draft, homepageContent]
  );
  useEffect(() => onDirtyChange?.(dirty), [dirty, onDirtyChange]);

  const set = <K extends keyof Draft>(key: K, value: Draft[K]) => setDraft((d) => ({ ...d, [key]: value }));
  const setValue = (idx: number, key: 'title' | 'description', value: string) =>
    setDraft((d) => ({ ...d, values: d.values.map((v, i) => (i === idx ? { ...v, [key]: value } : v)) }));

  async function handleSave(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    const cleaned: Draft = { ...draft, heroImage: normalizeImageUrl(draft.heroImage) };
    const message = validateHomepageContent(cleaned);
    if (message) {
      setError(message);
      return;
    }
    try {
      setSaving(true);
      await saveHomepageContent(cleaned);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Gagal menyimpan tampilan Beranda.');
    } finally {
      setSaving(false);
    }
  }

  if (loading) return <LoadingState label="Memuat isi Beranda..." />;

  if (!canEdit) {
    return (
      <div className="bg-white border border-[#E0D8C8] rounded-xl p-6 flex items-start gap-3 text-sm text-[#565B56]">
        <IconLockFilled size={18} className="text-[#174D38] shrink-0 mt-0.5" />
        <p>
          Hanya <strong className="text-[#103629]">Super Admin</strong> yang dapat mengubah tampilan Beranda.
        </p>
      </div>
    );
  }

  const L = HOMEPAGE_LIMITS;

  return (
    <form onSubmit={handleSave} noValidate className="space-y-6 pb-24">
      <PreviewDataNotice compact />

      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <p className="text-sm text-[#565B56]">
          Ubah foto dan teks halaman depan. Kegiatan, artikel, galeri, dan program tetap diatur dari menunya
          masing-masing.
          {homepageContent.updatedAt && (
            <span className="block text-xs mt-1">Terakhir disimpan: {formatDateID(homepageContent.updatedAt)}</span>
          )}
        </p>
        <PublicLink
          to="/"
          newTab
          className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#174D38] editorial-link whitespace-nowrap"
        >
          Lihat Beranda <IconExternalLink size={15} />
        </PublicLink>
      </div>

      <Section title="Bagian Utama (Hero)" description="Bagian paling atas Beranda: foto besar dan deskripsi singkat.">
        <ImageUploadField
          label="Foto utama"
          value={draft.heroImage}
          onChange={(v) => set('heroImage', v)}
          folder={STORAGE_PATHS.homepage}
          isFirebaseMode={isFirebaseMode}
          onUploaded={() => notify('Foto berhasil diunggah. Klik Simpan untuk menerapkannya.', 'info')}
        />
        <Field
          label="Teks alternatif foto"
          hint="Dibacakan pembaca layar dan tampil bila foto gagal dimuat."
          value={draft.heroImageAlt}
          onChange={(v) => set('heroImageAlt', v)}
          max={L.heroImageAlt[1]}
        />
        <Field
          label="Keterangan di atas foto"
          hint="Kosongkan untuk menyembunyikan."
          value={draft.heroCaption}
          onChange={(v) => set('heroCaption', v)}
          max={L.heroCaption[1]}
        />
        <Field
          label="Deskripsi utama"
          value={draft.heroDescription}
          onChange={(v) => set('heroDescription', v)}
          max={L.heroDescription[1]}
          multiline={3}
        />
      </Section>

      <Section title="Tentang Organisasi" description="Bagian pengenalan singkat di bawah hero.">
        <Field label="Judul" value={draft.introTitle} onChange={(v) => set('introTitle', v)} max={L.introTitle[1]} />
        <Field
          label="Paragraf 1"
          value={draft.introParagraph1}
          onChange={(v) => set('introParagraph1', v)}
          max={L.introParagraph[1]}
          multiline={4}
        />
        <Field
          label="Paragraf 2"
          value={draft.introParagraph2}
          onChange={(v) => set('introParagraph2', v)}
          max={L.introParagraph[1]}
          multiline={4}
        />
      </Section>

      <Section title="Nilai-Nilai Utama" description="Empat nilai organisasi yang ditampilkan berjajar.">
        <Field label="Judul bagian" value={draft.valuesTitle} onChange={(v) => set('valuesTitle', v)} max={L.valuesTitle[1]} />
        <Field
          label="Catatan di samping judul"
          hint="Kosongkan untuk menyembunyikan."
          value={draft.valuesNote}
          onChange={(v) => set('valuesNote', v)}
          max={L.valuesNote[1]}
          multiline={2}
        />
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {draft.values.map((val, idx) => (
            <div key={idx} className="border border-[#E0D8C8] rounded-lg p-4 space-y-3 bg-[#FDFCF9]">
              <p className="text-sm font-bold text-[#987838] tabular-nums">{String(idx + 1).padStart(2, '0')}</p>
              <Field label="Judul" value={val.title} onChange={(v) => setValue(idx, 'title', v)} max={L.valueTitle[1]} />
              <Field
                label="Deskripsi"
                value={val.description}
                onChange={(v) => setValue(idx, 'description', v)}
                max={L.valueDescription[1]}
                multiline={3}
              />
            </div>
          ))}
        </div>
      </Section>

      <Section title="Ajakan Bergabung" description="Bagian hijau tua di bawah halaman sebelum footer.">
        <Field label="Judul" value={draft.ctaTitle} onChange={(v) => set('ctaTitle', v)} max={L.ctaTitle[1]} />
        <Field label="Teks" value={draft.ctaText} onChange={(v) => set('ctaText', v)} max={L.ctaText[1]} multiline={3} />
      </Section>

      <div className="fixed bottom-0 right-0 left-0 lg:left-64 z-30 bg-white/95 backdrop-blur border-t border-[#E0D8C8] px-4 sm:px-6 py-3 flex flex-wrap items-center justify-between gap-3">
        <div className="text-xs min-h-[1rem]">
          {error ? (
            <span role="alert" className="text-[#9E2A2B]">{error}</span>
          ) : dirty ? (
            <span className="text-[#987838] font-medium">Ada perubahan yang belum disimpan.</span>
          ) : (
            <span className="text-[#565B56]">Semua perubahan tersimpan.</span>
          )}
        </div>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setConfirmReset(true)}
            className="inline-flex items-center gap-1.5 px-3 py-2 text-sm font-medium text-[#292D29] bg-[#F5F1E8] hover:bg-[#EDE6D6] rounded-lg cursor-pointer"
          >
            <IconRestore size={16} />
            Isi bawaan
          </button>
          <button
            type="button"
            disabled={!dirty || saving}
            onClick={() => {
              setDraft(toDraft(homepageContent));
              setError(null);
            }}
            className="px-3 py-2 text-sm font-medium text-[#292D29] bg-[#F5F1E8] hover:bg-[#EDE6D6] rounded-lg disabled:opacity-50 cursor-pointer"
          >
            Batalkan
          </button>
          <button
            type="submit"
            disabled={!dirty || saving}
            className="inline-flex items-center gap-1.5 px-4 py-2 text-sm font-semibold text-white bg-[#174D38] hover:bg-[#103629] rounded-lg disabled:opacity-50 cursor-pointer"
          >
            <IconDeviceFloppy size={16} />
            {saving ? 'Menyimpan...' : 'Simpan'}
          </button>
        </div>
      </div>

      <ConfirmDialog
        open={confirmReset}
        title="Kembalikan isi bawaan?"
        description="Formulir akan diisi ulang dengan teks dan foto bawaan. Perubahan baru tersimpan setelah Anda klik Simpan."
        confirmLabel="Isi ulang"
        onCancel={() => setConfirmReset(false)}
        onConfirm={() => {
          setDraft(toDraft(mergeHomepageContent(DEFAULT_HOMEPAGE_CONTENT)));
          setConfirmReset(false);
        }}
      />
    </form>
  );
}
