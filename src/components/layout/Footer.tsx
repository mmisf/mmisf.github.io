import { Link } from 'react-router-dom';
import {
  IconBrandInstagramFilled,
  IconBrandWhatsappFilled,
  IconLayoutDashboardFilled,
  IconMailFilled,
  IconMapPinFilled,
} from '@tabler/icons-react';
import { BrandMark } from '@/src/components/common/BrandMark';
import { SITE_CONFIG } from '@/src/config/site';
import { useDataStore } from '@/src/hooks/useDataStore';

export function Footer() {
  const { settings } = useDataStore();
  const { contactPlaceholders } = SITE_CONFIG;
  const orgName = settings?.organizationName || SITE_CONFIG.name;
  const shortName = settings?.shortName || SITE_CONFIG.shortName;
  const locationText = settings?.location || SITE_CONFIG.locationFull;
  const descriptionText = settings?.supportingDescription || SITE_CONFIG.heroDescription;
  const emailText = settings?.email || contactPlaceholders.email;
  const waText = settings?.whatsapp || contactPlaceholders.whatsappLabel;
  const igText = settings?.instagram || contactPlaceholders.instagramHandle;

  return (
    <footer className="bg-[#103629] text-[#F5F1E8] border-t border-[#D5B778]/35">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-16 pb-12">
        <div className="grid grid-cols-1 md:grid-cols-12 gap-10 lg:gap-12">
          {/* Identity Column */}
          <div className="md:col-span-4 space-y-5">
            <Link
              to="/"
              className="inline-flex items-center gap-3 text-white font-heading font-bold text-xl tracking-[-0.02em]"
            >
              <BrandMark variant="light" size={34} />
              <span>{shortName}</span>
            </Link>
            <div className="w-12 h-px bg-[#D5B778]/70" aria-hidden="true" />
            <p className="text-sm text-[#F5F1E8]/85 leading-relaxed max-w-sm">
              {orgName} · {locationText}.
            </p>
            <p className="text-[13px] text-[#F5F1E8]/68 leading-relaxed max-w-sm">
              {descriptionText}
            </p>
          </div>

          {/* Public Navigation */}
          <div className="md:col-span-2 space-y-4">
            <h3 className="text-xs font-semibold tracking-[0.06em] uppercase text-[#D5B778]">
              Navigasi
            </h3>
            <ul className="space-y-3 text-sm text-[#F5F1E8]/82">
              {[
                { to: '/tentang', label: 'Tentang Kami' },
                { to: '/program', label: 'Program' },
                { to: '/kegiatan', label: 'Kegiatan' },
                { to: '/artikel', label: 'Artikel' },
                { to: '/galeri', label: 'Galeri' },
              ].map((link) => (
                <li key={link.to}>
                  <Link to={link.to} className="editorial-link hover:text-white transition-colors">
                    {link.label}
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          {/* Organization Links */}
          <div className="md:col-span-3 space-y-4">
            <h3 className="text-xs font-semibold tracking-[0.06em] uppercase text-[#D5B778]">
              Organisasi
            </h3>
            <ul className="space-y-3 text-sm text-[#F5F1E8]/82">
              <li>
                <Link to="/kepengurusan" className="editorial-link hover:text-white transition-colors">
                  Struktur Kepengurusan
                </Link>
              </li>
              <li>
                <Link to="/bergabung" className="editorial-link hover:text-white transition-colors">
                  Formulir Minat Anggota
                </Link>
              </li>
              <li>
                <Link to="/kontak" className="editorial-link hover:text-white transition-colors">
                  Hubungi Organisasi
                </Link>
              </li>
              <li className="pt-2">
                <Link
                  to="/admin"
                  className="inline-flex items-center gap-2.5 px-3.5 py-2 rounded-lg bg-[#174D38] hover:bg-[#1E5F46] text-[#F5F1E8] text-xs font-semibold editorial-btn border border-[#D5B778]/25"
                >
                  <IconLayoutDashboardFilled size={16} className="text-[#D5B778]" />
                  <span>Dashboard Pengurus</span>
                </Link>
              </li>
            </ul>
          </div>

          {/* Contact Placeholders */}
          <div className="md:col-span-3 space-y-4">
            <h3 className="text-xs font-semibold tracking-[0.06em] uppercase text-[#D5B778]">
              Informasi Kontak
            </h3>
            <ul className="space-y-3.5 text-[13px] text-[#F5F1E8]/78 leading-relaxed">
              <li className="flex items-start gap-2.5">
                <IconMapPinFilled size={16} className="text-[#D5B778] shrink-0 mt-0.5" />
                <span>{locationText}</span>
              </li>
              <li className="flex items-start gap-2.5">
                <IconMailFilled size={16} className="text-[#D5B778] shrink-0 mt-0.5" />
                <span>{emailText}</span>
              </li>
              <li className="flex items-start gap-2.5">
                <IconBrandWhatsappFilled size={16} className="text-[#D5B778] shrink-0 mt-0.5" />
                <span>{waText}</span>
              </li>
              <li className="flex items-start gap-2.5">
                <IconBrandInstagramFilled size={16} className="text-[#D5B778] shrink-0 mt-0.5" />
                <span>{igText}</span>
              </li>
            </ul>
          </div>
        </div>

        <div className="mt-14 pt-6 border-t border-white/12 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 text-xs text-[#F5F1E8]/62">
          <p>© {new Date().getFullYear()} {orgName}. Seluruh hak cipta dilindungi.</p>
          <p>{SITE_CONFIG.locationShort}, Daerah Istimewa Yogyakarta</p>
        </div>
      </div>
    </footer>
  );
}
