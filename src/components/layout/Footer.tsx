import { Link } from 'react-router-dom';
import {
  IconBrandInstagramFilled,
  IconBrandWhatsappFilled,
  IconMailFilled,
  IconMapPinFilled,
} from '@tabler/icons-react';
import { SiteLogo } from '@/src/components/common/SiteLogo';
import { SITE_CONFIG } from '@/src/config/site';
import { usePageContent, useSiteIdentity } from '@/src/hooks/useSiteContent';
import { useDataStore } from '@/src/hooks/useDataStore';
import { addressMapLink, emailLink, instagramProfile, whatsappLink } from '@/src/utils/format';

export function Footer() {
  const { settings } = useDataStore();
  const { contactPlaceholders } = SITE_CONFIG;
  const identity = useSiteIdentity();
  const f = usePageContent('navigation');
  const locationText = identity.location;
  const emailText = settings?.email || contactPlaceholders.email;
  const waText = settings?.whatsapp || contactPlaceholders.whatsappLabel;
  const igText = settings?.instagram || contactPlaceholders.instagramHandle;
  const ig = instagramProfile(settings?.instagram);
  const contactItems = [
    {
      key: 'lokasi',
      icon: <IconMapPinFilled size={16} className="text-[#D5B778] shrink-0 mt-0.5" />,
      text: locationText,
      href: addressMapLink(settings, contactPlaceholders.mapsUrl, locationText),
      external: true,
      aria: 'Buka lokasi di Google Maps',
    },
    {
      key: 'email',
      icon: <IconMailFilled size={16} className="text-[#D5B778] shrink-0 mt-0.5" />,
      text: emailText,
      href: emailLink(settings?.email),
      external: false,
      aria: `Kirim email ke ${emailText}`,
    },
    {
      key: 'whatsapp',
      icon: <IconBrandWhatsappFilled size={16} className="text-[#D5B778] shrink-0 mt-0.5" />,
      text: waText,
      href: whatsappLink(settings?.whatsapp),
      external: true,
      aria: `Chat WhatsApp ${waText}`,
    },
    {
      key: 'instagram',
      icon: <IconBrandInstagramFilled size={16} className="text-[#D5B778] shrink-0 mt-0.5" />,
      text: ig?.label ?? igText,
      href: ig?.href ?? null,
      external: true,
      aria: `Instagram ${ig?.label ?? ''}`,
    },
  ];

  return (
    <footer className="print:hidden bg-[#103629] text-[#F5F1E8] border-t border-[#D5B778]/35">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-16 pb-12">
        <div className="grid grid-cols-1 md:grid-cols-12 gap-10 lg:gap-12">
          {/* Identity Column */}
          <div className="md:col-span-4 space-y-5">
            <Link
              to="/"
              className="inline-flex items-center gap-3 text-white font-heading font-bold text-xl tracking-[-0.02em]"
            >
              <SiteLogo variant="light" size={44} withName />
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
                <Link to="/keuangan" className="editorial-link hover:text-white transition-colors">
                  {f.navFinance}
                </Link>
              </li>
              <li>
                <Link to="/kontak" className="editorial-link hover:text-white transition-colors">
                  {f.footerOrgContact}
                </Link>
              </li>
            </ul>
          </div>

          {/* Contact Placeholders */}
          <div className="md:col-span-3 space-y-4">
            <h3 className="text-xs font-semibold tracking-[0.06em] uppercase text-[#D5B778]">
              {f.footerContactTitle}
            </h3>
            <ul className="space-y-3.5 text-[13px] text-[#F5F1E8]/78 leading-relaxed">
              {contactItems.map((c) => (
                <li key={c.key} className="flex items-start gap-2.5">
                  {c.icon}
                  {c.href ? (
                    <a
                      href={c.href}
                      {...(c.external ? { target: '_blank', rel: 'noopener noreferrer' } : {})}
                      aria-label={c.external ? `${c.aria} (tab baru)` : c.aria}
                      className="editorial-link text-[#F5F1E8] hover:text-white transition-colors break-all"
                    >
                      {c.text}
                    </a>
                  ) : (
                    <span>{c.text}</span>
                  )}
                </li>
              ))}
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
