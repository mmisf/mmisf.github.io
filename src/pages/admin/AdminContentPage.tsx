import React, { useEffect, useMemo, useState } from 'react';
import { PublicLink } from '@/src/components/common/PublicLink';
import { Link, useSearchParams } from 'react-router-dom';
import { IconDeviceFloppy, IconExternalLink, IconInfoCircleFilled, IconLockFilled, IconRestore } from '@tabler/icons-react';
import { ImageUploadField } from '@/src/components/admin/ImageUploadField';
import { ConfirmDialog } from '@/src/components/common/ConfirmDialog';
import { LoadingState } from '@/src/components/common/StateViews';
import {
  getEditableValues,
  getPageDef,
  getPageFields,
  PAGE_CONTENT_SCHEMA,
  validatePageContent,
  type ContentField,
} from '@/src/config/pageContent';
import { useDataStore } from '@/src/hooks/useDataStore';
import { AdminHomepagePage } from '@/src/pages/admin/AdminHomepagePage';
import { STORAGE_PATHS } from '@/src/services/firebase';
import { formatDateID, normalizeImageUrl } from '@/src/utils/format';

const TABS = [
  { id: 'beranda', label: 'Beranda', path: '/' },
  ...PAGE_CONTENT_SCHEMA.pages.map((p) => ({ id: p.id, label: p.label, path: p.path })),
];

const inputCls =
  'w-full px-3 py-2 text-sm bg-[#FAF8F3] border border-[#E0D8C8] rounded-lg focus:outline-none focus:border-[#174D38]';

function FieldInput({
  field,
  value,
  onChange,
  isFirebaseMode,
}: {
  field: ContentField;
  value: string;
  onChange: (v: string) => void;
  isFirebaseMode: boolean;
}) {
  if (field.type === 'image') {
    return (
      <ImageUploadField
        label={field.label}
        value={value}
        onChange={onChange}
        folder={STORAGE_PATHS.homepage}
        isFirebaseMode={isFirebaseMode}
      />
    );
  }
  if (field.type === 'toggle') {
    return (
      <div>
        <label className="inline-flex items-center gap-2.5 text-sm text-[#292D29] cursor-pointer">
          <input
            type="checkbox"
            checked={value !== 'false'}
            onChange={(e) => onChange(e.target.checked ? 'true' : 'false')}
            className="w-4 h-4 accent-[#174D38]"
          />
          {field.label}
        </label>
        {field.hint && <p className="mt-1 ml-6.5 text-[11px] text-[#565B56]">{field.hint}</p>}
      </div>
    );
  }
  const over = value.length > field.max;
  return (
    <div>
      <div className="flex items-baseline justify-between gap-2 mb-1">
        <label htmlFor={`f-${field.key}`} className="block text-xs font-medium text-[#292D29]">
          {field.label}
          {field.optional && <span className="ml-1 font-normal text-[#8A8F8A]">(opsional)</span>}
        </label>
        <span className={`text-[11px] tabular-nums ${over ? 'text-[#9E2A2B]' : 'text-[#8A8F8A]'}`}>
          {value.length}/{field.max}
        </span>
      </div>
      {field.type === 'text' || field.type === 'url' ? (
        <input
          id={`f-${field.key}`}
          type={field.type === 'url' ? 'url' : 'text'}
          value={value}
          onChange={(e) => onChange(e.target.value)}
          className={inputCls}
        />
      ) : (
        <textarea
          id={`f-${field.key}`}
          rows={field.type === 'lines' ? 5 : Math.min(8, Math.max(2, Math.ceil(field.max / 300)))}
          value={value}
          onChange={(e) => onChange(e.target.value)}
          className={inputCls}
        />
      )}
      {field.hint && <p className="mt-1 text-[11px] text-[#565B56]">{field.hint}</p>}
    </div>
  );
}

