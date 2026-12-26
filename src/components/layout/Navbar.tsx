import { useEffect, useState } from 'react';
import { Link, NavLink } from 'react-router-dom';
import { IconCircleXFilled, IconMenu2Filled } from '@tabler/icons-react';
import { SiteLogo } from '@/src/components/common/SiteLogo';
import { usePageContent } from '@/src/hooks/useSiteContent';

export function Navbar() {
  const nav = usePageContent('navigation');
  const PRIMARY_NAV = [
    { to: '/tentang', label: nav.navAbout },
    { to: '/program', label: nav.navPrograms },
    { to: '/kegiatan', label: nav.navEvents },
    { to: '/artikel', label: nav.navArticles },
    { to: '/galeri', label: nav.navGallery },
    { to: '/keuangan', label: nav.navFinance },
  ];
  const MOBILE_EXTRA_NAV = [
    { to: '/kepengurusan', label: nav.navOrganization },
    { to: '/kontak', label: nav.navContact },
  ];
  const [open, setOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 12);
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  return (
    <header
      className={`print:hidden sticky top-0 z-40 transition-colors duration-200 border-b ${
        scrolled
          ? 'bg-[#FAF8F3]/98 backdrop-blur-md border-[#CEC4AF]/80 shadow-[0_6px_24px_-18px_rgba(16,54,41,0.2)]'
          : 'bg-[#F5F1E8]/95 backdrop-blur-sm border-[#E0D8C8]'
      }`}
    >
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 sm:h-[72px] flex items-center justify-between gap-8">
        {/* Zone 1: Single-line Brand Wordmark */}
        <Link
          to="/"
          className="inline-flex items-center gap-3 text-[#103629] font-heading font-bold text-lg tracking-[-0.02em] whitespace-nowrap shrink-0 editorial-btn"
          onClick={() => setOpen(false)}
        >
          <SiteLogo size={40} withName />
        </Link>

        {/* Zone 2: menu utama satu baris */}
        <nav
          aria-label="Navigasi utama"
          className="hidden md:flex items-center gap-5 lg:gap-8 text-[14px] font-medium"
        >
          {PRIMARY_NAV.map((item) => (
            <NavLink
              key={item.to}
              to={item.to}
              className={({ isActive }) =>
                `relative py-1.5 whitespace-nowrap shrink-0 transition-colors duration-150 ${
                  isActive
                    ? 'text-[#174D38] font-semibold after:absolute after:left-0 after:bottom-0 after:w-full after:h-[2px] after:bg-[#174D38]'
                    : 'text-[#292D29] hover:text-[#174D38] after:absolute after:left-0 after:bottom-0 after:w-full after:h-[2px] after:bg-[#D5B778] after:scale-x-0 hover:after:scale-x-100 after:origin-left after:transition-transform after:duration-200'
                }`
              }
            >
              {item.label}
            </NavLink>
          ))}
        </nav>

        {/* Zone 3: 1 primary CTA + mobile drawer button */}
        <div className="flex items-center gap-3 shrink-0">
          <Link
            to="/bergabung"
            className="hidden sm:inline-flex items-center justify-center px-5 py-2.5 text-sm font-semibold text-white bg-[#174D38] hover:bg-[#103629] rounded-lg editorial-btn whitespace-nowrap shrink-0"
          >
            {nav.navCta}
          </Link>
          <button
            type="button"
            onClick={() => setOpen((v) => !v)}
            className="md:hidden inline-flex items-center justify-center w-11 h-11 text-[#174D38] hover:bg-[#EAE3D3] rounded-lg transition-colors cursor-pointer"
            aria-label={open ? 'Tutup menu' : 'Buka menu'}
            aria-expanded={open}
          >
            {open ? <IconCircleXFilled size={24} /> : <IconMenu2Filled size={24} />}
          </button>
        </div>
      </div>

      {/* Responsive Mobile Navigation Drawer */}
      {open && (
        <div className="md:hidden border-t border-[#E0D8C8] bg-[#FAF8F3] px-4 sm:px-6 pt-3 pb-6 shadow-lg">
          <nav aria-label="Navigasi seluler" className="flex flex-col divide-y divide-[#E0D8C8]/70">
            <NavLink
              to="/"
              end
              onClick={() => setOpen(false)}
              className={({ isActive }) =>
                `py-3.5 text-[15px] font-medium flex items-center justify-between ${
                  isActive ? 'text-[#174D38] font-semibold' : 'text-[#292D29]'
                }`
              }
            >
              <span>{nav.navHome}</span>
            </NavLink>
            {[...PRIMARY_NAV, ...MOBILE_EXTRA_NAV].map((item) => (
              <NavLink
                key={item.to}
                to={item.to}
                onClick={() => setOpen(false)}
                className={({ isActive }) =>
                  `py-3.5 text-[15px] font-medium flex items-center justify-between ${
                    isActive ? 'text-[#174D38] font-semibold' : 'text-[#292D29]'
                  }`
                }
              >
                <span>{item.label}</span>
              </NavLink>
            ))}
          </nav>
          <div className="pt-4 mt-2 border-t border-[#E0D8C8]">
            <Link
              to="/bergabung"
              onClick={() => setOpen(false)}
              className="flex items-center justify-center w-full min-h-[44px] px-4 py-3 text-sm font-semibold text-white bg-[#174D38] hover:bg-[#103629] rounded-lg editorial-btn"
            >
              {nav.navCta}
            </Link>
          </div>
        </div>
      )}
    </header>
  );
}
