import React, { useState } from 'react';
import { IconCircleCheckFilled, IconInfoCircleFilled } from '@tabler/icons-react';
import { PROGRAM_INTERESTS, SITE_CONFIG } from '@/src/config/site';
import { useDataStore } from '@/src/hooks/useDataStore';
import { isValidEmail, isValidPhone } from '@/src/utils/format';

export function JoinPage() {
  const { submitMembership, dataSource } = useDataStore();
  const isFirebaseMode = dataSource === 'firebase';

  const [fullName, setFullName] = useState('');
  const [phone, setPhone] = useState('');
  const [email, setEmail] = useState('');
  const [address, setAddress] = useState('');
  const [interest, setInterest] = useState<string>(PROGRAM_INTERESTS[0]);
  const [motivation, setMotivation] = useState('');
  const [privacyConsent, setPrivacyConsent] = useState(false);

  const [submitting, setSubmitting] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);

    if (fullName.trim().length < 3) {
      setError('Mohon masukkan nama lengkap minimal 3 karakter.');
      return;
    }
    if (!isValidPhone(phone)) {
      setError('Mohon masukkan nomor telepon atau WhatsApp yang valid.');
      return;
    }
    if (!isValidEmail(email)) {
      setError('Mohon masukkan alamat email yang valid.');
      return;
    }
    if (address.trim().length < 5) {
      setError('Mohon isi alamat atau lingkungan tempat tinggal.');
      return;
    }
    if (motivation.trim().length < 15) {
      setError('Mohon ceritakan motivasi Anda minimal 15 karakter.');
      return;
    }
    if (!privacyConsent) {
      setError('Mohon centang persetujuan penggunaan data sebelum mengirim formulir.');
      return;
    }

    try {
      setSubmitting(true);
      await submitMembership({
        fullName: fullName.trim(),
        phone: phone.trim(),
        email: email.trim(),
        address: address.trim(),
        interest,
        motivation: motivation.trim(),
        privacyConsent,
      });
      setSubmitted(true);
      setFullName('');
      setPhone('');
      setEmail('');
      setAddress('');
      setMotivation('');
      setPrivacyConsent(false);
    } catch {
      setError('Gagal mengirim formulir. Silakan coba kembali.');
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div>
      <section className="bg-[#F5F1E8] geometric-lattice border-b border-[#E0D8C8]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-14 sm:py-20">
          <p className="section-kicker mb-3">Partisipasi Komunitas</p>
          <h1 className="text-3xl sm:text-5xl font-extrabold text-[#103629] leading-[1.12]">
            Formulir minat bergabung
          </h1>
          <p className="mt-4 text-base text-[#5A5F5A] max-w-2xl leading-relaxed">
            Sampaikan minat Anda untuk mengenal dan terlibat bersama {SITE_CONFIG.name}.
          </p>
        </div>
      </section>

      <section className="bg-white border-b border-[#E2DACB]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 sm:py-16">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-start">
            <div className="lg:col-span-5 space-y-5">
              <h2 className="text-2xl font-bold text-[#103629]">Tahapan Tinjauan</h2>
              <ol className="space-y-4 text-sm text-[#5A5F5A] leading-relaxed">
                <li className="border-b border-[#E2DACB] pb-4">
                  <span className="font-semibold text-[#174D38] block mb-1">
                    01. Pengisian formulir minat
                  </span>
                  Calon anggota mengisi data diri singkat, bidang minat, dan motivasi bergabung.
                </li>
                <li className="border-b border-[#E2DACB] pb-4">
                  <span className="font-semibold text-[#174D38] block mb-1">
                    02. Verifikasi oleh pengurus
                  </span>
                  Pengiriman formulir tidak otomatis menjadikan Anda sebagai anggota resmi. Seluruh
                  pengajuan berstatus menunggu tinjauan pengurus.
                </li>
                <li>
                  <span className="font-semibold text-[#174D38] block mb-1">
                    03. Sesi perkenalan & tindak lanjut
                  </span>
                  Setelah ditinjau, pengurus akan menghubungi melalui kontak yang dicantumkan untuk
                  proses berikutnya.
                </li>
              </ol>

              <div className="flex items-start gap-2.5 p-4 bg-[#FAF8F3] border border-[#E2DACB] rounded-lg text-xs text-[#5A5F5A]">
                <IconInfoCircleFilled size={18} className="text-[#9E7E3E] shrink-0 mt-0.5" />
                <p className="leading-relaxed">
                  {isFirebaseMode
                    ? 'Data yang Anda kirimkan disimpan secara aman dan hanya dapat dibaca oleh pengurus berwenang untuk proses verifikasi keanggotaan.'
                    : 'Dalam mode pratinjau ini, pengajuan tersimpan sementara pada memori aplikasi (dapat dilihat pada menu Keanggotaan di Dashboard Pengurus) dan belum dikirim ke Firebase.'}
                </p>
              </div>
            </div>

            <div className="lg:col-span-7">
              {submitted ? (
                <div className="bg-[#FAF8F3] border border-[#E2DACB] rounded-xl p-8 space-y-4">
                  <div className="flex items-center gap-2.5 text-[#174D38]">
                    <IconCircleCheckFilled size={26} />
                    <h2 className="text-xl font-bold">Pengajuan Minat Diterima</h2>
                  </div>
                  <p className="text-sm text-[#5A5F5A] leading-relaxed">
                    Terima kasih telah menyampaikan minat untuk bergabung bersama{' '}
                    {SITE_CONFIG.name}. Pengajuan Anda berstatus{' '}
                    <strong className="text-[#292D29]">Menunggu Tinjauan</strong> dan tidak secara
                    otomatis memberikan status keanggotaan aktif.
                  </p>
                  <button
                    type="button"
                    onClick={() => setSubmitted(false)}
                    className="px-4 py-2 text-sm font-medium text-white bg-[#174D38] hover:bg-[#103629] rounded-md transition-colors cursor-pointer"
                  >
                    Kirim Formulir Lain
                  </button>
                </div>
              ) : (
                <form
                  onSubmit={handleSubmit}
                  className="bg-[#FAF8F3] border border-[#E2DACB] rounded-xl p-6 sm:p-8 space-y-5"
                  noValidate
                >
                  {error && (
                    <div
                      role="alert"
                      className="text-sm text-[#9E2A2B] bg-[#FDF2F2] border border-[#F2CCCC] rounded-md px-4 py-3"
                    >
                      {error}
                    </div>
                  )}

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
                    <div>
                      <label htmlFor="join-name" className="block text-sm font-medium text-[#292D29] mb-1.5">
                        Nama Lengkap *
                      </label>
                      <input
                        id="join-name"
                        type="text"
                        required
                        maxLength={120}
                        value={fullName}
                        onChange={(e) => setFullName(e.target.value)}
                        className="w-full px-3.5 py-2.5 text-sm bg-white border border-[#E2DACB] rounded-md focus:border-[#174D38]"
                      />
                    </div>
                    <div>
                      <label htmlFor="join-phone" className="block text-sm font-medium text-[#292D29] mb-1.5">
                        Nomor Telepon / WhatsApp *
                      </label>
                      <input
                        id="join-phone"
                        type="tel"
                        required
                        maxLength={25}
                        value={phone}
                        onChange={(e) => setPhone(e.target.value)}
                        placeholder="08xxxxxxxxxx"
                        className="w-full px-3.5 py-2.5 text-sm bg-white border border-[#E2DACB] rounded-md focus:border-[#174D38]"
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
                    <div>
                      <label htmlFor="join-email" className="block text-sm font-medium text-[#292D29] mb-1.5">
                        Email *
                      </label>
                      <input
                        id="join-email"
                        type="email"
                        required
                        maxLength={254}
                        value={email}
                        onChange={(e) => setEmail(e.target.value)}
                        className="w-full px-3.5 py-2.5 text-sm bg-white border border-[#E2DACB] rounded-md focus:border-[#174D38]"
                      />
                    </div>
                    <div>
                      <label htmlFor="join-interest" className="block text-sm font-medium text-[#292D29] mb-1.5">
                        Bidang Minat *
                      </label>
                      <select
                        id="join-interest"
                        value={interest}
                        onChange={(e) => setInterest(e.target.value)}
                        className="w-full px-3.5 py-2.5 text-sm bg-white border border-[#E2DACB] rounded-md focus:border-[#174D38]"
                      >
                        {PROGRAM_INTERESTS.map((item) => (
                          <option key={item} value={item}>
                            {item}
                          </option>
                        ))}
                      </select>
                    </div>
                  </div>

                  <div>
                    <label htmlFor="join-address" className="block text-sm font-medium text-[#292D29] mb-1.5">
                      Alamat atau Lingkungan Tempat Tinggal *
                    </label>
                    <input
                      id="join-address"
                      type="text"
                      required
                      maxLength={400}
                      value={address}
                      onChange={(e) => setAddress(e.target.value)}
                      placeholder="Contoh: Dusun / RT / RW di sekitar Sorowajan"
                      className="w-full px-3.5 py-2.5 text-sm bg-white border border-[#E2DACB] rounded-md focus:border-[#174D38]"
                    />
                  </div>

                  <div>
                    <label htmlFor="join-motivation" className="block text-sm font-medium text-[#292D29] mb-1.5">
                      Motivasi Bergabung *
                    </label>
                    <textarea
                      id="join-motivation"
                      rows={4}
                      required
                      maxLength={2000}
                      value={motivation}
                      onChange={(e) => setMotivation(e.target.value)}
                      placeholder="Ceritakan secara singkat mengapa Anda tertarik berkegiatan bersama kami..."
                      className="w-full px-3.5 py-2.5 text-sm bg-white border border-[#E2DACB] rounded-md focus:border-[#174D38]"
                    />
                  </div>

                  <label className="flex items-start gap-3 text-xs sm:text-sm text-[#5A5F5A] cursor-pointer">
                    <input
                      type="checkbox"
                      checked={privacyConsent}
                      onChange={(e) => setPrivacyConsent(e.target.checked)}
                      className="mt-1 accent-[#174D38] w-4 h-4 shrink-0"
                    />
                    <span>
                      Saya menyetujui bahwa data yang saya kirimkan hanya digunakan untuk keperluan
                      tinjauan dan komunikasi oleh pengurus {SITE_CONFIG.name}, serta memahami bahwa
                      pengiriman formulir tidak otomatis memberikan status keanggotaan.
                    </span>
                  </label>

                  <button
                    type="submit"
                    disabled={submitting}
                    className="w-full sm:w-auto px-6 py-3 text-sm font-semibold text-white bg-[#174D38] hover:bg-[#103629] disabled:opacity-60 rounded-md transition-colors cursor-pointer"
                  >
                    {submitting ? 'Mengirim Pengajuan...' : 'Kirim Minat Bergabung'}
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
