import React, { useState } from 'react';
import {
  IconBrandInstagramFilled,
  IconBrandWhatsappFilled,
  IconCircleCheckFilled,
  IconClockFilled,
  IconMailFilled,
  IconMapPinFilled,
} from '@tabler/icons-react';
import { PreviewDataNotice } from '@/src/components/common/StateViews';
import { SITE_CONFIG } from '@/src/config/site';
import { useDataStore } from '@/src/hooks/useDataStore';
import { usePageContent, useSiteIdentity } from '@/src/hooks/useSiteContent';
import { addressMapLink, emailLink, instagramProfile, isValidEmail, whatsappLink } from '@/src/utils/format';

export function ContactPage() {
  const pc = usePageContent('contact');
  const identity = useSiteIdentity();
  const { submitContactMessage, settings, dataSource } = useDataStore();
  const isFirebaseMode = dataSource === 'firebase';
  const { contactPlaceholders } = SITE_CONFIG;

  const locationText = identity.location;
  const addressText = settings?.address || contactPlaceholders.address;
  const whatsappText = settings?.whatsapp || contactPlaceholders.whatsappLabel;
  const instagramText = settings?.instagram || contactPlaceholders.instagramHandle;
  const ig = instagramProfile(settings?.instagram);
  const emailText = settings?.email || contactPlaceholders.email;
  const officeHoursText = settings?.officeHours || contactPlaceholders.officeHours;
  const mapHref = addressMapLink(settings, contactPlaceholders.mapsUrl, locationText);
  const waHref = whatsappLink(settings?.whatsapp);
  const mailHref = emailLink(settings?.email);
  const linkCls = 'editorial-link text-[#174D38] font-medium break-all';
  const ext = { target: '_blank', rel: 'noopener noreferrer' } as const;

  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [subject, setSubject] = useState('');
  const [message, setMessage] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [sent, setSent] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    if (fullName.trim().length < 2) {
      setError('Mohon masukkan nama Anda.');
      return;
    }
    if (!isValidEmail(email)) {
      setError('Mohon masukkan alamat email yang valid.');
      return;
    }
    if (subject.trim().length < 3) {
      setError('Mohon tuliskan subjek pesan.');
      return;
    }
    if (message.trim().length < 10) {
      setError('Mohon tulis pesan minimal 10 karakter.');
      return;
    }
    try {
      setSubmitting(true);
      await submitContactMessage({
        fullName: fullName.trim(),
        email: email.trim(),
        phone: phone.trim(),
        subject: subject.trim(),
        message: message.trim(),
      });
      setSent(true);
      setFullName('');
      setEmail('');
      setPhone('');
      setSubject('');
      setMessage('');
    } catch {
      setError('Gagal mengirim pesan. Silakan coba lagi.');
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div>
      <section className="bg-[#F5F1E8] geometric-lattice border-b border-[#E0D8C8]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-14 sm:py-20">
          <p className="section-kicker mb-3">{pc.kicker}</p>
          <h1 className="text-3xl sm:text-5xl font-extrabold text-[#103629] leading-[1.12]">
            {pc.title}
          </h1>
          {pc.description.trim() && (
            <p className="mt-4 text-base text-[#5A5F5A] max-w-2xl leading-relaxed whitespace-pre-line">{pc.description}</p>
          )}
        </div>
      </section>

      <section className="bg-white border-b border-[#E2DACB]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 sm:py-16 space-y-10">
          <PreviewDataNotice />

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-start">
            {/* Official Info Placeholders */}
            <div className="lg:col-span-5 space-y-6">
              <div className="bg-[#FAF8F3] border border-[#E2DACB] rounded-xl p-6 space-y-5">
                <h2 className="text-xl font-bold text-[#103629]">Saluran Komunikasi</h2>

                <div className="flex items-start gap-3 text-sm">
                  <IconMapPinFilled size={19} className="text-[#174D38] shrink-0 mt-0.5" />
                  <div>
                    <p className="font-semibold text-[#292D29]">Lokasi</p>
                    <p className="text-[#5A5F5A]">{locationText}</p>
                    <p className="text-xs text-[#5A5F5A] mt-0.5">{addressText}</p>
                    {mapHref && (
                      <a href={mapHref} {...ext} className={`${linkCls} text-xs mt-1`}>
                        Buka di Google Maps
                      </a>
                    )}
                  </div>
                </div>

                <div className="flex items-start gap-3 text-sm">
                  <IconBrandWhatsappFilled size={19} className="text-[#174D38] shrink-0 mt-0.5" />
                  <div>
                    <p className="font-semibold text-[#292D29]">WhatsApp</p>
                    {waHref ? (
                      <a href={waHref} {...ext} className={linkCls}>
                        {whatsappText}
                      </a>
                    ) : (
                      <p className="text-[#5A5F5A]">{whatsappText}</p>
                    )}
                  </div>
                </div>

                <div className="flex items-start gap-3 text-sm">
                  <IconBrandInstagramFilled size={19} className="text-[#174D38] shrink-0 mt-0.5" />
                  <div>
                    <p className="font-semibold text-[#292D29]">Instagram</p>
                    {ig ? (
                      <a
                        href={ig.href}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="editorial-link text-[#174D38] font-medium"
                      >
                        {ig.label}
                      </a>
                    ) : (
                      <p className="text-[#5A5F5A]">{instagramText}</p>
                    )}
                  </div>
                </div>

                <div className="flex items-start gap-3 text-sm">
                  <IconMailFilled size={19} className="text-[#174D38] shrink-0 mt-0.5" />
                  <div>
                    <p className="font-semibold text-[#292D29]">Email</p>
                    {mailHref ? (
                      <a href={mailHref} className={linkCls}>
                        {emailText}
                      </a>
                    ) : (
                      <p className="text-[#5A5F5A]">{emailText}</p>
                    )}
                  </div>
                </div>

                <div className="flex items-start gap-3 text-sm">
                  <IconClockFilled size={19} className="text-[#174D38] shrink-0 mt-0.5" />
                  <div>
                    <p className="font-semibold text-[#292D29]">Waktu Layanan</p>
                    <p className="text-[#5A5F5A]">{officeHoursText}</p>
                  </div>
                </div>
              </div>

              <div className="border border-dashed border-[#D6CEBE] bg-[#F5F1E8] rounded-xl p-6 text-center space-y-1.5">
                <IconMapPinFilled size={24} className="text-[#174D38]/70 mx-auto" />
                <p className="text-sm font-semibold text-[#292D29]">{pc.mapTitle}</p>
                {pc.mapText.trim() && (
                  <p className="text-xs text-[#5A5F5A] whitespace-pre-line">{pc.mapText}</p>
                )}
                {pc.mapLink.trim() && (
                  <a
                    href={pc.mapLink}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1.5 mt-2 px-4 py-2 text-xs font-semibold text-white bg-[#174D38] hover:bg-[#103629] rounded-lg"
                  >
                    <IconMapPinFilled size={14} />
                    {pc.mapLinkLabel}
                  </a>
                )}
              </div>
            </div>

            {/* Contact Form */}
            <div className="lg:col-span-7">
              {sent ? (
                <div className="bg-[#FAF8F3] border border-[#E2DACB] rounded-xl p-8 space-y-3">
                  <div className="flex items-center gap-2 text-[#174D38]">
                    <IconCircleCheckFilled size={24} />
                    <h2 className="text-xl font-bold">
                      {isFirebaseMode ? 'Pesan Terkirim' : 'Pesan Terkirim (Pratinjau)'}
                    </h2>
                  </div>
                  <p className="text-sm text-[#5A5F5A] leading-relaxed">
                    {isFirebaseMode
                      ? 'Terima kasih. Pesan Anda telah dikirim dan tersimpan untuk ditinjau oleh pengurus.'
                      : 'Terima kasih. Pesan Anda telah dicatat pada penyimpanan sementara pratinjau.'}
                  </p>
                  <button
                    type="button"
                    onClick={() => setSent(false)}
                    className="px-4 py-2 text-sm font-medium text-white bg-[#174D38] hover:bg-[#103629] rounded-md transition-colors cursor-pointer"
                  >
                    Tulis Pesan Lain
                  </button>
                </div>
              ) : (
                <form
                  onSubmit={handleSubmit}
                  className="bg-[#FAF8F3] border border-[#E2DACB] rounded-xl p-6 sm:p-8 space-y-5"
                  noValidate
                >
                  <h2 className="text-xl font-bold text-[#103629]">Kirim Pesan</h2>
                  {error && (
                    <p
                      role="alert"
                      className="text-sm text-[#9E2A2B] bg-[#FDF2F2] border border-[#F2CCCC] rounded-md px-4 py-2.5"
                    >
                      {error}
                    </p>
                  )}

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
                    <div>
                      <label htmlFor="c-name" className="block text-sm font-medium text-[#292D29] mb-1.5">
                        Nama *
                      </label>
                      <input
                        id="c-name"
                        type="text"
                        required
                        maxLength={120}
                        value={fullName}
                        onChange={(e) => setFullName(e.target.value)}
                        className="w-full px-3.5 py-2.5 text-sm bg-white border border-[#E2DACB] rounded-md focus:border-[#174D38]"
                      />
                    </div>
                    <div>
                      <label htmlFor="c-phone" className="block text-sm font-medium text-[#292D29] mb-1.5">
                        Telepon (opsional)
                      </label>
                      <input
                        id="c-phone"
                        type="tel"
                        maxLength={25}
                        value={phone}
                        onChange={(e) => setPhone(e.target.value)}
                        className="w-full px-3.5 py-2.5 text-sm bg-white border border-[#E2DACB] rounded-md focus:border-[#174D38]"
                      />
                    </div>
                  </div>

                  <div>
                    <label htmlFor="c-email" className="block text-sm font-medium text-[#292D29] mb-1.5">
                      Email *
                    </label>
                    <input
                      id="c-email"
                      type="email"
                      required
                      maxLength={254}
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      className="w-full px-3.5 py-2.5 text-sm bg-white border border-[#E2DACB] rounded-md focus:border-[#174D38]"
                    />
                  </div>

                  <div>
                    <label htmlFor="c-subject" className="block text-sm font-medium text-[#292D29] mb-1.5">
                      Subjek *
                    </label>
                    <input
                      id="c-subject"
                      type="text"
                      required
                      maxLength={160}
                      value={subject}
                      onChange={(e) => setSubject(e.target.value)}
                      className="w-full px-3.5 py-2.5 text-sm bg-white border border-[#E2DACB] rounded-md focus:border-[#174D38]"
                    />
                  </div>

                  <div>
                    <label htmlFor="c-msg" className="block text-sm font-medium text-[#292D29] mb-1.5">
                      Pesan *
                    </label>
                    <textarea
                      id="c-msg"
                      rows={5}
                      required
                      maxLength={3000}
                      value={message}
                      onChange={(e) => setMessage(e.target.value)}
                      className="w-full px-3.5 py-2.5 text-sm bg-white border border-[#E2DACB] rounded-md focus:border-[#174D38]"
                    />
                  </div>

                  <button
                    type="submit"
                    disabled={submitting}
                    className="px-6 py-3 text-sm font-semibold text-white bg-[#174D38] hover:bg-[#103629] disabled:opacity-60 rounded-md transition-colors cursor-pointer"
                  >
                    {submitting ? 'Mengirim...' : 'Kirim Pesan'}
                  </button>
                </form>
              )}
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
