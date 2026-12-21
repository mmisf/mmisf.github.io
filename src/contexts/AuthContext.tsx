import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import {
  activeDataSource,
  getFirebaseServicesOrNull,
  isFirebaseConfigured,
  requestedDataSource,
  resolveAccount,
  sendPasswordResetFirebase,
  signInWithEmailPasswordFirebase,
  signInWithGoogleFirebase,
  signOutFirebase,
  subscribeToFirebaseAuth,
  testFirestoreConnection,
  type AuthIdentity,
  type DataSourceMode,
} from '@/src/services/firebase';
import type { User as FirebaseAuthUser } from 'firebase/auth';
import type { User, UserRole } from '@/src/types/models';

/**
 * Akun yang sudah login di Firebase Authentication tetapi belum boleh masuk dashboard.
 * - `pending`  : belum ada profil pengurus (menunggu Super Admin).
 * - `inactive` : profil ada tetapi dinonaktifkan.
 * - `invalid`  : data profil rusak/tidak valid.
 */
export type RestrictedAccountStatus = 'pending' | 'inactive' | 'invalid';

export interface RestrictedAccount extends AuthIdentity {
  accessStatus: RestrictedAccountStatus;
}

export interface AuthContextValue {
  currentUser: User | null;
  /** Terisi bila sesi Firebase valid tetapi akun belum/tidak berhak mengakses dashboard. */
  restrictedAccount: RestrictedAccount | null;
  /** Memeriksa ulang status profil tanpa perlu login ulang. */
  refreshAccount: () => Promise<void>;
  authReady: boolean;
  authLoading: boolean;
  verifyingProfile: boolean;
  authError: string | null;
  dataSource: DataSourceMode;
  requestedSource: DataSourceMode;
  isFirebaseReady: boolean;
  isFirebaseMode: boolean;

  /**
   * Masuk dengan akun email/kata sandi (hanya aktif saat mode Firebase terkonfigurasi).
   */
  signInWithEmail: (email: string, password: string, rememberMe?: boolean) => Promise<void>;

  /**
   * Mengirim tautan pengaturan ulang kata sandi melalui Firebase Authentication.
   */
  sendPasswordReset: (email: string) => Promise<void>;

  /**
   * Masuk dengan Google Popup (hanya aktif saat mode Firebase terkonfigurasi).
   */
  signInWithGoogle: () => Promise<void>;

  /**
   * Masuk dalam mode pratinjau lokal (non-produksi).
   * Membutuhkan daftar pengguna pratinjau opsional untuk mencocokkan nama peran.
   */
  signInPreview: (role: UserRole, availableUsers?: User[]) => void;

  /**
   * Keluar dari sesi Firebase maupun sesi pratinjau lokal.
   */
  signOut: () => Promise<void>;

  clearAuthError: () => void;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const isFirebaseMode = activeDataSource === 'firebase';

