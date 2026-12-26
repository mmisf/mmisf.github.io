import { useState } from 'react';
import { PublicLink } from '@/src/components/common/PublicLink';
import { Link, Navigate, NavLink, Outlet, useLocation } from 'react-router-dom';
import {
  IconArticleFilled,
  IconBellFilled,
  IconCalendarEventFilled,
  IconCashBanknoteFilled,
  IconChevronDownFilled,
  IconCircleXFilled,
  IconClipboardCheckFilled,
  IconExternalLinkFilled,
  IconHomeFilled,
  IconLayoutDashboardFilled,
  IconLockFilled,
  IconLogout,
  IconMenu2Filled,
  IconPhotoFilled,
  IconSettingsFilled,
  IconShieldFilled,
  IconUserFilled,
  IconUserSquareRoundedFilled,
} from '@tabler/icons-react';
import { SiteLogo } from '@/src/components/common/SiteLogo';
import { LoadingState } from '@/src/components/common/StateViews';
import { useSiteIdentity } from '@/src/hooks/useSiteContent';
import { useAuth } from '@/src/contexts/AuthContext';
import { useDataStore } from '@/src/hooks/useDataStore';
import { USER_ROLE_LABELS, type UserRole } from '@/src/types/models';
import { getInitials } from '@/src/utils/format';

const ALL_STAFF: UserRole[] = [
  'super_admin',
  'administrator',
  'editor',
  'event_manager',
  'organization_manager',
  'bendahara',
];
const SUPER_ADMIN_ONLY: UserRole[] = ['super_admin'];
const ADMIN_ROLES: UserRole[] = ['super_admin', 'administrator'];
const EDITOR_ROLES: UserRole[] = ['super_admin', 'administrator', 'editor'];
const EVENT_ROLES: UserRole[] = ['super_admin', 'administrator', 'event_manager'];
const ORG_ROLES: UserRole[] = ['super_admin', 'administrator', 'organization_manager'];
// Bendahara mencatat; Super Admin & Administrator hanya melihat (termasuk nota).
const FINANCE_ROLES: UserRole[] = ['bendahara', 'super_admin', 'administrator'];

const ADMIN_NAV = [
  { to: '/admin', label: 'Ringkasan', icon: IconLayoutDashboardFilled, end: true, roles: ALL_STAFF },
  { to: '/admin/artikel', label: 'Artikel', icon: IconArticleFilled, roles: EDITOR_ROLES },
  { to: '/admin/kegiatan', label: 'Kegiatan', icon: IconCalendarEventFilled, roles: EVENT_ROLES },
  { to: '/admin/pendaftaran', label: 'Pendaftaran', icon: IconClipboardCheckFilled, roles: EVENT_ROLES },
  { to: '/admin/galeri', label: 'Galeri & Album', icon: IconPhotoFilled, roles: EDITOR_ROLES },
  { to: '/admin/kepengurusan', label: 'Kepengurusan', icon: IconUserFilled, roles: ORG_ROLES },
  { to: '/admin/keuangan', label: 'Keuangan', icon: IconCashBanknoteFilled, roles: FINANCE_ROLES },
  { to: '/admin/keanggotaan', label: 'Minat Anggota', icon: IconUserSquareRoundedFilled, roles: ADMIN_ROLES },
  { to: '/admin/pengumuman', label: 'Pengumuman', icon: IconBellFilled, roles: ADMIN_ROLES },
  { to: '/admin/pengguna', label: 'Pengguna & Peran', icon: IconShieldFilled, roles: ADMIN_ROLES },
  { to: '/admin/konten', label: 'Konten Halaman', icon: IconHomeFilled, roles: SUPER_ADMIN_ONLY },
  { to: '/admin/pengaturan', label: 'Pengaturan Umum', icon: IconSettingsFilled, roles: ADMIN_ROLES },
];

const ROUTE_TITLES: Record<string, string> = {
  '/admin': 'Ringkasan Dashboard',
  '/admin/artikel': 'Manajemen Artikel & Konten',
  '/admin/kegiatan': 'Manajemen Kegiatan',
  '/admin/pendaftaran': 'Manajemen Pendaftaran Kegiatan',
  '/admin/galeri': 'Manajemen Galeri & Album',
  '/admin/kepengurusan': 'Manajemen Struktur Kepengurusan',
  '/admin/keuangan': 'Keuangan: Kas Umum & Kas Event',
  '/admin/keanggotaan': 'Tinjauan Minat Keanggotaan',
  '/admin/pengumuman': 'Manajemen Pengumuman',
  '/admin/pengguna': 'Pengguna & Hak Akses (RBAC)',
  '/admin/konten': 'Konten Halaman',
  '/admin/pengaturan': 'Pengaturan Umum Organisasi',
};

