import {
  browserLocalPersistence,
  browserSessionPersistence,
  GoogleAuthProvider,
  onAuthStateChanged,
  sendPasswordResetEmail,
  setPersistence,
  signInWithEmailAndPassword,
  signInWithPopup,
  signOut,
  type Unsubscribe,
  type User as FirebaseAuthUser,
} from 'firebase/auth';
import { doc, getDoc, setDoc } from 'firebase/firestore';
import { getFirebaseServices, getFirebaseServicesOrNull } from '@/src/services/firebase/app';
import { FIRESTORE_COLLECTIONS, isFirebaseConfigured } from '@/src/services/firebase/config';
import { handleFirestoreError, OperationType } from '@/src/services/firebase/firestoreService';
import type { User, UserRole } from '@/src/types/models';

const VALID_ROLES = new Set<UserRole>([
  'super_admin',
  'administrator',
  'editor',
  'event_manager',
  'organization_manager',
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

/**
 * Mengambil profil & peran RBAC pengguna dari koleksi `users/{uid}`.
 * Apabila pemilik proyek terverifikasi masuk pertama kali dan dokumen belum ada,
 * profil `super_admin` dibuat otomatis (divalidasi oleh `firestore.rules`).
 */
export async function fetchUserProfile(uid: string): Promise<User | null> {
  if (!isFirebaseConfigured) return null;
  const { db, auth } = getFirebaseServices();
  const path = `${FIRESTORE_COLLECTIONS.users}/${uid}`;
  try {
    const ref = doc(db, FIRESTORE_COLLECTIONS.users, uid);
    const snap = await getDoc(ref);

    if (!snap.exists()) {
      const fbUser = auth.currentUser;
      const isBootstrapOwner =
        fbUser &&
        fbUser.uid === uid &&
        fbUser.emailVerified &&
        fbUser.email?.toLowerCase() === BOOTSTRAP_OWNER_EMAIL;

      if (isBootstrapOwner) {
        const bootstrapProfile: Omit<User, 'id'> = {
          name: fbUser.displayName?.trim() || 'Super Admin',
          email: fbUser.email!,
          role: 'super_admin',
          photoURL: fbUser.photoURL ?? '',
          createdAt: new Date().toISOString(),
        };
        await setDoc(ref, bootstrapProfile);
        return { id: uid, ...bootstrapProfile };
      }

      return null;
    }

    const data = snap.data() as Partial<User>;
    const role = data.role && VALID_ROLES.has(data.role) ? data.role : null;
    if (!role) return null;
    return {
      id: snap.id,
      name: String(data.name ?? 'Pengurus'),
      email: String(data.email ?? ''),
      role,
      photoURL: String(data.photoURL ?? ''),
      createdAt: String(data.createdAt ?? new Date().toISOString()),
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, path);
  }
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
    const cred = await signInWithPopup(auth, provider);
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
