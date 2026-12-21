import { getApp, getApps, initializeApp, type FirebaseApp } from 'firebase/app';
import { getAuth, type Auth } from 'firebase/auth';
import { doc, getDocFromServer, getFirestore, type Firestore } from 'firebase/firestore';
import { getStorage, type FirebaseStorage } from 'firebase/storage';
import {
  getFirebaseClientConfig,
  getMissingFirebaseEnvKeys,
  isFirebaseConfigured,
} from '@/src/services/firebase/config';

export interface FirebaseServices {
  app: FirebaseApp;
  auth: Auth;
  db: Firestore;
  storage: FirebaseStorage;
}

let cachedServices: FirebaseServices | null = null;
let connectionCheckPromise: Promise<boolean> | null = null;

/**
 * Menginisialisasi Firebase SDK secara lazy dan aman.
 * Tidak akan membuat koneksi atau melempar error pada waktu import
 * apabila variabel lingkungan `VITE_FIREBASE_*` belum tersedia.
 */
export function getFirebaseServices(): FirebaseServices {
  if (!isFirebaseConfigured) {
    const missing = getMissingFirebaseEnvKeys().join(', ');
    throw new Error(
      `Firebase belum dikonfigurasi. Lengkapi environment variable berikut: ${missing}.`
    );
  }

  if (cachedServices) {
    return cachedServices;
  }

  const config = getFirebaseClientConfig();
  const app = getApps().length > 0 ? getApp() : initializeApp(config);
  const auth = getAuth(app);
  const db = config.firestoreDatabaseId
    ? getFirestore(app, config.firestoreDatabaseId)
    : getFirestore(app);
  const storage = getStorage(app);

  cachedServices = { app, auth, db, storage };
  return cachedServices;
}

export function getFirebaseServicesOrNull(): FirebaseServices | null {
  if (!isFirebaseConfigured) return null;
  try {
    return getFirebaseServices();
  } catch {
    return null;
  }
}

/**
 * Pengujian konektivitas awal ke Firestore sesuai rekomendasi SDK.
 * Dijalankan hanya saat mode Firebase aktif.
 */
export async function testFirestoreConnection(): Promise<boolean> {
  if (!isFirebaseConfigured) return false;
  if (connectionCheckPromise) return connectionCheckPromise;

  connectionCheckPromise = (async () => {
    try {
      const { db } = getFirebaseServices();
      await getDocFromServer(doc(db, 'test', 'connection'));
      return true;
    } catch (error) {
      if (
        error instanceof Error &&
        error.message.toLowerCase().includes('the client is offline')
      ) {
        console.error(
          'Koneksi Firestore gagal (client offline). Periksa konfigurasi VITE_FIREBASE_*.'
        );
      }
      return false;
    }
  })();

  return connectionCheckPromise;
}
