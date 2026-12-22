import type { ReactNode } from 'react';
import { Link } from 'react-router-dom';
import { APP_MODE, publicUrl } from '@/src/config/appMode';

interface PublicLinkProps {
  to: string;
  className?: string;
  children: ReactNode;
  newTab?: boolean;
  onClick?: () => void;
}

/**
 * Tautan ke halaman situs publik. Di panel admin terpisah (admin.mmisf.my.id) halaman publik
 * berada di domain lain, jadi dipakai <a href> dengan alamat lengkap; selain itu <Link>.
 */
export function PublicLink({ to, className, children, newTab = false, onClick }: PublicLinkProps) {
  const target = newTab ? '_blank' : undefined;
  const rel = newTab ? 'noopener noreferrer' : undefined;
  if (APP_MODE === 'admin') {
    return (
      <a href={publicUrl(to)} className={className} target={target} rel={rel} onClick={onClick}>
        {children}
      </a>
    );
  }
  return (
    <Link to={to} className={className} target={target} rel={rel} onClick={onClick}>
      {children}
    </Link>
  );
}
