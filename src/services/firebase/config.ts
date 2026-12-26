import firebaseAppletConfig from '@/firebase-applet-config.json';

/**
 * KONFIGURASI FIREBASE — SHIHABUL FATTA
 *
 * Sumber konfigurasi utama berasal dari `firebase-applet-config.json` yang
 * di-provision oleh AI Studio, dengan opsi override melalui environment variable
 * berprefix `VITE_FIREBASE_*`.
 */

export type DataSourceMode = 'mock' | 'firebase';

export const FIREBASE_REQUIRED_ENV_KEYS = [
  'VITE_FIREBASE_API_KEY',
  'VITE_FIREBASE_AUTH_DOMAIN',
  'VITE_FIREBASE_PROJECT_ID',
  'VITE_FIREBASE_STORAGE_BUCKET',
  'VITE_FIREBASE_MESSAGING_SENDER_ID',
  'VITE_FIREBASE_APP_ID',
] as const;

export const FIREBASE_OPTIONAL_ENV_KEYS = [
  'VITE_FIREBASE_DATABASE_URL',
  'VITE_FIREBASE_MEASUREMENT_ID',
  'VITE_FIREBASE_FIRESTORE_DATABASE_ID',
] as const;

export interface FirebaseClientConfig {
  apiKey: string;
  authDomain: string;
  databaseURL?: string;
  projectId: string;
  storageBucket: string;
  messagingSenderId: string;
  appId: string;
  measurementId?: string;
  firestoreDatabaseId?: string;
}

function readEnv(value: string | undefined): string {
  return (value ?? '').trim();
}

export function getFirebaseClientConfig(): FirebaseClientConfig {
  const apiKey = readEnv(import.meta.env.VITE_FIREBASE_API_KEY) || readEnv(firebaseAppletConfig.apiKey);
  const authDomain =
    readEnv(import.meta.env.VITE_FIREBASE_AUTH_DOMAIN) || readEnv(firebaseAppletConfig.authDomain);
  const databaseURL = readEnv(import.meta.env.VITE_FIREBASE_DATABASE_URL);
  const projectId =
    readEnv(import.meta.env.VITE_FIREBASE_PROJECT_ID) || readEnv(firebaseAppletConfig.projectId);
  const storageBucket =
    readEnv(import.meta.env.VITE_FIREBASE_STORAGE_BUCKET) ||
    readEnv(firebaseAppletConfig.storageBucket);
  const messagingSenderId =
    readEnv(import.meta.env.VITE_FIREBASE_MESSAGING_SENDER_ID) ||
    readEnv(firebaseAppletConfig.messagingSenderId);
  const appId = readEnv(import.meta.env.VITE_FIREBASE_APP_ID) || readEnv(firebaseAppletConfig.appId);
  const measurementId =
    readEnv(import.meta.env.VITE_FIREBASE_MEASUREMENT_ID) ||
    readEnv(firebaseAppletConfig.measurementId);
  const firestoreDatabaseId =
    readEnv(import.meta.env.VITE_FIREBASE_FIRESTORE_DATABASE_ID) ||
    readEnv(firebaseAppletConfig.firestoreDatabaseId);

  return {
    apiKey,
    authDomain,
    ...(databaseURL ? { databaseURL } : {}),
    projectId,
    storageBucket,
    messagingSenderId,
    appId,
    ...(measurementId ? { measurementId } : {}),
    ...(firestoreDatabaseId ? { firestoreDatabaseId } : {}),
  };
}

export function getMissingFirebaseEnvKeys(): string[] {
  const cfg = getFirebaseClientConfig();
  const requiredMap: Record<(typeof FIREBASE_REQUIRED_ENV_KEYS)[number], string> = {
    VITE_FIREBASE_API_KEY: cfg.apiKey,
    VITE_FIREBASE_AUTH_DOMAIN: cfg.authDomain,
    VITE_FIREBASE_PROJECT_ID: cfg.projectId,
    VITE_FIREBASE_STORAGE_BUCKET: cfg.storageBucket,
    VITE_FIREBASE_MESSAGING_SENDER_ID: cfg.messagingSenderId,
    VITE_FIREBASE_APP_ID: cfg.appId,
  };

  return FIREBASE_REQUIRED_ENV_KEYS.filter((key) => requiredMap[key].length === 0);
}

export const isFirebaseConfigured: boolean = getMissingFirebaseEnvKeys().length === 0;

/**
 * Mode sumber data yang diminta.
 * Secara default menggunakan `'firebase'` bila proyek telah di-provision
 * melalui `firebase-applet-config.json`, kecuali dioverride `VITE_DATA_SOURCE="mock"`.
 */
export const requestedDataSource: DataSourceMode =
  import.meta.env.VITE_DATA_SOURCE === 'mock' ? 'mock' : 'firebase';

/**
 * Mode aktif efektif: `'firebase'` hanya jika diminta AND seluruh konfigurasi wajib tersedia.
 */
export const activeDataSource: DataSourceMode =
  requestedDataSource === 'firebase' && isFirebaseConfigured ? 'firebase' : 'mock';

/**
 * Daftar resmi nama koleksi Cloud Firestore.
 * Diselaraskan dengan `firebase-blueprint.json` dan `firestore.rules`.
 */
export const FIRESTORE_COLLECTIONS = {
  users: 'users',
  registrationRequests: 'registrationRequests',
  siteContent: 'siteContent',
  articles: 'articles',
  events: 'events',
  eventRegistrations: 'eventRegistrations',
  albums: 'albums',
  galleryItems: 'galleryItems',
  organizationPeriods: 'organizationPeriods',
  departments: 'departments',
  positions: 'positions',
  organizationMembers: 'organizationMembers',
  membershipApplications: 'membershipApplications',
  announcements: 'announcements',
  auditLogs: 'auditLogs',
  contactMessages: 'contactMessages',
  programs: 'programs',
  settings: 'settings',
  financeTransactions: 'financeTransactions',
  financeReceipts: 'financeReceipts',
} as const;

export type FirestoreCollectionKey = keyof typeof FIRESTORE_COLLECTIONS;

/**
 * Prefix folder Firebase Storage untuk dokumentasi dan media resmi.
 */
export const STORAGE_PATHS = {
  articles: 'articles',
  events: 'events',
  gallery: 'gallery',
  albums: 'albums',
  members: 'members',
  homepage: 'homepage',
  finance: 'finance',
} as const;

export function getFirebaseStatusSummary(): {
  requestedMode: DataSourceMode;
  activeMode: DataSourceMode;
  configured: boolean;
  missingKeys: string[];
} {
  return {
    requestedMode: requestedDataSource,
    activeMode: activeDataSource,
    configured: isFirebaseConfigured,
    missingKeys: getMissingFirebaseEnvKeys(),
  };
}
