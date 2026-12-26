import {
  browserLocalPersistence,
  browserSessionPersistence,
  GoogleAuthProvider,
  onAuthStateChanged,
  sendPasswordResetEmail,
  setPersistence,
  signInWithEmailAndPassword,
  browserPopupRedirectResolver,
  signInWithPopup,
  signOut,
  type Unsubscribe,
  type User as FirebaseAuthUser,
} from 'firebase/auth';
import { doc, getDoc, setDoc } from 'firebase/firestore';
import { getFirebaseServices, getFirebaseServicesOrNull } from '@/src/services/firebase/app';
import { FIRESTORE_COLLECTIONS, isFirebaseConfigured } from '@/src/services/firebase/config';
import { handleFirestoreError, OperationType } from '@/src/services/firebase/firestoreService';
import {
  isUserActive,
  type RegistrationRequest,
  type User,
  type UserRole,
} from '@/src/types/models';

const VALID_ROLES = new Set<UserRole>([
  'super_admin',
  'administrator',
  'editor',
  'event_manager',
  'organization_manager',
  'bendahara',
]);

/**
 * Email pemilik proyek yang diizinkan menginisialisasi profil super_admin pertama.
 * Penegakan keamanan sebenarnya tetap berada di `firestore.rules`.
 */
const BOOTSTRAP_OWNER_EMAIL = 'fahruladitya.work@gmail.com';

export function mapFirebaseAuthError(error: unknown): string {
  const code =
    typeof error === 'object' && error !== null && 'code' in error
      ? String((error as { code?: unknown }).code ?? '')
      : '';

  switch (code) {
    case 'auth/invalid-email':
      return 'Format alamat email tidak valid.';
    case 'auth/missing-password':
      return 'Masukkan kata sandi terlebih dahulu.';
    case 'auth/invalid-credential':
    case 'auth/invalid-login-credentials':
    case 'auth/wrong-password':
    case 'auth/user-not-found':
      return 'Email atau kata sandi tidak sesuai.';
    case 'auth/operation-not-allowed':
      return 'Metode masuk ini belum diaktifkan di Firebase Authentication Console.';
    case 'auth/user-disabled':
      return 'Akun pengurus ini sedang dinonaktifkan.';
    case 'auth/too-many-requests':
      return 'Terlalu banyak percobaan masuk. Coba kembali beberapa saat lagi.';
    case 'auth/popup-closed-by-user':
      return 'Jendela masuk Google ditutup sebelum selesai.';
    case 'auth/cancelled-popup-request':
      return 'Permintaan masuk Google sebelumnya dibatalkan. Silakan coba kembali.';
    case 'auth/popup-blocked':
      return 'Jendela pop-up diblokir oleh browser. Izinkan pop-up untuk melanjutkan.';
    case 'auth/user-cancelled':
      return 'Proses masuk dibatalkan.';
    case 'auth/account-exists-with-different-credential':
      return 'Email ini sudah terdaftar menggunakan metode masuk lain. Gunakan penyedia awal Anda.';
    case 'auth/multi-factor-auth-required':
      return 'Akun ini memerlukan verifikasi dua langkah (MFA). Selesaikan autentikasi faktor kedua terlebih dahulu.';
    case 'auth/unauthorized-domain':
      return 'Domain aplikasi ini belum masuk daftar Authorized Domains di Firebase Console.';
    case 'auth/web-storage-unsupported':
      return 'Browser Anda tidak mendukung penyimpanan sesi yang dibutuhkan untuk masuk.';
    case 'auth/network-request-failed':
      return 'Gagal terhubung ke layanan autentikasi. Periksa koneksi internet Anda.';
    default:
      return error instanceof Error ? error.message : 'Gagal melakukan autentikasi.';
  }
}

/** Identitas akun Firebase Authentication yang sedang login (tanpa hak akses). */
export interface AuthIdentity {
  uid: string;
  email: string;
  name: string;
  photoURL: string;
  emailVerified: boolean;
}

/**
 * Hasil penelusuran profil pengurus untuk akun yang sudah login.
 * - `active`       : profil ada, peran valid, status aktif → boleh masuk dashboard.
 * - `inactive`     : profil ada tetapi dinonaktifkan Super Admin.
 * - `invalid`      : dokumen ada tetapi data peran/UID tidak valid.
 * - `unregistered` : belum ada dokumen `users/{uid}` → menunggu pendaftaran.
 */
export type AccountResolution =
  | { status: 'active'; user: User; identity: AuthIdentity }
  | { status: 'inactive'; user: User; identity: AuthIdentity }
  | { status: 'invalid'; identity: AuthIdentity }
  | { status: 'unregistered'; identity: AuthIdentity };

export function toAuthIdentity(fbUser: FirebaseAuthUser): AuthIdentity {
  const email = fbUser.email ?? '';
  return {
    uid: fbUser.uid,
    email,
    name: fbUser.displayName?.trim() || email.split('@')[0] || 'Pengguna',
    photoURL: fbUser.photoURL ?? '',
    emailVerified: fbUser.emailVerified,
  };
}

/**
 * Mengubah data mentah dokumen `users/{uid}` menjadi `User`.
 * Mengembalikan `null` bila peran tidak dikenal atau field `uid` tidak sama dengan ID dokumen.
 */
