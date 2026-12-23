import React, { useEffect, useState } from 'react';
import {
  IconCheckFilled,
  IconInfoCircleFilled,
  IconSettingsFilled,
  IconShieldCheckFilled,
} from '@tabler/icons-react';
import { LoadingState, PreviewDataNotice } from '@/src/components/common/StateViews';
import { useDataStore } from '@/src/hooks/useDataStore';
import { formatDateTimeID, instagramProfile, isGoogleMapsUrl, whatsappLink } from '@/src/utils/format';
import { SITE_CONFIG } from '@/src/config/site';

export function AdminSettingsPage() {
  const { settings, dataSource, loading, updateSettings } = useDataStore();
  const isFirebaseMode = dataSource === 'firebase';

  const [organizationName, setOrganizationName] = useState('');
  const [shortName, setShortName] = useState('');
  const [location, setLocation] = useState('');
  const [supportingDescription, setSupportingDescription] = useState('');
  const [address, setAddress] = useState('');
  const [email, setEmail] = useState('');
  const [whatsapp, setWhatsapp] = useState('');
  const [instagram, setInstagram] = useState('');
  const [mapsUrl, setMapsUrl] = useState('');
  const [officeHours, setOfficeHours] = useState('');
  const [registrationOpenGlobally, setRegistrationOpenGlobally] = useState(true);
  const [showAnnouncementBanner, setShowAnnouncementBanner] = useState(true);

  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!settings) return;
    setOrganizationName(settings.organizationName);
    setShortName(settings.shortName);
    setLocation(settings.location);
    setSupportingDescription(settings.supportingDescription);
    setAddress(settings.address);
    setEmail(settings.email);
    setWhatsapp(settings.whatsapp);
    setInstagram(settings.instagram);
    setMapsUrl(settings.mapsUrl ?? '');
    setOfficeHours(settings.officeHours);
    setRegistrationOpenGlobally(settings.registrationOpenGlobally);
    setShowAnnouncementBanner(settings.showAnnouncementBanner);
  }, [settings]);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);

    if (organizationName.trim().length < 4) {
      setError('Nama resmi organisasi minimal 4 karakter.');
      return;
    }
    if (shortName.trim().length < 2) {
      setError('Nama singkat organisasi minimal 2 karakter.');
      return;
    }
    if (location.trim().length < 4) {
      setError('Lokasi organisasi wajib diisi.');
      return;
    }

    if (mapsUrl.trim() && !isGoogleMapsUrl(mapsUrl)) {
      setError('Link Google Maps harus diawali https://maps.app.goo.gl/ atau https://www.google.com/maps/.');
      return;
    }

    try {
      setSaving(true);
      await updateSettings({
        organizationName: organizationName.trim(),
        shortName: shortName.trim(),
        location: location.trim(),
        supportingDescription: supportingDescription.trim(),
        address: address.trim(),
        email: email.trim(),
        whatsapp: whatsapp.trim(),
        instagram: instagram.trim(),
        // Ditulis hanya bila diisi/pernah diisi, agar tetap lolos aturan Firestore versi lama.
        ...(mapsUrl.trim() || settings?.mapsUrl ? { mapsUrl: mapsUrl.trim() } : {}),
        officeHours: officeHours.trim(),
        registrationOpenGlobally,
        showAnnouncementBanner,
      });
    } catch (err) {
      setError(
        err instanceof Error ? err.message : 'Gagal menyimpan pengaturan. Silakan coba kembali.'
      );
    } finally {
      setSaving(false);
    }
  }

  if (loading || !settings) return <LoadingState label="Memuat pengaturan..." />;

  return (
    <div className="space-y-6 max-w-4xl">
      <PreviewDataNotice compact />

      <form onSubmit={handleSubmit} noValidate className="space-y-6">
        {error && (
          <p
            role="alert"
            className="text-sm text-[#9E2A2B] bg-[#FDF2F2] border border-[#F2CCCC] rounded-xl px-4 py-3"
          >
            {error}
          </p>
        )}

        {/* Identitas Umum */}
        <section className="bg-white border border-[#E0D8C8] rounded-xl p-6 space-y-5">
          <div className="flex items-center justify-between border-b border-[#E0D8C8] pb-3.5">
            <div className="flex items-center gap-2.5">
              <IconSettingsFilled size={19} className="text-[#174D38]" />
              <h2 className="text-base font-bold text-[#103629]">Identitas Organisasi</h2>
            </div>
            <span className="text-xs text-[#565B56] tabular-nums">
              Diperbarui: {formatDateTimeID(settings.updatedAt)}
            </span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label htmlFor="st-org" className="block text-xs font-medium text-[#292D29] mb-1.5">
                Nama Resmi Organisasi *
              </label>
              <input
                id="st-org"
                value={organizationName}
                onChange={(e) => setOrganizationName(e.target.value)}
                className="w-full px-3.5 py-2.5 text-sm bg-[#FAF8F3] border border-[#E0D8C8] rounded-lg focus:border-[#174D38]"
              />
            </div>
            <div>
              <label htmlFor="st-short" className="block text-xs font-medium text-[#292D29] mb-1.5">
                Nama Singkat *
              </label>
              <input
                id="st-short"
                value={shortName}
                onChange={(e) => setShortName(e.target.value)}
                className="w-full px-3.5 py-2.5 text-sm bg-[#FAF8F3] border border-[#E0D8C8] rounded-lg focus:border-[#174D38]"
              />
            </div>
          </div>

          <div>
            <label htmlFor="st-loc" className="block text-xs font-medium text-[#292D29] mb-1.5">
              Lokasi *
            </label>
            <input
              id="st-loc"
              value={location}
              onChange={(e) => setLocation(e.target.value)}
              className="w-full px-3.5 py-2.5 text-sm bg-[#FAF8F3] border border-[#E0D8C8] rounded-lg focus:border-[#174D38]"
            />
          </div>

          <div>
            <label htmlFor="st-desc" className="block text-xs font-medium text-[#292D29] mb-1.5">
              Deskripsi Pendukung
            </label>
            <textarea
              id="st-desc"
              rows={3}
              value={supportingDescription}
              onChange={(e) => setSupportingDescription(e.target.value)}
              className="w-full px-3.5 py-2.5 text-sm bg-[#FAF8F3] border border-[#E0D8C8] rounded-lg focus:border-[#174D38]"
            />
          </div>
        </section>

        {/* Kontak & Media */}
        <section className="bg-white border border-[#E0D8C8] rounded-xl p-6 space-y-5">
          <h2 className="text-base font-bold text-[#103629] border-b border-[#E0D8C8] pb-3.5">
            Informasi Kontak Resmi
          </h2>

          <div>
            <label htmlFor="st-addr" className="block text-xs font-medium text-[#292D29] mb-1.5">
              Alamat Sekretariat
            </label>
            <input
              id="st-addr"
              value={address}
              onChange={(e) => setAddress(e.target.value)}
              className="w-full px-3.5 py-2.5 text-sm bg-[#FAF8F3] border border-[#E0D8C8] rounded-lg focus:border-[#174D38]"
            />
          </div>

          <div>
            <label htmlFor="st-maps" className="block text-xs font-medium text-[#292D29] mb-1.5">
              Link Google Maps
            </label>
            <input
              id="st-maps"
              type="url"
              value={mapsUrl}
              onChange={(e) => setMapsUrl(e.target.value)}
              placeholder={SITE_CONFIG.contactPlaceholders.mapsUrl}
              className="w-full px-3.5 py-2.5 text-sm bg-[#FAF8F3] border border-[#E0D8C8] rounded-lg focus:border-[#174D38]"
            />
            <p className="mt-1 text-[11px] text-[#565B56]">
              Dibuka saat alamat/lokasi di footer dan halaman Kontak diklik. Di Google Maps: Bagikan → Salin link.
              {!mapsUrl.trim() && ' Bila kosong, memakai link bawaan sekretariat.'}
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label htmlFor="st-email" className="block text-xs font-medium text-[#292D29] mb-1.5">
                Email Resmi
              </label>
              <input
                id="st-email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="w-full px-3.5 py-2.5 text-sm bg-[#FAF8F3] border border-[#E0D8C8] rounded-lg focus:border-[#174D38]"
              />
            </div>
            <div>
              <label htmlFor="st-hours" className="block text-xs font-medium text-[#292D29] mb-1.5">
                Jadwal Layanan
              </label>
              <input
                id="st-hours"
                value={officeHours}
                onChange={(e) => setOfficeHours(e.target.value)}
                className="w-full px-3.5 py-2.5 text-sm bg-[#FAF8F3] border border-[#E0D8C8] rounded-lg focus:border-[#174D38]"
              />
            </div>
            <div>
              <label htmlFor="st-wa" className="block text-xs font-medium text-[#292D29] mb-1.5">
                Nomor WhatsApp
              </label>
              <input
                id="st-wa"
                value={whatsapp}
                onChange={(e) => setWhatsapp(e.target.value)}
                placeholder="0812-3456-7890"
                className="w-full px-3.5 py-2.5 text-sm bg-[#FAF8F3] border border-[#E0D8C8] rounded-lg focus:border-[#174D38]"
              />
              <p className="mt-1 text-[11px] text-[#565B56]">
                {whatsappLink(whatsapp) ? (
                  <>
                    Akan ditautkan ke <span className="font-medium text-[#174D38]">{whatsappLink(whatsapp)}</span>
                  </>
                ) : (
                  'Isi nomor (contoh: 0812-3456-7890) agar bisa diklik untuk chat WhatsApp.'
                )}
              </p>
            </div>
            <div>
              <label htmlFor="st-ig" className="block text-xs font-medium text-[#292D29] mb-1.5">
                Akun Instagram
              </label>
              <input
                id="st-ig"
                value={instagram}
                onChange={(e) => setInstagram(e.target.value)}
                placeholder="@mmisf atau https://www.instagram.com/mmisf"
                className="w-full px-3.5 py-2.5 text-sm bg-[#FAF8F3] border border-[#E0D8C8] rounded-lg focus:border-[#174D38]"
              />
              <p className="mt-1 text-[11px] text-[#565B56]">
                {instagram.trim() && instagramProfile(instagram) ? (
                  <>
                    Akan ditautkan ke{' '}
                    <span className="font-medium text-[#174D38]">{instagramProfile(instagram)!.href}</span>
                  </>
                ) : (
                  'Isi nama akun (contoh: @mmisf) atau link profil, agar bisa diklik di footer dan halaman Kontak.'
                )}
              </p>
            </div>
          </div>
        </section>

        {/* Preferensi Sistem */}
        <section className="bg-white border border-[#E0D8C8] rounded-xl p-6 space-y-4">
          <h2 className="text-base font-bold text-[#103629] border-b border-[#E0D8C8] pb-3.5">
            Preferensi Operasional
          </h2>
          <label className="flex items-start gap-3 cursor-pointer">
            <input
              type="checkbox"
              checked={registrationOpenGlobally}
              onChange={(e) => setRegistrationOpenGlobally(e.target.checked)}
              className="mt-1 w-4 h-4 accent-[#174D38]"
            />
            <span className="text-sm text-[#292D29]">
              <strong>Aktifkan formulir pendaftaran umum</strong>
              <span className="block text-xs text-[#565B56] mt-0.5">
                Menandai bahwa pendaftaran minat keanggotaan dan kegiatan sedang dibuka.
              </span>
            </span>
          </label>
          <label className="flex items-start gap-3 cursor-pointer">
            <input
              type="checkbox"
              checked={showAnnouncementBanner}
              onChange={(e) => setShowAnnouncementBanner(e.target.checked)}
              className="mt-1 w-4 h-4 accent-[#174D38]"
            />
            <span className="text-sm text-[#292D29]">
              <strong>Tampilkan pita pengumuman di beranda</strong>
              <span className="block text-xs text-[#565B56] mt-0.5">
                Menampilkan pengumuman terbaru yang sudah diterbitkan di bawah hero halaman utama.
              </span>
            </span>
          </label>
        </section>

        {/* Firebase Readiness Info */}
        <section className="bg-[#FAF8F3] border border-[#E0D8C8] rounded-xl p-5 flex items-start gap-3 text-xs text-[#565B56]">
          <IconShieldCheckFilled size={20} className="text-[#174D38] shrink-0 mt-0.5" />
          <div className="space-y-1">
            <p className="font-semibold text-[#103629]">Status Integrasi Penyimpanan</p>
            {isFirebaseMode ? (
              <p className="leading-relaxed">
                Pengaturan tersinkronisasi langsung dengan dokumen Cloud Firestore{' '}
                <code className="px-1 py-0.5 bg-white border border-[#E0D8C8] rounded">
                  settings/general
                </code>{' '}
                dan otomatis ditampilkan pada halaman Kontak serta footer situs publik.
              </p>
            ) : (
              <p className="leading-relaxed">
                Seluruh perubahan disimpan di repositori in-memory (`mockRepositories.ts`) dan tidak
                menggunakan `localStorage` sebagai database permanen. Ketika proyek Firebase resmi
                aktif, pengaturan akan langsung disinkronkan ke koleksi Firestore{' '}
                <code className="px-1 py-0.5 bg-white border border-[#E0D8C8] rounded">settings</code>.
              </p>
            )}
          </div>
        </section>

        <div className="flex items-center justify-between gap-4 pt-2">
          <span className="inline-flex items-center gap-1.5 text-xs text-[#565B56]">
            <IconInfoCircleFilled size={15} className="text-[#987838]" />
            {isFirebaseMode
              ? 'Perubahan tersimpan permanen di Cloud Firestore.'
              : 'Perubahan berlaku selama sesi pratinjau aktif.'}
          </span>
          <button
            type="submit"
            disabled={saving}
            className="inline-flex items-center gap-2 px-6 py-2.5 text-sm font-semibold text-white bg-[#174D38] hover:bg-[#103629] disabled:opacity-60 rounded-lg editorial-btn cursor-pointer"
          >
            <IconCheckFilled size={16} className="text-[#D5B778]" />
            <span>{saving ? 'Menyimpan...' : 'Simpan Pengaturan'}</span>
          </button>
        </div>
      </form>
    </div>
  );
}
