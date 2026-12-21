import { lazy, Suspense, useEffect } from 'react';
import { BrowserRouter, Navigate, Route, Routes, useLocation } from 'react-router-dom';
import { AuthProvider } from '@/src/contexts/AuthContext';
import { DataProvider } from '@/src/hooks/useDataStore';
import { SiteHead } from '@/src/components/common/SiteHead';
import { ErrorBoundary } from '@/src/components/common/ErrorBoundary';
import { LoadingState } from '@/src/components/common/StateViews';
import { ToastContainer } from '@/src/components/common/ToastContainer';
import { PublicLayout } from '@/src/components/layout/PublicLayout';
import { AdminLayout } from '@/src/components/layout/AdminLayout';

import { HomePage } from '@/src/pages/public/HomePage';
import { AboutPage } from '@/src/pages/public/AboutPage';
import { ProgramsPage } from '@/src/pages/public/ProgramsPage';
import { EventsPage } from '@/src/pages/public/EventsPage';
import { EventDetailPage } from '@/src/pages/public/EventDetailPage';
import { ArticlesPage } from '@/src/pages/public/ArticlesPage';
import { ArticleDetailPage } from '@/src/pages/public/ArticleDetailPage';
import { GalleryPage } from '@/src/pages/public/GalleryPage';
import { OrganizationPage } from '@/src/pages/public/OrganizationPage';
import { JoinPage } from '@/src/pages/public/JoinPage';
import { ContactPage } from '@/src/pages/public/ContactPage';

const AdminLoginPage = lazy(() =>
  import('@/src/pages/admin/AdminLoginPage').then((m) => ({ default: m.AdminLoginPage }))
);
const AdminOverviewPage = lazy(() =>
  import('@/src/pages/admin/AdminOverviewPage').then((m) => ({ default: m.AdminOverviewPage }))
);
const AdminArticlesPage = lazy(() =>
  import('@/src/pages/admin/AdminArticlesPage').then((m) => ({ default: m.AdminArticlesPage }))
);
const AdminEventsPage = lazy(() =>
  import('@/src/pages/admin/AdminEventsPage').then((m) => ({ default: m.AdminEventsPage }))
);
const AdminGalleryPage = lazy(() =>
  import('@/src/pages/admin/AdminGalleryPage').then((m) => ({ default: m.AdminGalleryPage }))
);
const AdminOrganizationPage = lazy(() =>
  import('@/src/pages/admin/AdminOrganizationPage').then((m) => ({
    default: m.AdminOrganizationPage,
  }))
);
const AdminMembershipsPage = lazy(() =>
  import('@/src/pages/admin/AdminMembershipsPage').then((m) => ({
    default: m.AdminMembershipsPage,
  }))
);
const AdminAnnouncementsPage = lazy(() =>
  import('@/src/pages/admin/AdminAnnouncementsPage').then((m) => ({
    default: m.AdminAnnouncementsPage,
  }))
);
const AdminUsersPage = lazy(() =>
  import('@/src/pages/admin/AdminUsersPage').then((m) => ({ default: m.AdminUsersPage }))
);
const AdminRegistrationsPage = lazy(() =>
  import('@/src/pages/admin/AdminRegistrationsPage').then((m) => ({
    default: m.AdminRegistrationsPage,
  }))
);
const AdminContentPage = lazy(() =>
  import('@/src/pages/admin/AdminContentPage').then((m) => ({ default: m.AdminContentPage }))
);
const AdminSettingsPage = lazy(() =>
  import('@/src/pages/admin/AdminSettingsPage').then((m) => ({ default: m.AdminSettingsPage }))
);

function ScrollToTop() {
  const { pathname } = useLocation();
  useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'auto' });
  }, [pathname]);
  return null;
}

function AdminRouteFallback() {
  return (
    <div className="min-h-[50vh] flex items-center justify-center p-4">
      <LoadingState label="Memuat halaman dashboard..." />
    </div>
  );
}

export default function App() {
  return (
    <ErrorBoundary>
      <AuthProvider>
        <DataProvider>
          <BrowserRouter>
            <ScrollToTop />
            <SiteHead />
            <Suspense fallback={<AdminRouteFallback />}>
              <Routes>
                {/* Public Website Routes */}
                <Route element={<PublicLayout />}>
                  <Route path="/" element={<HomePage />} />
                  <Route path="/tentang" element={<AboutPage />} />
                  <Route path="/program" element={<ProgramsPage />} />
                  <Route path="/kegiatan" element={<EventsPage />} />
                  <Route path="/kegiatan/:slug" element={<EventDetailPage />} />
                  <Route path="/artikel" element={<ArticlesPage />} />
                  <Route path="/artikel/:slug" element={<ArticleDetailPage />} />
                  <Route path="/galeri" element={<GalleryPage />} />
                  <Route path="/kepengurusan" element={<OrganizationPage />} />
                  <Route path="/bergabung" element={<JoinPage />} />
                  <Route path="/kontak" element={<ContactPage />} />
                </Route>

                {/* Admin Auth */}
                <Route path="/admin/login" element={<AdminLoginPage />} />

                {/* Protected Admin Dashboard Routes */}
                <Route path="/admin" element={<AdminLayout />}>
                  <Route index element={<AdminOverviewPage />} />
                  <Route path="artikel" element={<AdminArticlesPage />} />
                  <Route path="kegiatan" element={<AdminEventsPage />} />
                  <Route path="pendaftaran" element={<AdminRegistrationsPage />} />
                  <Route path="galeri" element={<AdminGalleryPage />} />
                  <Route path="kepengurusan" element={<AdminOrganizationPage />} />
                  <Route path="keanggotaan" element={<AdminMembershipsPage />} />
                  <Route path="pengumuman" element={<AdminAnnouncementsPage />} />
                  <Route path="pengguna" element={<AdminUsersPage />} />
                  <Route path="konten" element={<AdminContentPage />} />
                  <Route path="beranda" element={<Navigate to="/admin/konten?halaman=beranda" replace />} />
                  <Route path="pengaturan" element={<AdminSettingsPage />} />
                </Route>

                {/* Catch-all fallback */}
                <Route path="*" element={<Navigate to="/" replace />} />
              </Routes>
            </Suspense>
            <ToastContainer />
          </BrowserRouter>
        </DataProvider>
      </AuthProvider>
    </ErrorBoundary>
  );
}
