import { useRef, useState } from 'react';
import { IconPhotoUp } from '@tabler/icons-react';
import { getMaxUploadMB } from '@/src/config/media';
import { uploadMediaFile, validateUploadFile, type StorageFolder } from '@/src/services/firebase';
import { normalizeImageUrl } from '@/src/utils/format';

interface ImageUploadFieldProps {
  label: string;
  value: string;
  onChange: (url: string) => void;
  folder: StorageFolder;
  /** true saat mode Firebase aktif; di mode pratinjau upload dinonaktifkan. */
  isFirebaseMode: boolean;
  onUploaded?: () => void;
}

/** Isian URL gambar + tombol unggah (Google Drive / Firebase Storage sesuai konfigurasi). */
export function ImageUploadField({
  label,
  value,
  onChange,
  folder,
  isFirebaseMode,
  onUploaded,
}: ImageUploadFieldProps) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [uploading, setUploading] = useState(false);
  const [progress, setProgress] = useState(0);
  const [error, setError] = useState<string | null>(null);
  const [previewFailedFor, setPreviewFailedFor] = useState<string | null>(null);

  async function handleFile(file: File) {
    setError(null);
    const validation = validateUploadFile(file);
    if (validation) {
      setError(validation);
      return;
    }
    if (!isFirebaseMode) {
      setError('Unggah gambar hanya tersedia saat website terhubung ke Firebase. Di mode pratinjau, isi URL gambar.');
      return;
    }
    setUploading(true);
    setProgress(0);
    try {
      const result = await uploadMediaFile({ folder, file, onProgress: setProgress });
      onChange(result.downloadURL);
      onUploaded?.();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Gagal mengunggah gambar.');
    } finally {
      setUploading(false);
      if (inputRef.current) inputRef.current.value = '';
    }
  }

  return (
    <div>
      <label className="block text-xs font-medium text-[#292D29] mb-1">{label}</label>
      <div className="flex gap-2">
        <input
          type="text"
          value={value}
          onChange={(e) => onChange(e.target.value)}
          onBlur={() => onChange(normalizeImageUrl(value))}
          placeholder="https://... atau unggah gambar"
          className="flex-1 min-w-0 px-3 py-2 text-sm bg-[#FAF8F3] border border-[#E0D8C8] rounded-lg"
        />
        <button
          type="button"
          onClick={() => inputRef.current?.click()}
          disabled={uploading}
          className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold text-[#174D38] bg-[#EEF6F1] border border-[#BFDCCB] hover:bg-[#E2F0E8] rounded-lg disabled:opacity-60 cursor-pointer whitespace-nowrap"
        >
          <IconPhotoUp size={15} />
          {uploading ? `${progress}%` : 'Unggah'}
        </button>
        <input
          ref={inputRef}
          type="file"
          accept="image/jpeg,image/png,image/webp"
          className="hidden"
          onChange={(e) => {
            const file = e.target.files?.[0];
            if (file) void handleFile(file);
          }}
        />
      </div>
      {uploading && (
        <div className="mt-1.5 h-1 bg-[#E0D8C8] rounded-full overflow-hidden" aria-hidden="true">
          <div className="h-full bg-[#174D38] transition-all" style={{ width: `${progress}%` }} />
        </div>
      )}
      {error ? (
        <p role="alert" className="mt-1 text-xs text-[#9E2A2B]">
          {error}
        </p>
      ) : (
        <p className="mt-1 text-[11px] text-[#565B56]">JPG, PNG, atau WebP, maksimal {getMaxUploadMB()} MB.</p>
      )}
      {value && /^(https?:\/\/|\/|data:image\/)/.test(value) && previewFailedFor !== value && (
        <img
          src={normalizeImageUrl(value)}
          alt="Pratinjau gambar"
          className="mt-2 h-24 w-auto max-w-full rounded-md border border-[#E0D8C8] object-cover"
          referrerPolicy="no-referrer"
          onError={() => setPreviewFailedFor(value)}
        />
      )}
      {value && previewFailedFor === value && (
        <p className="mt-1 text-[11px] text-[#9E2A2B]">
          Pratinjau gagal dimuat. Pastikan link benar dan (untuk Google Drive) dibagikan ke “Siapa saja yang memiliki link”.
        </p>
      )}
    </div>
  );
}
