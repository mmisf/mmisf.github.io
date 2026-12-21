import {
  deleteObject,
  getDownloadURL,
  ref,
  uploadBytesResumable,
  type UploadTaskSnapshot,
} from 'firebase/storage';
import { getMediaProvider, MEDIA_CONFIG } from '@/src/config/media';
import { getFirebaseServices } from '@/src/services/firebase/app';
import { isFirebaseConfigured, STORAGE_PATHS } from '@/src/services/firebase/config';
import {
  deleteFromDrive,
  extractDriveFileId,
  isDriveStoragePath,
  uploadToDrive,
} from '@/src/services/media/driveUploadService';

export type StorageFolder = (typeof STORAGE_PATHS)[keyof typeof STORAGE_PATHS];

export interface UploadResult {
  downloadURL: string;
  storagePath: string;
  contentType: string;
  sizeBytes: number;
}

export interface UploadOptions {
  folder: StorageFolder;
  file: File;
  maxSizeMB?: number;
  allowedMimePrefixes?: string[];
  onProgress?: (percent: number) => void;
}

const DEFAULT_MAX_SIZE_MB = 5;
const DEFAULT_ALLOWED_MIME = ['image/jpeg', 'image/png', 'image/webp'];

function sanitizeFileName(name: string): string {
  return name
    .toLowerCase()
    .replace(/[^a-z0-9._-]+/g, '-')
    .replace(/-+/g, '-')
    .replace(/^-|-$/g, '')
    .slice(0, 80);
}

export function validateUploadFile(
  file: File,
  maxSizeMB = DEFAULT_MAX_SIZE_MB,
  allowedMimePrefixes = DEFAULT_ALLOWED_MIME
): string | null {
  if (!allowedMimePrefixes.includes(file.type)) {
    return 'Format berkas tidak didukung. Gunakan JPG, PNG, atau WebP.';
  }
  const maxBytes = maxSizeMB * 1024 * 1024;
  if (file.size > maxBytes) {
    return `Ukuran berkas melebihi batas maksimal ${maxSizeMB} MB.`;
  }
  return null;
}

async function getCurrentIdToken(): Promise<string> {
  const { auth } = getFirebaseServices();
  const user = auth.currentUser;
  if (!user) throw new Error('Sesi login berakhir. Silakan masuk ulang sebelum mengunggah.');
  return user.getIdToken();
}

/**
 * Mengunggah berkas media ke Google Drive (via Apps Script) bila `DRIVE_UPLOAD_URL` diisi,
 * atau ke Firebase Storage bila tidak. Tidak akan menghasilkan URL palsu apabila
 * Firebase belum dikonfigurasi.
 */
export async function uploadMediaFile(options: UploadOptions): Promise<UploadResult> {
  if (!isFirebaseConfigured) {
    throw new Error(
      'Firebase belum dikonfigurasi. Gunakan pratinjau lokal atau lengkapi VITE_FIREBASE_*.'
    );
  }

  const validationError = validateUploadFile(
    options.file,
    options.maxSizeMB,
    options.allowedMimePrefixes
  );
  if (validationError) {
    throw new Error(validationError);
  }

  if (getMediaProvider() === 'drive') {
    const result = await uploadToDrive({
      endpoint: MEDIA_CONFIG.driveUploadUrl,
      idToken: await getCurrentIdToken(),
      folder: options.folder,
      file: options.file,
      onProgress: options.onProgress,
    });
    return {
      downloadURL: result.url,
      storagePath: result.storagePath,
      contentType: result.contentType,
      sizeBytes: result.sizeBytes,
    };
  }

  const { storage } = getFirebaseServices();
  const safeName = sanitizeFileName(options.file.name) || 'media';
  const storagePath = `${options.folder}/${Date.now()}-${safeName}`;
  const storageRef = ref(storage, storagePath);

  const task = uploadBytesResumable(storageRef, options.file, {
    contentType: options.file.type,
    cacheControl: 'public, max-age=31536000',
  });

  await new Promise<UploadTaskSnapshot>((resolve, reject) => {
    task.on(
      'state_changed',
      (snapshot) => {
        if (options.onProgress && snapshot.totalBytes > 0) {
          const pct = Math.round((snapshot.bytesTransferred / snapshot.totalBytes) * 100);
          options.onProgress(pct);
        }
      },
      (error) => reject(new Error(`Gagal mengunggah berkas: ${error.message}`)),
      () => resolve(task.snapshot)
    );
  });

  const downloadURL = await getDownloadURL(storageRef);

  return {
    downloadURL,
    storagePath,
    contentType: options.file.type,
    sizeBytes: options.file.size,
  };
}

export async function deleteMediaFile(storagePath: string): Promise<void> {
  if (!isFirebaseConfigured) {
    throw new Error('Firebase belum dikonfigurasi.');
  }
  const driveFileId = isDriveStoragePath(storagePath) ? extractDriveFileId(storagePath) : null;
  if (driveFileId) {
    if (!MEDIA_CONFIG.driveUploadUrl) {
      throw new Error('Alamat server upload Google Drive belum diisi di src/config/media.ts.');
    }
    await deleteFromDrive({
      endpoint: MEDIA_CONFIG.driveUploadUrl,
      idToken: await getCurrentIdToken(),
      fileId: driveFileId,
    });
    return;
  }
  const { storage } = getFirebaseServices();
  try {
    await deleteObject(ref(storage, storagePath));
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error);
    throw new Error(`Gagal menghapus berkas dari Firebase Storage: ${message}`);
  }
}