  const [currentUser, setCurrentUser] = useState<User | null>(null);
  const [restrictedAccount, setRestrictedAccount] = useState<RestrictedAccount | null>(null);
  const [authReady, setAuthReady] = useState(!isFirebaseMode);
  const [authLoading, setAuthLoading] = useState(false);
  const [verifyingProfile, setVerifyingProfile] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);

  const applyFirebaseUser = useCallback(async (firebaseUser: FirebaseAuthUser | null) => {
    if (!firebaseUser) {
      setCurrentUser(null);
      setRestrictedAccount(null);
      setVerifyingProfile(false);
      setAuthReady(true);
      return;
    }
    setVerifyingProfile(true);
    try {
      setAuthError(null);
      const result = await resolveAccount(firebaseUser);
      switch (result.status) {
        case 'active':
          setCurrentUser(result.user);
          setRestrictedAccount(null);
          break;
        case 'unregistered':
          // Sesi tetap valid; akun hanya ditandai menunggu pendaftaran tanpa peran apa pun.
          setCurrentUser(null);
          setRestrictedAccount({ ...result.identity, accessStatus: 'pending' });
          break;
        case 'inactive':
          setCurrentUser(null);
          setRestrictedAccount({ ...result.identity, accessStatus: 'inactive' });
          break;
        case 'invalid':
          setCurrentUser(null);
          setRestrictedAccount({ ...result.identity, accessStatus: 'invalid' });
          break;
      }
    } catch (error) {
      setCurrentUser(null);
      setRestrictedAccount(null);
      setAuthError(
        error instanceof Error ? error.message : 'Gagal memuat profil akun pengurus.'
      );
    } finally {
      setVerifyingProfile(false);
      setAuthReady(true);
    }
  }, []);

  useEffect(() => {
    if (!isFirebaseMode) {
      setAuthReady(true);
      return;
    }

    void testFirestoreConnection();

    const unsubscribe = subscribeToFirebaseAuth((firebaseUser) => {
      void applyFirebaseUser(firebaseUser);
    });

    return unsubscribe;
  }, [isFirebaseMode, applyFirebaseUser]);

  const refreshAccount = useCallback(async () => {
    if (!isFirebaseMode) return;
    const services = getFirebaseServicesOrNull();
    const fbUser = services?.auth.currentUser ?? null;
    if (fbUser) {
      // Muat ulang token agar status verifikasi email terbaru ikut terbaca.
      await fbUser.reload().catch(() => undefined);
    }
    await applyFirebaseUser(services?.auth.currentUser ?? null);
  }, [isFirebaseMode, applyFirebaseUser]);

  const signInWithEmail = useCallback(
    async (email: string, password: string, rememberMe = true) => {
      if (!isFirebaseMode) {
        const message =
          'Firebase Authentication belum dikonfigurasi. Gunakan mode pratinjau atau lengkapi VITE_FIREBASE_* terlebih dahulu.';
        setAuthError(message);
        throw new Error(message);
      }
      setAuthLoading(true);
      setAuthError(null);
      try {
        await signInWithEmailPasswordFirebase(email, password, rememberMe);
      } catch (error) {
        const message =
          error instanceof Error ? error.message : 'Gagal masuk dengan email dan kata sandi.';
        setAuthError(message);
        throw new Error(message);
      } finally {
        setAuthLoading(false);
      }
    },
    [isFirebaseMode]
  );

  const sendPasswordReset = useCallback(
    async (email: string) => {
      if (!isFirebaseMode) {
        const message = 'Fitur reset kata sandi hanya tersedia saat mode Firebase aktif.';
        setAuthError(message);
        throw new Error(message);
      }
      setAuthLoading(true);
      setAuthError(null);
      try {
        await sendPasswordResetFirebase(email);
      } catch (error) {
        const message =
          error instanceof Error ? error.message : 'Gagal mengirim email reset kata sandi.';
        setAuthError(message);
        throw new Error(message);
      } finally {
        setAuthLoading(false);
      }
    },
    [isFirebaseMode]
  );

  const signInWithGoogle = useCallback(async () => {
    if (!isFirebaseMode) {
      const message =
        'Firebase Authentication belum dikonfigurasi. Gunakan mode pratinjau atau lengkapi VITE_FIREBASE_* terlebih dahulu.';
      setAuthError(message);
      throw new Error(message);
    }
    setAuthLoading(true);
    setAuthError(null);
    try {
      await signInWithGoogleFirebase();
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Gagal masuk dengan akun Google.';
      setAuthError(message);
      throw new Error(message);
    } finally {
      setAuthLoading(false);
    }
  }, [isFirebaseMode]);

  const signInPreview = useCallback((role: UserRole, availableUsers: User[] = []) => {
    setAuthError(null);
    const matched = availableUsers.find((u) => u.role === role) ?? {
      id: `preview-${role}`,
      name: '[Pengguna Pratinjau]',
      email: 'pratinjau@contoh-lokal.id',
      role,
      photoURL: '',
      createdAt: new Date().toISOString(),
    };
    setCurrentUser(matched);
  }, []);

  const signOut = useCallback(async () => {
    setAuthLoading(true);
    setAuthError(null);
    try {
      if (isFirebaseMode) {
        await signOutFirebase();
      }
      setCurrentUser(null);
      setRestrictedAccount(null);
    } finally {
      setAuthLoading(false);
    }
  }, [isFirebaseMode]);

  const clearAuthError = useCallback(() => setAuthError(null), []);

  const value: AuthContextValue = useMemo(
    () => ({
      currentUser,
      restrictedAccount,
      refreshAccount,
      authReady,
      authLoading,
      verifyingProfile,
      authError,
      dataSource: activeDataSource,
      requestedSource: requestedDataSource,
      isFirebaseReady: isFirebaseConfigured,
      isFirebaseMode,
      signInWithEmail,
      sendPasswordReset,
      signInWithGoogle,
      signInPreview,
      signOut,
      clearAuthError,
    }),
    [
      currentUser,
      restrictedAccount,
      refreshAccount,
      authReady,
      authLoading,
      verifyingProfile,
      authError,
      isFirebaseMode,
      signInWithEmail,
      sendPasswordReset,
      signInWithGoogle,
      signInPreview,
      signOut,
      clearAuthError,
    ]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error('useAuth harus digunakan di dalam AuthProvider.');
  }
  return ctx;
}
