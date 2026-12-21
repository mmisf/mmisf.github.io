import {
  activeDataSource,
  isFirebaseConfigured,
  requestedDataSource,
  type DataSourceMode,
} from '@/src/services/firebase/config';
import { createFirebaseRepositoryBundle } from '@/src/services/firebase/repositories';
import { createMockRepositoryBundle } from '@/src/services/repositories/mockRepositories';
import type { IRepositoryBundle } from '@/src/services/repositories/interfaces';

let cachedBundle: IRepositoryBundle | null = null;
let cachedMode: DataSourceMode | null = null;

/**
 * Factory tunggal untuk seluruh akses data aplikasi.
 * Berpindah otomatis antara `mock` dan `firebase` melalui variabel lingkungan
 * `VITE_DATA_SOURCE` tanpa mengubah komponen UI.
 *
 * Keamanan: Apabila `VITE_DATA_SOURCE="firebase"` tetapi variabel wajib belum lengkap,
 * factory akan mencatat peringatan dan tetap menggunakan mode `mock` agar aplikasi
 * pratinjau tidak rusak serta tidak mengklaim terhubung ke Firebase.
 */
export function getRepositories(): IRepositoryBundle {
  const mode = activeDataSource;

  if (requestedDataSource === 'firebase' && !isFirebaseConfigured) {
    console.warn(
      'VITE_DATA_SOURCE="firebase" dipilih, namun kredensial VITE_FIREBASE_* belum lengkap. Menggunakan repositori mock sementara.'
    );
  }

  if (!cachedBundle || cachedMode !== mode) {
    cachedBundle =
      mode === 'firebase'
        ? createFirebaseRepositoryBundle()
        : createMockRepositoryBundle();
    cachedMode = mode;
  }

  return cachedBundle;
}

export function getActiveDataSource(): DataSourceMode {
  return activeDataSource;
}

export function resetRepositoryCache(): void {
  cachedBundle = null;
  cachedMode = null;
}
