import { Link } from 'react-router-dom';
import { IconCircleArrowRightFilled, IconMapPinFilled } from '@tabler/icons-react';
import { ImageWithFallback } from '@/src/components/common/ImageWithFallback';
import { PreviewDataNotice } from '@/src/components/common/StateViews';
import { SITE_CONFIG } from '@/src/config/site';

const OBJECTIVES = [
  {
    number: '01',
    title: 'Pembinaan Karakter & Keislaman',
    text: '[Teks tujuan dapat diperbarui] Memfasilitasi ruang belajar agama yang sejuk, ramah pemuda, dan relevan dengan kehidupan bermasyarakat.',
  },
  {
    number: '02',
    title: 'Pengabdian & Kepedulian Sosial',
    text: '[Teks tujuan dapat diperbarui] Menumbuhkan kepekaan sosial melalui aksi gotong royong dan kegiatan kemasyarakatan yang terencana.',
  },
  {
    number: '03',
    title: 'Pengembangan Potensi Generasi Muda',
    text: '[Teks tujuan dapat diperbarui] Membuka ruang pelatihan kepemimpinan, literasi, olahraga, kreativitas, dan kemandirian pemuda.',
  },
  {
    number: '04',
    title: 'Sinergi & Kebersamaan Lingkungan',
    text: '[Teks tujuan dapat diperbarui] Menjalin kerja sama yang baik bersama pengurus masjid, tokoh warga, dan komunitas sekitar.',
  },
];

export function AboutPage() {
  return (
    <div>
      <section className="bg-[#F5F1E8] geometric-lattice border-b border-[#E0D8C8]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-14 sm:py-20">
          <p className="section-kicker mb-3">Profil Organisasi</p>
          <h1 className="text-3xl sm:text-5xl font-extrabold text-[#103629] leading-[1.12] max-w-3xl">
            Mengenal {SITE_CONFIG.name}
          </h1>
          <p className="mt-5 inline-flex items-center gap-2 text-sm font-medium text-[#565B56]">
            <IconMapPinFilled size={16} className="text-[#987838] shrink-0" />
            <span>{SITE_CONFIG.locationFull}</span>
          </p>
        </div>
      </section>

      <section className="bg-white border-b border-[#E0D8C8]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-14 sm:py-20 space-y-12">
          <PreviewDataNotice />

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-14 items-start">
            <div className="lg:col-span-6 space-y-5 text-[15px] sm:text-base text-[#565B56] leading-[1.75]">
              <h2 className="text-2xl sm:text-3xl font-bold text-[#103629]">Gambaran Umum</h2>
              <p>
                {SITE_CONFIG.name} adalah organisasi kepemudaan Islam yang berlokasi di{' '}
                {SITE_CONFIG.locationFull}. Situs web ini disiapkan sebagai wadah informasi resmi,
                arsip kegiatan, publikasi artikel, dan jembatan komunikasi dengan warga.
              </p>
              <p>{SITE_CONFIG.heroDescription}</p>
              <div className="pt-4 space-y-3">
                <h3 className="text-xl font-bold text-[#103629]">
                  Sejarah Singkat (Perlu Dilengkapi Pengurus)
                </h3>
                <p className="p-6 bg-[#FAF8F3] border border-dashed border-[#CEC4AF] rounded-xl text-sm leading-relaxed">
                  [Tahun berdiri, latar belakang pembentukan, tokoh perintis, serta tonggak
                  perjalanan organisasi belum diisi. Bagian ini disiapkan agar dapat disunting
                  sesuai catatan sejarah resmi Muda Mudi Islam Shihabul Fatta.]
                </p>
              </div>
            </div>
            <div className="lg:col-span-6">
              <div className="rounded-xl overflow-hidden border border-[#E0D8C8] aspect-[4/3] bg-[#EBE5D8]">
                <ImageWithFallback
                  src={SITE_CONFIG.assets.literasiPemuda}
                  alt="Ruang belajar dan diskusi bersama pemuda"
                  className="w-full h-full"
                />
              </div>
              <p className="mt-3 text-xs text-[#565B56]">
                Ilustrasi kegiatan literasi dan musyawarah pemuda.
              </p>
            </div>
          </div>
        </div>
      </section>

      <section className="bg-[#F5F1E8] border-b border-[#E0D8C8]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-14 sm:py-20">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-7">
            <div className="bg-white border border-[#E0D8C8] rounded-xl p-8">
              <p className="section-kicker mb-3">Visi (Draf Dapat Disunting)</p>
              <h2 className="text-2xl font-bold text-[#103629] mb-4">Arah Jangka Panjang</h2>
              <p className="text-[15px] text-[#565B56] leading-[1.75]">
                [Silakan isi rumusan visi resmi hasil musyawarah organisasi. Contoh draf: Menjadi
                wadah generasi muda Islam yang berakhlak, berilmu, dan membawa manfaat berkelanjutan
                bagi masyarakat.]
              </p>
            </div>
            <div className="bg-white border border-[#E0D8C8] rounded-xl p-8">
              <p className="section-kicker mb-3">Misi (Draf Dapat Disunting)</p>
              <h2 className="text-2xl font-bold text-[#103629] mb-4">Langkah Strategis</h2>
              <ul className="space-y-3 text-sm text-[#565B56] leading-[1.7] list-disc pl-5">
                <li>Menyelenggarakan kegiatan keagamaan dan edukasi yang mudah diakses pemuda.</li>
                <li>Menghidupkan tradisi gotong royong dan kepedulian sosial di lingkungan sekitar.</li>
                <li>Mengembangkan keterampilan, kreativitas, dan semangat kepemimpinan anggota.</li>
                <li>Membangun kolaborasi positif bersama warga dan komunitas lokal.</li>
              </ul>
            </div>
          </div>
        </div>
      </section>

      <section className="bg-white border-b border-[#E0D8C8]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-14 sm:py-20">
          <div className="space-y-3 mb-10">
            <p className="section-kicker">Sasaran Gerak</p>
            <h2 className="text-3xl font-bold text-[#103629]">Tujuan Organisasi</h2>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 border-t border-[#E0D8C8]">
            {OBJECTIVES.map((obj, idx) => (
              <div
                key={obj.number}
                className={`py-7 border-b border-[#E0D8C8] ${
                  idx % 2 === 1 ? 'md:pl-9 md:border-l' : 'md:pr-9'
                }`}
              >
                <span className="text-sm font-bold text-[#987838] tabular-nums">{obj.number}</span>
                <h3 className="mt-2.5 text-lg font-bold text-[#103629]">{obj.title}</h3>
                <p className="mt-2 text-sm text-[#565B56] leading-[1.7]">{obj.text}</p>
              </div>
            ))}
          </div>

          <div className="mt-10 pt-8 border-t border-[#E0D8C8] flex flex-wrap items-center justify-between gap-4">
            <p className="text-sm text-[#565B56]">
              Ingin mengenal susunan divisi dan pengurus aktif?
            </p>
            <Link
              to="/kepengurusan"
              className="inline-flex items-center gap-2 px-5 py-3 text-sm font-semibold text-white bg-[#174D38] hover:bg-[#103629] rounded-lg editorial-btn min-h-[44px]"
            >
              <span>Lihat Struktur Kepengurusan</span>
              <IconCircleArrowRightFilled size={17} className="text-[#D5B778]" />
            </Link>
          </div>
        </div>
      </section>
    </div>
  );
}
