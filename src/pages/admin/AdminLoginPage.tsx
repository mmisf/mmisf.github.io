import React, { useEffect, useState } from 'react';
import { PublicLink } from '@/src/components/common/PublicLink';
import { useLocation, useNavigate } from 'react-router-dom';
import {
  IconAlertCircleFilled,
  IconBrandGoogleFilled,
  IconCircleArrowLeftFilled,
  IconCircleCheckFilled,
  IconEyeFilled,
  IconEyeOff,
  IconInfoCircleFilled,
  IconKeyFilled,
  IconLockFilled,
  IconMailFilled,
  IconShieldCheckFilled,
} from '@tabler/icons-react';
import { PendingAccessView } from '@/src/components/auth/PendingAccessView';
import { SiteLogo } from '@/src/components/common/SiteLogo';
import { LoadingState } from '@/src/components/common/StateViews';
import { SITE_CONFIG } from '@/src/config/site';
import { useAuth } from '@/src/contexts/AuthContext';
import { useDataStore } from '@/src/hooks/useDataStore';
import { USER_ROLE_LABELS, type UserRole } from '@/src/types/models';
import { isValidEmail } from '@/src/utils/format';

const ROLE_OPTIONS: { role: UserRole; desc: string }[] = [
  { role: 'super_admin', desc: 'Akses penuh seluruh modul dan manajemen peran.' },
  { role: 'administrator', desc: 'Mengelola publikasi, kegiatan, anggota, dan struktur.' },
  { role: 'editor', desc: 'Fokus penulisan, penyuntingan, dan arsip artikel.' },
  { role: 'event_manager', desc: 'Mengelola jadwal kegiatan dan daftar peserta.' },
  { role: 'organization_manager', desc: 'Mengelola periode, divisi, dan profil pengurus.' },
  { role: 'bendahara', desc: 'Mencatat pemasukan & pengeluaran kas serta laporan keuangan.' },
];

type AuthViewMode = 'login' | 'reset';

