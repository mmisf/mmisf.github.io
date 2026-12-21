import React, { useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import {
  IconCalendarFilled,
  IconCircleArrowLeftFilled,
  IconCircleCheckFilled,
  IconClockFilled,
  IconMapPinFilled,
  IconUserFilled,
} from '@tabler/icons-react';
import { ImageWithFallback } from '@/src/components/common/ImageWithFallback';
import { EmptyState, LoadingState, PreviewDataNotice } from '@/src/components/common/StateViews';
import { StatusLabel } from '@/src/components/common/StatusLabel';
import { useDataStore } from '@/src/hooks/useDataStore';
import {
  formatDateID,
  formatTimeRangeID,
  isValidEmail,
  isValidPhone,
} from '@/src/utils/format';

export function EventDetailPage() {
  const { slug } = useParams<{ slug: string }>();
  const navigate = useNavigate();
  const { events, registrations, currentUser, dataSource, loading, registerForEvent } =
    useDataStore();
  const isFirebaseMode = dataSource === 'firebase';
  const canSeeExactCount =
    !isFirebaseMode ||
    currentUser?.role === 'super_admin' ||
    currentUser?.role === 'administrator' ||
    currentUser?.role === 'event_manager';

  const [fullName, setFullName] = useState('');
  const [phone, setPhone] = useState('');
  const [email, setEmail] = useState('');
  const [note, setNote] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);

  if (loading) return <LoadingState />;

  const event = events.find((e) => e.slug === slug);
  if (!event) {
    return (
      <div className="max-w-4xl mx-auto px-4 py-20">
        <EmptyState
          title="Kegiatan tidak ditemukan"
          description="Agenda yang Anda cari mungkin telah dipindahkan atau dihapus."
          actionLabel="Kembali ke Daftar Kegiatan"
          onAction={() => navigate('/kegiatan')}
        />
      </div>
    );
  }

  const eventRegs = registrations.filter(
    (r) => r.eventId === event.id && r.registrationStatus !== 'cancelled'
  );
  const seatsRemaining = Math.max(event.capacity - eventRegs.length, 0);
  const canRegister =
    event.registrationStatus === 'open' && (!canSeeExactCount || seatsRemaining > 0);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!event) return;
    setFormError(null);

    if (fullName.trim().length < 3) {
      setFormError('Mohon isi nama lengkap minimal 3 karakter.');
      return;
    }
    if (!isValidPhone(phone)) {
      setFormError('Mohon masukkan nomor telepon/WhatsApp yang valid.');
      return;
    }
    if (!isValidEmail(email)) {
      setFormError('Mohon masukkan alamat email yang valid.');
      return;
    }

    try {
      setSubmitting(true);
      await registerForEvent({
        eventId: event.id,
        fullName: fullName.trim(),
        phone: phone.trim(),
        email: email.trim(),
        note: note.trim(),
        registrationStatus: 'pending',
      });
      setSubmitted(true);
      setFullName('');
      setPhone('');
      setEmail('');
      setNote('');
    } catch {
      setFormError('Gagal menyimpan pendaftaran. Silakan coba kembali.');
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="bg-white border-b border-[#E0D8C8]">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 sm:py-16">
        <Link
          to="/kegiatan"
          className="inline-flex items-center gap-2 text-sm font-semibold text-[#174D38] editorial-link mb-8"
        >
          <IconCircleArrowLeftFilled size={18} />
          <span>Kembali ke Kegiatan</span>
        </Link>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-start">
          <div className="lg:col-span-7 space-y-7">
            <div>
              <div className="flex flex-wrap items-center gap-3 text-xs sm:text-sm mb-3">
                <span className="font-semibold text-[#174D38]">{event.category}</span>
                <span aria-hidden="true" className="text-[#CEC4AF]">·</span>
                <StatusLabel status={event.registrationStatus} />
              </div>
              <h1 className="text-3xl sm:text-4xl font-extrabold text-[#103629] leading-[1.15]">
                {event.title}
              </h1>
            </div>

            <div className="rounded-xl overflow-hidden border border-[#E0D8C8] aspect-[16/10] bg-[#EBE5D8]">
              <ImageWithFallback
                src={event.coverImage}
                alt={event.title}
                loading="eager"
                className="w-full h-full"
              />
            </div>

            <PreviewDataNotice compact />

            <div className="space-y-4 text-[15px] sm:text-base text-[#565B56] leading-[1.78]">
              {event.description.split('\n\n').map((para, i) => (
                <p key={i}>{para}</p>
              ))}
            </div>
          </div>

          <aside className="lg:col-span-5 space-y-6">
            <div className="bg-[#FAF8F3] border border-[#E0D8C8] rounded-xl p-7">
              <h2 className="text-lg font-bold text-[#103629] mb-5">Informasi Pelaksanaan</h2>
              <dl className="space-y-4 text-sm">
                <div className="flex items-start gap-3">
                  <IconCalendarFilled size={18} className="text-[#174D38] shrink-0 mt-0.5" />
                  <div>
                    <dt className="text-xs text-[#565B56]">Tanggal</dt>
                    <dd className="font-semibold text-[#292D29] tabular-nums">
                      {formatDateID(event.startDate)}
                    </dd>
                  </div>
                </div>
                <div className="flex items-start gap-3">
                  <IconClockFilled size={18} className="text-[#174D38] shrink-0 mt-0.5" />
                  <div>
                    <dt className="text-xs text-[#565B56]">Waktu</dt>
                    <dd className="font-semibold text-[#292D29] tabular-nums">
                      {formatTimeRangeID(event.startDate, event.endDate)}
                    </dd>
                  </div>
                </div>
                <div className="flex items-start gap-3">
                  <IconMapPinFilled size={18} className="text-[#987838] shrink-0 mt-0.5" />
                  <div>
                    <dt className="text-xs text-[#565B56]">Lokasi</dt>
                    <dd className="font-semibold text-[#292D29]">{event.location}</dd>
                  </div>
                </div>
                <div className="flex items-start gap-3">
                  <IconUserFilled size={18} className="text-[#174D38] shrink-0 mt-0.5" />
                  <div>
                    <dt className="text-xs text-[#565B56]">Kapasitas Peserta</dt>
                    <dd className="font-semibold text-[#292D29] tabular-nums">
                      {canSeeExactCount
                        ? `${eventRegs.length} terdaftar / ${event.capacity} kuota (${seatsRemaining} tersisa)`
                        : `${event.capacity} kuota peserta (konfirmasi dikelola pengurus)`}
                    </dd>
                  </div>
                </div>
              </dl>
            </div>

            <div className="bg-white border border-[#E0D8C8] rounded-xl p-7">
              <h2 className="text-lg font-bold text-[#103629] mb-1">Pendaftaran Peserta</h2>
              {submitted ? (
                <div className="mt-4 p-5 bg-[#FAF8F3] border border-[#E0D8C8] rounded-xl space-y-2.5">
                  <div className="flex items-center gap-2 text-[#174D38] font-semibold text-sm">
                    <IconCircleCheckFilled size={19} />
                    <span>
                      {isFirebaseMode
                        ? 'Pendaftaran berhasil dikirim'
                        : 'Pendaftaran tercatat (pratinjau)'}
                    </span>
                  </div>
                  <p className="text-sm text-[#565B56] leading-relaxed">
                    Data pendaftaran Anda telah masuk ke daftar peserta untuk ditinjau pengurus.
                    Status saat ini menunggu konfirmasi.
                  </p>
                  <button
                    type="button"
                    onClick={() => setSubmitted(false)}
                    className="text-xs font-semibold text-[#174D38] hover:underline pt-1 cursor-pointer"
                  >
                    Daftarkan peserta lain
                  </button>
                </div>
              ) : !canRegister ? (
                <p className="mt-3 text-sm text-[#565B56] leading-relaxed">
                  {event.registrationStatus === 'not_required'
                    ? 'Kegiatan ini bersifat terbuka tanpa perlu pendaftaran terlebih dahulu.'
                    : 'Pendaftaran untuk kegiatan ini sedang ditutup atau kuota peserta telah penuh.'}
                </p>
              ) : (
                <form onSubmit={handleSubmit} className="mt-5 space-y-4" noValidate>
                  {formError && (
                    <p
                      role="alert"
                      className="text-xs text-[#9E2A2B] bg-[#FDF2F2] border border-[#F2CCCC] rounded-lg px-3.5 py-2.5"
                    >
                      {formError}
                    </p>
                  )}
                  <div>
                    <label htmlFor="reg-name" className="block text-xs font-medium text-[#292D29] mb-1.5">
                      Nama Lengkap *
                    </label>
                    <input
                      id="reg-name"
                      type="text"
                      required
                      maxLength={120}
                      value={fullName}
                      onChange={(e) => setFullName(e.target.value)}
                      className="w-full px-3.5 py-2.5 text-sm bg-[#FAF8F3] border border-[#E0D8C8] rounded-lg focus:border-[#174D38]"
                    />
                  </div>
                  <div>
                    <label htmlFor="reg-phone" className="block text-xs font-medium text-[#292D29] mb-1.5">
                      Nomor Telepon / WhatsApp *
                    </label>
                    <input
                      id="reg-phone"
                      type="tel"
                      required
                      maxLength={25}
                      value={phone}
                      onChange={(e) => setPhone(e.target.value)}
                      className="w-full px-3.5 py-2.5 text-sm bg-[#FAF8F3] border border-[#E0D8C8] rounded-lg focus:border-[#174D38]"
                    />
                  </div>
                  <div>
                    <label htmlFor="reg-email" className="block text-xs font-medium text-[#292D29] mb-1.5">
                      Email *
                    </label>
                    <input
                      id="reg-email"
                      type="email"
                      required
                      maxLength={254}
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      className="w-full px-3.5 py-2.5 text-sm bg-[#FAF8F3] border border-[#E0D8C8] rounded-lg focus:border-[#174D38]"
                    />
                  </div>
                  <div>
                    <label htmlFor="reg-note" className="block text-xs font-medium text-[#292D29] mb-1.5">
                      Catatan (opsional)
                    </label>
                    <textarea
                      id="reg-note"
                      rows={2}
                      maxLength={500}
                      value={note}
                      onChange={(e) => setNote(e.target.value)}
                      className="w-full px-3.5 py-2.5 text-sm bg-[#FAF8F3] border border-[#E0D8C8] rounded-lg focus:border-[#174D38]"
                    />
                  </div>
                  <button
                    type="submit"
                    disabled={submitting}
                    className="w-full min-h-[44px] px-4 py-3 text-sm font-semibold text-white bg-[#174D38] hover:bg-[#103629] disabled:opacity-60 rounded-lg editorial-btn cursor-pointer"
                  >
                    {submitting ? 'Mengirim...' : 'Daftar Kegiatan'}
                  </button>
                </form>
              )}
            </div>
          </aside>
        </div>
      </div>
    </div>
  );
}