export function AdminLayout() {
  const identity = useSiteIdentity();
  const { authReady, isFirebaseMode } = useAuth();
  const { currentUser, signOutPreview } = useDataStore();
  const location = useLocation();
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);

  if (!authReady) {
    return (
      <div className="min-h-screen bg-[#F5F1E8] flex items-center justify-center p-4">
        <LoadingState label="Memeriksa sesi autentikasi pengurus..." />
      </div>
    );
  }

  // Akun tanpa profil aktif (belum terdaftar/nonaktif) diarahkan ke halaman login,
  // yang menampilkan status persetujuan — halaman admin tidak pernah dirender.
  if (!currentUser) {
    return <Navigate to="/admin/login" replace state={{ from: location.pathname }} />;
  }

  const pageTitle = ROUTE_TITLES[location.pathname] ?? 'Dashboard Pengurus';
  const visibleNav = ADMIN_NAV.filter((item) => item.roles.includes(currentUser.role));
  const matchedNav = ADMIN_NAV.find((item) =>
    item.end ? location.pathname === item.to : location.pathname.startsWith(item.to)
  );
  const isRouteAllowed = !matchedNav || matchedNav.roles.includes(currentUser.role);

  return (
    <div className="min-h-screen bg-[#F5F1E8] text-[#292D29] flex">
      {/* Mobile overlay */}
      {sidebarOpen && (
        <div
          className="fixed inset-0 z-40 bg-[#103629]/50 lg:hidden"
          onClick={() => setSidebarOpen(false)}
          aria-hidden="true"
        />
      )}

      {/* Sidebar */}
      <aside
        className={`fixed inset-y-0 left-0 z-50 w-64 bg-[#103629] text-[#F5F1E8] flex flex-col transform transition-transform duration-200 lg:static lg:translate-x-0 ${
          sidebarOpen ? 'translate-x-0' : '-translate-x-full'
        }`}
      >
        <div className="h-16 px-5 flex items-center justify-between border-b border-white/10 shrink-0">
          <Link to="/admin" className="inline-flex items-center gap-2.5 text-white font-heading font-bold text-base">
            <SiteLogo variant="light" size={26} withName nameClassName="truncate" />
          </Link>
          <button
            type="button"
            onClick={() => setSidebarOpen(false)}
            className="lg:hidden p-1 text-[#F5F1E8]/80 hover:text-white cursor-pointer"
            aria-label="Tutup navigasi"
          >
            <IconCircleXFilled size={22} />
          </button>
        </div>

        <nav aria-label="Menu dashboard" className="flex-1 overflow-y-auto px-3 py-5 space-y-1">
          {visibleNav.map((item) => {
            const Icon = item.icon;
            return (
              <NavLink
                key={item.to}
                to={item.to}
                end={item.end}
                onClick={() => setSidebarOpen(false)}
                className={({ isActive }) =>
                  `flex items-center gap-3 px-3 py-2.5 rounded-md text-sm font-medium transition-colors whitespace-nowrap ${
                    isActive
                      ? 'bg-[#174D38] text-white'
                      : 'text-[#F5F1E8]/80 hover:bg-white/5 hover:text-white'
                  }`
                }
              >
                <Icon size={18} className="shrink-0 text-[#D5B778]" />
                <span className="truncate">{item.label}</span>
              </NavLink>
            );
          })}
        </nav>

        <div className="p-4 border-t border-white/10 space-y-2 shrink-0">
          <PublicLink
            to="/"
            className="flex items-center gap-2.5 px-3 py-2 text-xs font-medium text-[#F5F1E8]/80 hover:text-white hover:bg-white/5 rounded-md transition-colors"
          >
            <IconExternalLinkFilled size={16} />
            <span>Lihat Situs Publik</span>
          </PublicLink>
          <button
            type="button"
            onClick={signOutPreview}
            className="w-full flex items-center gap-2.5 px-3 py-2 text-xs font-medium text-[#F5F1E8]/80 hover:text-white hover:bg-white/5 rounded-md transition-colors cursor-pointer"
          >
            <IconLogout size={16} />
            <span>{isFirebaseMode ? 'Keluar Akun' : 'Keluar Pratinjau'}</span>
          </button>
        </div>
      </aside>

      {/* Main Column */}
      <div className="flex-1 flex flex-col min-w-0">
        {/* Top Bar */}
        <header className="sticky top-0 z-30 h-16 bg-white border-b border-[#E2DACB] px-4 sm:px-6 flex items-center justify-between gap-4 shrink-0">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setSidebarOpen(true)}
              className="lg:hidden p-2 -ml-2 text-[#174D38] hover:bg-[#F5F1E8] rounded-md cursor-pointer"
              aria-label="Buka menu dashboard"
            >
              <IconMenu2Filled size={21} />
            </button>
            <div className="min-w-0">
              <p className="text-[11px] text-[#565B56] truncate">
                {isFirebaseMode ? 'Dashboard / Firebase Terhubung' : 'Dashboard / Mode Pratinjau'}
              </p>
              <h1 className="text-sm sm:text-base font-semibold text-[#103629] truncate">
                {pageTitle}
              </h1>
            </div>
          </div>

          <div className="relative shrink-0">
            <button
              type="button"
              onClick={() => setMenuOpen((v) => !v)}
              className="flex items-center gap-2.5 pl-2 pr-3 py-1.5 rounded-md hover:bg-[#F5F1E8] transition-colors cursor-pointer"
              aria-expanded={menuOpen}
            >
              <div className="w-8 h-8 rounded-md bg-[#174D38] text-white text-xs font-bold flex items-center justify-center shrink-0">
                {getInitials(currentUser.name)}
              </div>
              <div className="hidden sm:block text-left leading-tight">
                <p className="text-xs font-semibold text-[#292D29] max-w-[160px] truncate">
                  {currentUser.name}
                </p>
                <p className="text-[11px] text-[#5A5F5A]">{USER_ROLE_LABELS[currentUser.role]}</p>
              </div>
              <IconChevronDownFilled size={15} className="text-[#565B56]" />
            </button>

            {menuOpen && (
              <div className="absolute right-0 mt-2 w-56 bg-white border border-[#E0D8C8] rounded-xl shadow-lg py-1.5 z-40">
                <div className="px-3.5 py-2 border-b border-[#E0D8C8]">
                  <p className="text-xs font-semibold text-[#292D29] truncate">{currentUser.name}</p>
                  <p className="text-[11px] text-[#565B56] truncate">{currentUser.email}</p>
                </div>
                <PublicLink
                  to="/"
                  onClick={() => setMenuOpen(false)}
                  className="flex items-center gap-2 px-3.5 py-2 text-xs text-[#292D29] hover:bg-[#F5F1E8]"
                >
                  <IconExternalLinkFilled size={15} />
                  Buka Situs Publik
                </PublicLink>
                <button
                  type="button"
                  onClick={() => {
                    setMenuOpen(false);
                    signOutPreview();
                  }}
                  className="w-full flex items-center gap-2 px-3.5 py-2 text-xs text-[#9E2A2B] hover:bg-[#FDF2F2] cursor-pointer"
                >
                  <IconLogout size={15} />
                  Keluar dari Dashboard
                </button>
              </div>
            )}
          </div>
        </header>

        <main className="flex-1 p-4 sm:p-6 lg:p-8 max-w-7xl w-full mx-auto">
          {isRouteAllowed ? (
            <Outlet />
          ) : (
            <div className="max-w-lg mx-auto my-12 bg-white border border-[#E0D8C8] rounded-xl p-8 text-center space-y-4">
              <div className="w-12 h-12 rounded-xl bg-[#FDF2F2] text-[#9E2A2B] flex items-center justify-center mx-auto">
                <IconLockFilled size={24} />
              </div>
              <h2 className="text-lg font-bold text-[#103629]">Akses Dibatasi</h2>
              <p className="text-sm text-[#565B56] leading-relaxed">
                Peran Anda (<strong className="text-[#292D29]">{USER_ROLE_LABELS[currentUser.role]}</strong>) tidak
                memiliki izin untuk membuka halaman ini. Silakan kembali ke ringkasan atau hubungi
                Super Administrator jika memerlukan akses tambahan.
              </p>
              <Link
                to="/admin"
                className="inline-flex items-center justify-center px-5 py-2.5 text-sm font-semibold text-white bg-[#174D38] hover:bg-[#103629] rounded-lg transition-colors"
              >
                Kembali ke Ringkasan
              </Link>
            </div>
          )}
        </main>
      </div>
    </div>
  );
}