function PageContentEditor({ pageId, onDirtyChange }: { pageId: string; onDirtyChange: (dirty: boolean) => void }) {
  const { pageContents, savePageContent, dataSource } = useDataStore();
  const isFirebaseMode = dataSource === 'firebase';
  const def = getPageDef(pageId)!;
  const stored = pageContents[pageId];
  const savedValues = useMemo(() => getEditableValues(pageId, stored), [pageId, stored]);

  const [values, setValues] = useState<Record<string, string>>(savedValues);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [confirmReset, setConfirmReset] = useState(false);

  useEffect(() => {
    setValues(savedValues);
    setError(null);
  }, [savedValues]);

  const dirty = useMemo(() => JSON.stringify(values) !== JSON.stringify(savedValues), [values, savedValues]);
  useEffect(() => onDirtyChange(dirty), [dirty, onDirtyChange]);

  async function handleSave(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    const cleaned = { ...values };
    for (const f of getPageFields(pageId)) {
      if (f.type === 'image' || f.type === 'url') cleaned[f.key] = normalizeImageUrl(cleaned[f.key]);
    }
    const message = validatePageContent(pageId, cleaned);
    if (message) {
      setError(message);
      return;
    }
    try {
      setSaving(true);
      await savePageContent(pageId, cleaned);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Gagal menyimpan konten halaman.');
    } finally {
      setSaving(false);
    }
  }

  const updatedAt = typeof stored?.updatedAt === 'string' ? stored.updatedAt : '';

  return (
    <form onSubmit={handleSave} noValidate className="space-y-6 pb-24">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <p className="text-sm text-[#565B56]">
          Halaman <strong className="text-[#103629]">{def.label}</strong>
          {updatedAt ? (
            <span className="block text-xs mt-1">Terakhir disimpan: {formatDateID(updatedAt)}</span>
          ) : (
            <span className="block text-xs mt-1">Belum pernah diubah — menampilkan isi bawaan.</span>
          )}
        </p>
        <PublicLink
          to={def.path}
          newTab
          className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#174D38] editorial-link whitespace-nowrap"
        >
          Lihat halaman <IconExternalLink size={15} />
        </PublicLink>
      </div>

      {def.groups.map((group) => (
        <section key={group.title} className="bg-white border border-[#E0D8C8] rounded-xl">
          <div className="px-5 py-4 border-b border-[#E0D8C8]">
            <h2 className="text-base font-bold text-[#103629]">{group.title}</h2>
          </div>
          <div className="p-5 space-y-4">
            {group.fields.map((field) => (
              <FieldInput
                key={field.key}
                field={field}
                value={values[field.key] ?? ''}
                onChange={(v) => setValues((prev) => ({ ...prev, [field.key]: v }))}
                isFirebaseMode={isFirebaseMode}
              />
            ))}
          </div>
        </section>
      ))}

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
              setValues(savedValues);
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
        description={`Formulir halaman ${def.label} akan diisi ulang dengan isi bawaan. Perubahan baru tersimpan setelah Anda klik Simpan.`}
        confirmLabel="Isi ulang"
        onCancel={() => setConfirmReset(false)}
        onConfirm={() => {
          setValues(getEditableValues(pageId, null));
          setConfirmReset(false);
        }}
      />
    </form>
  );
}

export function AdminContentPage() {
  const { currentUser, dataSource, loading } = useDataStore();
  const isFirebaseMode = dataSource === 'firebase';
  const canEdit = !isFirebaseMode || currentUser?.role === 'super_admin';
  const [params, setParams] = useSearchParams();
  const requested = params.get('halaman') ?? 'beranda';
  const active = TABS.some((t) => t.id === requested) ? requested : 'beranda';
  const [dirty, setDirty] = useState(false);

  // Peringatan bila menutup tab browser dengan perubahan yang belum disimpan.
  useEffect(() => {
    if (!dirty) return;
    const handler = (e: BeforeUnloadEvent) => e.preventDefault();
    window.addEventListener('beforeunload', handler);
    return () => window.removeEventListener('beforeunload', handler);
  }, [dirty]);

  function switchTab(id: string) {
    if (id === active) return;
    if (dirty && !window.confirm('Ada perubahan yang belum disimpan. Tinggalkan halaman ini?')) return;
    setDirty(false);
    setParams({ halaman: id });
  }

  if (loading) return <LoadingState label="Memuat konten halaman..." />;

  if (!canEdit) {
    return (
      <div className="bg-white border border-[#E0D8C8] rounded-xl p-6 flex items-start gap-3 text-sm text-[#565B56]">
        <IconLockFilled size={18} className="text-[#174D38] shrink-0 mt-0.5" />
        <p>
          Hanya <strong className="text-[#103629]">Super Admin</strong> yang dapat mengubah konten halaman.
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex items-start gap-2.5 p-4 bg-[#FAF8F3] border border-[#E0D8C8] rounded-xl text-xs text-[#565B56] leading-relaxed">
        <IconInfoCircleFilled size={16} className="text-[#987838] shrink-0 mt-0.5" />
        <div>
          <p>
            Nama organisasi, lokasi, deskripsi singkat, dan kontak diatur di{' '}
            <Link to="/admin/pengaturan" className="font-semibold text-[#174D38] underline">
              Pengaturan Umum
            </Link>
            . Di teks halaman, Anda bisa memakai penanda berikut yang otomatis diganti:
          </p>
          <p className="mt-1.5 flex flex-wrap gap-x-4 gap-y-1">
            {Object.entries(PAGE_CONTENT_SCHEMA.tokens).map(([token, desc]) => (
              <span key={token}>
                <code className="px-1 py-0.5 bg-white border border-[#E0D8C8] rounded text-[#103629]">{token}</code>{' '}
                {desc}
              </span>
            ))}
          </p>
        </div>
      </div>

      <nav aria-label="Pilih halaman" className="flex flex-wrap gap-1.5 border-b border-[#E0D8C8] pb-3">
        {TABS.map((tab) => (
          <button
            key={tab.id}
            type="button"
            onClick={() => switchTab(tab.id)}
            aria-current={tab.id === active ? 'page' : undefined}
            className={`px-3.5 py-1.5 text-sm rounded-lg cursor-pointer transition-colors ${
              tab.id === active
                ? 'bg-[#174D38] text-white font-semibold'
                : 'bg-white border border-[#E0D8C8] text-[#292D29] hover:border-[#174D38]'
            }`}
          >
            {tab.label}
          </button>
        ))}
      </nav>

      {active === 'beranda' ? (
        <AdminHomepagePage key="beranda" onDirtyChange={setDirty} />
      ) : (
        <PageContentEditor key={active} pageId={active} onDirtyChange={setDirty} />
      )}
    </div>
  );
}