export function AdminLoginPage() {
  const {
    currentUser,
    authReady,
    isFirebaseMode,
    requestedSource,
    isFirebaseReady,
    authLoading,
    verifyingProfile,
    authError,
    signInWithEmail,
    sendPasswordReset,
    signInWithGoogle,
    clearAuthError,
    restrictedAccount,
    refreshAccount,
    signOut,
  } = useAuth();
  const { signInPreview } = useDataStore();
  const navigate = useNavigate();
  const location = useLocation();

  const [viewMode, setViewMode] = useState<AuthViewMode>('login');
  const [selectedRole, setSelectedRole] = useState<UserRole>('super_admin');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [rememberMe, setRememberMe] = useState(true);
  const [formError, setFormError] = useState<string | null>(null);
  const [resetSentMessage, setResetSentMessage] = useState<string | null>(null);

  const rawFrom = (location.state as { from?: string } | null)?.from;
  const redirectTo =
    rawFrom && rawFrom.startsWith('/admin') && !rawFrom.startsWith('/admin/login')
      ? rawFrom
      : '/admin';

  // Arahkan otomatis hanya setelah sesi Firebase & profil RBAC selesai diverifikasi.
  useEffect(() => {
    if (authReady && currentUser) {
      navigate(redirectTo, { replace: true });
    }
  }, [authReady, currentUser, navigate, redirectTo]);

  function handleEnterPreview() {
    signInPreview(selectedRole);
    navigate(redirectTo, { replace: true });
  }

  function switchView(nextMode: AuthViewMode) {
    setViewMode(nextMode);
    setFormError(null);
    setResetSentMessage(null);
    clearAuthError();
  }

  async function handleEmailSubmit(e: React.FormEvent) {
    e.preventDefault();
    setFormError(null);
    setResetSentMessage(null);
    clearAuthError();

    const trimmedEmail = email.trim();
    if (!isValidEmail(trimmedEmail)) {
      setFormError('Masukkan alamat email pengurus yang valid.');
      return;
    }
    if (!password) {
      setFormError('Masukkan kata sandi akun Anda.');
      return;
    }

    try {
      await signInWithEmail(trimmedEmail, password, rememberMe);
    } catch {
      // authError sudah ditangani oleh AuthContext.
    }
  }

  async function handleResetSubmit(e: React.FormEvent) {
    e.preventDefault();
    setFormError(null);
    setResetSentMessage(null);
    clearAuthError();

    const trimmedEmail = email.trim();
    if (!isValidEmail(trimmedEmail)) {
      setFormError('Masukkan alamat email pengurus yang valid untuk menerima tautan reset.');
      return;
    }

    try {
      await sendPasswordReset(trimmedEmail);
      setResetSentMessage(
        `Tautan pengaturan ulang kata sandi telah dikirim ke ${trimmedEmail}. Periksa kotak masuk atau folder spam Anda.`
      );
    } catch {
      // authError sudah ditangani oleh AuthContext.
    }
  }

  async function handleGoogleLogin() {
    setFormError(null);
    setResetSentMessage(null);
    clearAuthError();
    try {
      await signInWithGoogle();
    } catch {
      // authError sudah ditangani oleh AuthContext.
    }
  }

  if (!authReady || verifyingProfile) {
    return (
      <div className="min-h-screen bg-[#F5F1E8] geometric-lattice flex items-center justify-center p-4">
        <div className="bg-white border border-[#E0D8C8] rounded-xl px-8 py-10 max-w-sm w-full">
          <LoadingState
            label={
              verifyingProfile
                ? 'Memverifikasi profil dan hak akses pengurus...'
                : 'Memeriksa sesi autentikasi pengurus...'
            }
          />
        </div>
      </div>
    );
  }

  // Sesi Firebase valid tetapi belum/tidak berhak masuk dashboard: tampilkan status, bukan form login.
  if (restrictedAccount) {
    return (
      <PendingAccessView
        account={restrictedAccount}
        checking={verifyingProfile}
        onRefresh={() => void refreshAccount()}
        onSignOut={() => void signOut()}
      />
    );
  }

  const displayError = formError ?? authError;
  const isBusy = authLoading || verifyingProfile;

  return (
    <div className="min-h-screen bg-[#F5F1E8] geometric-lattice flex items-center justify-center p-4 sm:p-6 lg:p-10">
      <div className="w-full max-w-5xl bg-white border border-[#E0D8C8] rounded-2xl overflow-hidden grid grid-cols-1 lg:grid-cols-12 shadow-[0_18px_50px_-24px_rgba(16,54,41,0.22)]">
        {/* Panel Identitas Pengurus */}
        <aside className="lg:col-span-5 bg-[#103629] text-[#F5F1E8] p-7 sm:p-9 lg:p-10 flex flex-col justify-between gap-8 relative overflow-hidden">
          <div className="space-y-6 relative z-10">
            <PublicLink
              to="/"
              className="inline-flex items-center gap-3 text-white font-heading font-bold text-lg"
            >
              <SiteLogo variant="light" size={34} withName />
            </PublicLink>

            <div className="space-y-3 pt-2">
              <div className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#D5B778]">
                <IconShieldCheckFilled size={15} />
                <span>Portal Administrasi Pengurus</span>
              </div>
              <h2 className="text-2xl sm:text-[1.75rem] font-bold text-white leading-tight">
                {SITE_CONFIG.name}
              </h2>
              <p className="text-sm text-[#F5F1E8]/80 leading-relaxed">
                {SITE_CONFIG.locationFull}. Gunakan akun resmi pengurus untuk mengelola publikasi,
                agenda kegiatan, pendaftaran peserta, galeri, serta struktur kepengurusan.
              </p>
            </div>
          </div>

          <ul className="space-y-3.5 pt-6 border-t border-white/15 text-xs text-[#F5F1E8]/85 relative z-10">
            <li className="flex items-start gap-2.5">
              <IconLockFilled size={16} className="text-[#D5B778] shrink-0 mt-0.5" />
              <span>
                Autentikasi terintegrasi langsung dengan <strong className="text-white">Firebase Authentication</strong>.
              </span>
            </li>
            <li className="flex items-start gap-2.5">
              <IconShieldCheckFilled size={16} className="text-[#D5B778] shrink-0 mt-0.5" />
              <span>
                Hak akses menu ditentukan otomatis dari peran terdaftar di koleksi pengguna resmi.
              </span>
            </li>
            <li className="flex items-start gap-2.5">
              <IconKeyFilled size={16} className="text-[#D5B778] shrink-0 mt-0.5" />
              <span>
                Hanya akun yang telah didaftarkan sebagai pengurus yang dapat membuka dashboard.
              </span>
            </li>
          </ul>
        </aside>

        {/* Panel Form Login */}
        <section className="lg:col-span-7 p-7 sm:p-9 lg:p-11 flex flex-col justify-center space-y-6">
          <div className="flex items-center justify-between gap-4">
            <div className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#9E7E3E]">
              <IconLockFilled size={14} />
              <span>Area Pengurus</span>
            </div>
            <PublicLink
              to="/"
              className="inline-flex items-center gap-1 text-xs font-medium text-[#565B56] hover:text-[#174D38] transition-colors"
            >
              <IconCircleArrowLeftFilled size={16} />
              Kembali ke Situs
            </PublicLink>
          </div>

          <div>
            <h1 className="text-2xl sm:text-[1.75rem] font-bold text-[#103629] leading-tight">
              {viewMode === 'reset' ? 'Atur Ulang Kata Sandi' : 'Masuk ke Dashboard Pengurus'}
            </h1>
            <p className="mt-1.5 text-sm text-[#565B56] leading-relaxed">
              {isFirebaseMode
                ? viewMode === 'reset'
                  ? 'Masukkan email akun pengurus Anda untuk menerima tautan pengaturan ulang kata sandi.'
                  : 'Masuk menggunakan email dan kata sandi atau akun Google yang terdaftar pada Firebase Authentication.'
                : 'Pilih peran pratinjau di bawah ini untuk meninjau antarmuka pengelolaan dashboard.'}
            </p>
          </div>

          {displayError && (
            <div
              role="alert"
              className="flex items-start gap-2.5 p-3.5 bg-[#FDF2F2] border border-[#E5B8B8] rounded-lg text-xs text-[#9E2A2B]"
            >
              <IconAlertCircleFilled size={17} className="shrink-0 mt-0.5" />
              <p className="leading-relaxed">{displayError}</p>
            </div>
          )}

          {resetSentMessage && (
            <div
              role="status"
              className="flex items-start gap-2.5 p-3.5 bg-[#E9EFEA] border border-[#BDD1C1] rounded-lg text-xs text-[#174D38]"
            >
              <IconCircleCheckFilled size={17} className="shrink-0 mt-0.5" />
              <p className="leading-relaxed">{resetSentMessage}</p>
            </div>
          )}

          {isFirebaseMode ? (
            viewMode === 'reset' ? (
              <form onSubmit={handleResetSubmit} noValidate className="space-y-4">
                <div>
                  <label htmlFor="reset-email" className="block text-xs font-medium text-[#292D29] mb-1.5">
                    Email Pengurus
                  </label>
                  <div className="relative">
                    <IconMailFilled
                      size={17}
                      className="text-[#565B56] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
                    />
                    <input
                      id="reset-email"
                      type="email"
                      autoComplete="email"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      placeholder="nama@domain-organisasi.id"
                      className="w-full pl-10 pr-3.5 py-2.5 text-sm bg-[#FAF8F3] border border-[#E0D8C8] rounded-lg focus:outline-none focus:border-[#174D38]"
                    />
                  </div>
                </div>

                <button
                  type="submit"
                  disabled={isBusy}
                  className="w-full py-3 px-4 text-sm font-semibold text-white bg-[#174D38] hover:bg-[#103629] rounded-lg transition-colors disabled:opacity-50 cursor-pointer"
                >
                  {isBusy ? 'Mengirim...' : 'Kirim Tautan Reset Kata Sandi'}
                </button>

                <button
                  type="button"
                  onClick={() => switchView('login')}
                  className="w-full py-2.5 px-4 text-xs font-semibold text-[#174D38] hover:bg-[#FAF8F3] rounded-lg transition-colors cursor-pointer"
                >
                  Kembali ke halaman masuk
                </button>
              </form>
            ) : (
              <div className="space-y-5">
                <form onSubmit={handleEmailSubmit} noValidate className="space-y-4">
                  <div>
                    <label htmlFor="admin-email" className="block text-xs font-medium text-[#292D29] mb-1.5">
                      Email Pengurus
                    </label>
                    <div className="relative">
                      <IconMailFilled
                        size={17}
                        className="text-[#565B56] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
                      />
                      <input
                        id="admin-email"
                        type="email"
                        autoComplete="email"
                        value={email}
                        onChange={(e) => setEmail(e.target.value)}
                        placeholder="nama@domain-organisasi.id"
                        className="w-full pl-10 pr-3.5 py-2.5 text-sm bg-[#FAF8F3] border border-[#E0D8C8] rounded-lg focus:outline-none focus:border-[#174D38]"
                      />
                    </div>
                  </div>

                  <div>
                    <div className="flex items-center justify-between mb-1.5">
                      <label htmlFor="admin-password" className="block text-xs font-medium text-[#292D29]">
                        Kata Sandi
                      </label>
                      <button
                        type="button"
                        onClick={() => switchView('reset')}
                        className="text-xs font-medium text-[#174D38] hover:underline cursor-pointer"
                      >
                        Lupa kata sandi?
                      </button>
                    </div>
                    <div className="relative">
                      <IconKeyFilled
                        size={17}
                        className="text-[#565B56] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
                      />
                      <input
                        id="admin-password"
                        type={showPassword ? 'text' : 'password'}
                        autoComplete="current-password"
                        value={password}
                        onChange={(e) => setPassword(e.target.value)}
                        placeholder="Masukkan kata sandi"
                        className="w-full pl-10 pr-11 py-2.5 text-sm bg-[#FAF8F3] border border-[#E0D8C8] rounded-lg focus:outline-none focus:border-[#174D38]"
                      />
                      <button
                        type="button"
                        onClick={() => setShowPassword((prev) => !prev)}
                        aria-label={showPassword ? 'Sembunyikan kata sandi' : 'Tampilkan kata sandi'}
                        className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1.5 text-[#565B56] hover:text-[#174D38] cursor-pointer"
                      >
                        {showPassword ? <IconEyeOff size={17} /> : <IconEyeFilled size={17} />}
                      </button>
                    </div>
                  </div>

                  <label className="inline-flex items-center gap-2 text-xs text-[#565B56] cursor-pointer select-none">
                    <input
                      type="checkbox"
                      checked={rememberMe}
                      onChange={(e) => setRememberMe(e.target.checked)}
                      className="accent-[#174D38] w-3.5 h-3.5"
                    />
                    <span>Tetap masuk di perangkat ini</span>
                  </label>

                  <button
                    type="submit"
                    disabled={isBusy}
                    className="w-full py-3 px-4 text-sm font-semibold text-white bg-[#174D38] hover:bg-[#103629] rounded-lg transition-colors disabled:opacity-50 cursor-pointer"
                  >
                    {isBusy ? 'Memproses...' : 'Masuk dengan Email'}
                  </button>
                </form>

                <div className="relative py-1">
                  <div className="border-t border-[#E0D8C8]" />
                  <span className="absolute left-1/2 -translate-x-1/2 -top-2 bg-white px-3 text-[11px] text-[#565B56]">
                    atau
                  </span>
                </div>

                <button
                  type="button"
                  disabled={isBusy}
                  onClick={handleGoogleLogin}
                  className="w-full inline-flex items-center justify-center gap-2.5 py-2.5 px-4 text-sm font-semibold text-[#103629] bg-[#FAF8F3] border border-[#E0D8C8] hover:border-[#174D38] hover:bg-[#F5F1E8] rounded-lg transition-colors disabled:opacity-50 cursor-pointer"
                >
                  <IconBrandGoogleFilled size={18} className="text-[#174D38]" />
                  <span>{isBusy ? 'Memproses...' : 'Masuk dengan Akun Google'}</span>
                </button>
              </div>
            )
          ) : (
            <>
              <div className="flex items-start gap-2.5 p-3.5 bg-[#FAF8F3] border border-[#E0D8C8] rounded-lg text-xs text-[#565B56]">
                <IconInfoCircleFilled size={17} className="text-[#9E7E3E] shrink-0 mt-0.5" />
                <p className="leading-relaxed">
                  {requestedSource === 'firebase' && !isFirebaseReady ? (
                    <>
                      Mode <strong className="text-[#292D29]">Firebase</strong> diminta, tetapi
                      variabel <code className="text-[#174D38]">VITE_FIREBASE_*</code> belum lengkap.
                      Aplikasi otomatis memakai sesi pratinjau lokal.
                    </>
                  ) : (
                    <>
                      Firebase Authentication belum terhubung. Masuk di halaman ini hanya membuka{' '}
                      <strong className="text-[#292D29]">sesi pratinjau lokal</strong> tanpa
                      kredensial asli.
                    </>
                  )}
                </p>
              </div>

              <fieldset className="space-y-2.5">
                <legend className="text-xs font-semibold text-[#292D29] mb-1">
                  Pilih Peran Pratinjau (RBAC)
                </legend>
                {ROLE_OPTIONS.map((opt) => {
                  const active = selectedRole === opt.role;
                  return (
                    <label
                      key={opt.role}
                      className={`flex items-start gap-3 p-3 rounded-lg border cursor-pointer transition-colors ${
                        active
                          ? 'border-[#174D38] bg-[#FAF8F3]'
                          : 'border-[#E0D8C8] hover:border-[#D5B778]'
                      }`}
                    >
                      <input
                        type="radio"
                        name="preview-role"
                        value={opt.role}
                        checked={active}
                        onChange={() => setSelectedRole(opt.role)}
                        className="mt-0.5 accent-[#174D38]"
                      />
                      <div className="min-w-0">
                        <span className="block text-sm font-semibold text-[#292D29]">
                          {USER_ROLE_LABELS[opt.role]}
                        </span>
                        <span className="block text-xs text-[#565B56] mt-0.5">{opt.desc}</span>
                      </div>
                    </label>
                  );
                })}
              </fieldset>

              <button
                type="button"
                onClick={handleEnterPreview}
                className="w-full py-3 px-4 text-sm font-semibold text-white bg-[#174D38] hover:bg-[#103629] rounded-lg transition-colors cursor-pointer"
              >
                Buka Dashboard Pratinjau
              </button>
            </>
          )}
        </section>
      </div>
    </div>
  );
}
