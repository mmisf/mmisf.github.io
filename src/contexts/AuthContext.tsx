import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import {
  activeDataSource,
  fetchUserProfile,
  isFirebaseConfigured,
  requestedDataSource,
  sendPasswordResetFirebase,
  signInWithEmailPasswordFirebase,
  signInWithGoogleFirebase,
  signOutFirebase,
  subscribeToFirebaseAuth,
  testFirestoreConnection,
  type DataSourceMode,
} from '@/src/services/firebase';
import type { User, UserRole } from '@/src/types/models';

export interface AuthContextValue {
  currentUser: User | null;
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
  const [authReady, setAuthReady] = useState(!isFirebaseMode);
  const [authLoading, setAuthLoading] = useState(false);
  const [verifyingProfile, setVerifyingProfile] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);

  useEffect(() => {
    if (!isFirebaseMode) {
      setAuthReady(true);
      return;
    }

    void testFirestoreConnection();

    const unsubscribe = subscribeToFirebaseAuth((firebaseUser) => {
      void (async () => {
        if (!firebaseUser) {
          setCurrentUser(null);
          setVerifyingProfile(false);
          setAuthReady(true);
          return;
        }
        setVerifyingProfile(true);
        try {
          setAuthError(null);
          const profile = await fetchUserProfile(firebaseUser.uid);
          if (!profile) {
            setCurrentUser(null);
            setAuthError(
              'Akun berhasil masuk, namun profil dan peran pengurus belum terdaftar pada sistem. Hubungi Super Admin untuk mendaftarkan UID akun Anda.'
            );
            await signOutFirebase();
          } else {
            setCurrentUser(profile);
          }
        } catch (error) {
          setCurrentUser(null);
          setAuthError(
            error instanceof Error ? error.message : 'Gagal memuat profil akun pengurus.'
          );
          await signOutFirebase();
        } finally {
          setVerifyingProfile(false);
          setAuthReady(true);
        }
      })();
    });

    return unsubscribe;
  }, [isFirebaseMode]);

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
    } finally {
      setAuthLoading(false);
    }
  }, [isFirebaseMode]);

  const clearAuthError = useCallback(() => setAuthError(null), []);

  const value: AuthContextValue = useMemo(
    () => ({
      currentUser,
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
