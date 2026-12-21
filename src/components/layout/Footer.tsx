import { Link } from 'react-router-dom';
import {
  IconBrandInstagramFilled,
  IconBrandWhatsappFilled,
  IconLayoutDashboardFilled,
  IconMailFilled,
  IconMapPinFilled,
} from '@tabler/icons-react';
import { SiteLogo } from '@/src/components/common/SiteLogo';
import { SITE_CONFIG } from '@/src/config/site';
import { usePageContent, useSiteIdentity } from '@/src/hooks/useSiteContent';
import { useDataStore } from '@/src/hooks/useDataStore';

export function Footer() {
  const { settings } = useDataStore();
  const { contactPlaceholders } = SITE_CONFIG;
  const identity = useSiteIdentity();
  const f = usePageContent('navigation');
  const locationText = identity.location;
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
              <SiteLogo variant="light" size={34} withName />
            </Link>
            <div className="w-12 h-px bg-[#D5B778]/70" aria-hidden="true" />
            {f.footerTagline.trim() && (
              <p className="text-sm text-[#F5F1E8]/85 leading-relaxed max-w-sm">{f.footerTagline}</p>
            )}
            {f.footerDescription.trim() && (
              <p className="text-[13px] text-[#F5F1E8]/68 leading-relaxed max-w-sm whitespace-pre-line">
                {f.footerDescription}
              </p>
            )}
          </div>

          {/* Public Navigation */}
          <div className="md:col-span-2 space-y-4">
            <h3 className="text-xs font-semibold tracking-[0.06em] uppercase text-[#D5B778]">
              {f.footerNavTitle}
            </h3>
            <ul className="space-y-3 text-sm text-[#F5F1E8]/82">
              {[
                { to: '/tentang', label: f.footerNavAbout },
                { to: '/program', label: f.footerNavPrograms },
                { to: '/kegiatan', label: f.footerNavEvents },
                { to: '/artikel', label: f.footerNavArticles },
                { to: '/galeri', label: f.footerNavGallery },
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
              {f.footerOrgTitle}
            </h3>
            <ul className="space-y-3 text-sm text-[#F5F1E8]/82">
              <li>
                <Link to="/kepengurusan" className="editorial-link hover:text-white transition-colors">
                  {f.footerOrgStructure}
                </Link>
              </li>
              <li>
                <Link to="/bergabung" className="editorial-link hover:text-white transition-colors">
                  {f.footerOrgJoin}
                </Link>
              </li>
              <li>
                <Link to="/kontak" className="editorial-link hover:text-white transition-colors">
                  {f.footerOrgContact}
                </Link>
              </li>
              {f.footerDashboardButton.trim() && (
              <li className="pt-2">
                <Link
                  to="/admin"
                  className="inline-flex items-center gap-2.5 px-3.5 py-2 rounded-lg bg-[#174D38] hover:bg-[#1E5F46] text-[#F5F1E8] text-xs font-semibold editorial-btn border border-[#D5B778]/25"
                >
                  <IconLayoutDashboardFilled size={16} className="text-[#D5B778]" />
                  <span>{f.footerDashboardButton}</span>
                </Link>
              </li>
              )}
            </ul>
          </div>

          {/* Contact Placeholders */}
          <div className="md:col-span-3 space-y-4">
            <h3 className="text-xs font-semibold tracking-[0.06em] uppercase text-[#D5B778]">
              {f.footerContactTitle}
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
          <p>{f.footerCopyright}</p>
          {f.footerBottomRight.trim() && <p>{f.footerBottomRight}</p>}
        </div>
      </div>
    </footer>
  );
}