export function parseUserDoc(docId: string, raw: Record<string, unknown>): User | null {
  const role = raw.role;
  if (typeof role !== 'string' || !VALID_ROLES.has(role as UserRole)) return null;
  if (raw.uid !== undefined && raw.uid !== docId) return null;
  const status = raw.status === 'inactive' ? 'inactive' : 'active';
  return {
    id: docId,
    uid: docId,
    name: String(raw.name ?? 'Pengurus'),
    email: String(raw.email ?? ''),
    role: role as UserRole,
    status,
    photoURL: String(raw.photoURL ?? ''),
    createdAt: String(raw.createdAt ?? new Date().toISOString()),
    ...(typeof raw.updatedAt === 'string' ? { updatedAt: raw.updatedAt } : {}),
  };
}

/**
 * Mencatat permintaan pendaftaran `registrationRequests/{uid}` untuk akun yang belum terdaftar,
 * agar Super Admin dapat melihatnya. Dokumen ini tidak berisi peran apa pun.
 * Gagal mencatat tidak menggagalkan sesi login (best-effort).
 */
async function ensureRegistrationRequest(identity: AuthIdentity): Promise<void> {
  const { db } = getFirebaseServices();
  const ref = doc(db, FIRESTORE_COLLECTIONS.registrationRequests, identity.uid);
  try {
    const existing = await getDoc(ref);
    if (existing.exists()) return;
    const payload: Omit<RegistrationRequest, 'id'> = {
      uid: identity.uid,
      email: identity.email,
      name: identity.name.slice(0, 120),
      photoURL: identity.photoURL,
      emailVerified: identity.emailVerified,
      createdAt: new Date().toISOString(),
    };
    await setDoc(ref, payload);
  } catch (error) {
    console.warn('[auth] Gagal mencatat permintaan pendaftaran:', error);
  }
}

/**
 * Menelusuri profil & peran RBAC akun yang sedang login dari `users/{uid}`.
 *
 * Akun yang belum terdaftar TIDAK pernah diberi peran otomatis; satu-satunya pengecualian
 * adalah pemilik proyek (email bootstrap terverifikasi) yang membuat profil `super_admin`
 * pertama, dan itu pun divalidasi ulang oleh `firestore.rules`.
 */
export async function resolveAccount(fbUser: FirebaseAuthUser): Promise<AccountResolution> {
  const identity = toAuthIdentity(fbUser);
  const { db } = getFirebaseServices();
  const uid = fbUser.uid;
  const path = `${FIRESTORE_COLLECTIONS.users}/${uid}`;
  const ref = doc(db, FIRESTORE_COLLECTIONS.users, uid);

  let snap;
  try {
    snap = await getDoc(ref);
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, path);
  }

  if (!snap.exists()) {
    const isBootstrapOwner =
      fbUser.emailVerified && fbUser.email?.toLowerCase() === BOOTSTRAP_OWNER_EMAIL;

    if (isBootstrapOwner) {
      const now = new Date().toISOString();
      const bootstrapProfile: Omit<User, 'id'> = {
        uid,
        name: identity.name.length >= 2 ? identity.name : 'Super Admin',
        email: fbUser.email!,
        role: 'super_admin',
        status: 'active',
        photoURL: identity.photoURL,
        createdAt: now,
      };
      try {
        await setDoc(ref, bootstrapProfile);
      } catch (error) {
        handleFirestoreError(error, OperationType.CREATE, path);
      }
      return { status: 'active', user: { id: uid, ...bootstrapProfile }, identity };
    }

    await ensureRegistrationRequest(identity);
    return { status: 'unregistered', identity };
  }

  const user = parseUserDoc(snap.id, snap.data() as Record<string, unknown>);
  if (!user) return { status: 'invalid', identity };
  if (!isUserActive(user)) return { status: 'inactive', user, identity };
  return { status: 'active', user, identity };
}

/**
 * Kompatibilitas: mengembalikan profil hanya bila akun aktif.
 */
export async function fetchUserProfile(uid: string): Promise<User | null> {
  if (!isFirebaseConfigured) return null;
  const { auth } = getFirebaseServices();
  const fbUser = auth.currentUser;
  if (!fbUser || fbUser.uid !== uid) return null;
  const result = await resolveAccount(fbUser);
  return result.status === 'active' ? result.user : null;
}

export async function signInWithEmailPasswordFirebase(
  email: string,
  password: string,
  rememberMe = true
): Promise<FirebaseAuthUser> {
  const { auth } = getFirebaseServices();
  try {
    await setPersistence(auth, rememberMe ? browserLocalPersistence : browserSessionPersistence);
    const cred = await signInWithEmailAndPassword(auth, email.trim(), password);
    return cred.user;
  } catch (error) {
    throw new Error(mapFirebaseAuthError(error));
  }
}

export async function sendPasswordResetFirebase(email: string): Promise<void> {
  const { auth } = getFirebaseServices();
  try {
    await sendPasswordResetEmail(auth, email.trim());
  } catch (error) {
    throw new Error(mapFirebaseAuthError(error));
  }
}

export async function signInWithGoogleFirebase(): Promise<FirebaseAuthUser> {
  const { auth } = getFirebaseServices();
  const provider = new GoogleAuthProvider();
  provider.setCustomParameters({ prompt: 'select_account' });
  try {
    const cred = await signInWithPopup(auth, provider, browserPopupRedirectResolver);
    return cred.user;
  } catch (error) {
    throw new Error(mapFirebaseAuthError(error));
  }
}

export async function signOutFirebase(): Promise<void> {
  const services = getFirebaseServicesOrNull();
  if (!services) return;
  await signOut(services.auth);
}

export function subscribeToFirebaseAuth(
  callback: (user: FirebaseAuthUser | null) => void
): Unsubscribe {
  const services = getFirebaseServicesOrNull();
  if (!services) {
    callback(null);
    return () => undefined;
  }
  return onAuthStateChanged(services.auth, callback);
}
