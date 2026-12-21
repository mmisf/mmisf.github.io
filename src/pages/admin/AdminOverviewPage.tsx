import { Link } from 'react-router-dom';
import {
  IconArticleFilled,
  IconCalendarEventFilled,
  IconCircleArrowRightFilled,
  IconClipboardCheckFilled,
  IconPhotoFilled,
  IconSettingsFilled,
  IconUserSquareRoundedFilled,
} from '@tabler/icons-react';
import { LoadingState, PreviewDataNotice } from '@/src/components/common/StateViews';
import { StatusLabel } from '@/src/components/common/StatusLabel';
import { useDataStore } from '@/src/hooks/useDataStore';
import { formatDateID, isUpcomingEvent } from '@/src/utils/format';

export function AdminOverviewPage() {
  const { metrics, events, applications, announcements, currentUser, loading } = useDataStore();

  if (loading) return <LoadingState label="Memuat ringkasan dashboard..." />;

  const role = currentUser?.role;
  const isAdmin = role === 'super_admin' || role === 'administrator';
  const isEditor = isAdmin || role === 'editor';
  const isEventMgr = isAdmin || role === 'event_manager';

  const kpis = [
    { label: 'Total Artikel', value: metrics.totalArticles, hint: `${metrics.publishedArticles} diterbitkan` },
    { label: 'Artikel Terbit', value: metrics.publishedArticles, hint: 'Tampil di situs publik' },
    { label: 'Total Kegiatan', value: metrics.totalEvents, hint: `${metrics.upcomingEvents} mendatang` },
    { label: 'Kegiatan Mendatang', value: metrics.upcomingEvents, hint: 'Aktif terjadwal' },
    ...(isEventMgr
      ? [{ label: 'Total Pendaftar', value: metrics.totalRegistrations, hint: 'Seluruh kegiatan' }]
      : []),
    { label: 'Album Galeri', value: metrics.galleryAlbums, hint: 'Arsip dokumentasi' },
    ...(isAdmin
      ? [{ label: 'Pengajuan Menunggu', value: metrics.pendingApplications, hint: 'Perlu ditinjau' }]
      : []),
  ];

  const quickActions = [
    ...(isEditor
      ? [{ to: '/admin/artikel', label: 'Kelola Artikel', icon: IconArticleFilled }]
      : []),
    ...(isEventMgr
      ? [
          { to: '/admin/kegiatan', label: 'Kelola Kegiatan', icon: IconCalendarEventFilled },
          { to: '/admin/pendaftaran', label: 'Kelola Pendaftaran', icon: IconClipboardCheckFilled },
        ]
      : []),
    ...(isEditor
      ? [{ to: '/admin/galeri', label: 'Kelola Galeri', icon: IconPhotoFilled }]
      : []),
    ...(isAdmin
      ? [
          { to: '/admin/keanggotaan', label: 'Tinjau Anggota', icon: IconUserSquareRoundedFilled },
          { to: '/admin/pengaturan', label: 'Pengaturan Umum', icon: IconSettingsFilled },
        ]
      : []),
  ];

  const upcomingList = events
    .filter((e) => isUpcomingEvent(e.startDate, e.endDate))
    .slice(0, 4);
  const recentApps = applications.slice(0, 4);

  return (
    <div className="space-y-8">
      <PreviewDataNotice compact />

      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-4">
        {kpis.map((kpi) => (
          <div key={kpi.label} className="bg-white border border-[#E0D8C8] rounded-xl p-5">
            <p className="text-xs font-medium text-[#565B56]">{kpi.label}</p>
            <p className="mt-2 text-3xl font-extrabold text-[#103629] tabular-nums">{kpi.value}</p>
            <p className="mt-1 text-xs text-[#565B56]">{kpi.hint}</p>
          </div>
        ))}
      </div>

      {/* Quick Actions */}
      {quickActions.length > 0 && (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
          {quickActions.map((action) => {
            const Icon = action.icon;
            return (
              <Link
                key={action.to}
                to={action.to}
                className="flex items-center justify-between gap-2 px-4 py-3.5 bg-[#174D38] hover:bg-[#103629] text-white rounded-lg text-sm font-medium editorial-btn"
              >
                <span className="inline-flex items-center gap-2.5">
                  <Icon size={18} className="text-[#D5B778]" />
                  {action.label}
                </span>
                <IconCircleArrowRightFilled size={17} className="text-[#D5B778]" />
              </Link>
            );
          })}
        </div>
      )}

      <div className={`grid grid-cols-1 ${isAdmin ? 'lg:grid-cols-2' : ''} gap-6`}>
        <section className="bg-white border border-[#E0D8C8] rounded-xl overflow-hidden">
          <div className="px-5 py-4 border-b border-[#E0D8C8] flex items-center justify-between">
            <h2 className="text-base font-bold text-[#103629]">Agenda Mendatang</h2>
            {isEventMgr && (
              <Link to="/admin/kegiatan" className="text-xs font-semibold text-[#174D38] hover:underline">
                Kelola
              </Link>
            )}
          </div>
          <div className="divide-y divide-[#E0D8C8]">
            {upcomingList.length === 0 ? (
              <p className="p-5 text-sm text-[#565B56]">Belum ada agenda mendatang.</p>
            ) : (
              upcomingList.map((evt) => (
                <div key={evt.id} className="px-5 py-3.5 flex items-center justify-between gap-4">
                  <div className="min-w-0">
                    <p className="text-sm font-medium text-[#292D29] truncate">{evt.title}</p>
                    <p className="text-xs text-[#565B56] mt-0.5 tabular-nums">
                      {formatDateID(evt.startDate)} · Kuota {evt.capacity}
                    </p>
                  </div>
                  <StatusLabel status={evt.registrationStatus} />
                </div>
              ))
            )}
          </div>
        </section>

        {isAdmin && (
          <section className="bg-white border border-[#E0D8C8] rounded-xl overflow-hidden">
            <div className="px-5 py-4 border-b border-[#E0D8C8] flex items-center justify-between">
              <h2 className="text-base font-bold text-[#103629]">Pengajuan Anggota Terbaru</h2>
              <Link to="/admin/keanggotaan" className="text-xs font-semibold text-[#174D38] hover:underline">
                Tinjau
              </Link>
            </div>
            <div className="divide-y divide-[#E0D8C8]">
              {recentApps.length === 0 ? (
                <p className="p-5 text-sm text-[#565B56]">Belum ada pengajuan anggota.</p>
              ) : (
                recentApps.map((app) => (
                  <div key={app.id} className="px-5 py-3.5 flex items-center justify-between gap-4">
                    <div className="min-w-0">
                      <p className="text-sm font-medium text-[#292D29] truncate">{app.fullName}</p>
                      <p className="text-xs text-[#565B56] mt-0.5 truncate">
                        {app.interest} · {formatDateID(app.createdAt)}
                      </p>
                    </div>
                    <StatusLabel status={app.status} />
                  </div>
                ))
              )}
            </div>
          </section>
        )}
      </div>

      <section className="bg-white border border-[#E0D8C8] rounded-xl overflow-hidden">
        <div className="px-5 py-4 border-b border-[#E0D8C8] flex items-center justify-between">
          <h2 className="text-base font-bold text-[#103629]">Pengumuman {isAdmin ? 'Internal & Publik' : 'Publik'}</h2>
          {isAdmin && (
            <Link to="/admin/pengumuman" className="text-xs font-semibold text-[#174D38] hover:underline">
              Semua pengumuman
            </Link>
          )}
        </div>
        <div className="divide-y divide-[#E0D8C8]">
          {announcements.length === 0 ? (
            <p className="p-5 text-sm text-[#565B56]">Belum ada pengumuman yang tersedia.</p>
          ) : (
            announcements.map((ann) => (
              <div key={ann.id} className="px-5 py-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                <div className="min-w-0">
                  <p className="text-sm font-medium text-[#292D29]">{ann.title}</p>
                  <p className="text-xs text-[#565B56] mt-0.5 line-clamp-1">{ann.content}</p>
                </div>
                <StatusLabel status={ann.status} />
              </div>
            ))
          )}
        </div>
      </section>
    </div>
  );
}
