import { useEffect, useRef, useState } from 'react';
import {
  IconBrandFacebookFilled,
  IconBrandTelegram,
  IconBrandWhatsappFilled,
  IconBrandX,
  IconCheck,
  IconLink,
  IconShare2,
} from '@tabler/icons-react';

/** Link berbagi ke tiap platform. Dipisah agar mudah diuji. */
export function buildShareLinks(url: string, title: string) {
  const u = encodeURIComponent(url);
  const t = encodeURIComponent(title);
  return {
    whatsapp: `https://wa.me/?text=${encodeURIComponent(`${title}\n${url}`)}`,
    facebook: `https://www.facebook.com/sharer/sharer.php?u=${u}`,
    x: `https://twitter.com/intent/tweet?text=${t}&url=${u}`,
    telegram: `https://t.me/share/url?url=${u}&text=${t}`,
  };
}

interface ShareButtonsProps {
  url: string;
  title: string;
  /** Teks singkat untuk menu bagikan bawaan HP. */
  text?: string;
  label?: string;
  className?: string;
}

const btn =
  'inline-flex items-center justify-center w-10 h-10 rounded-full border border-[#E0D8C8] bg-white text-[#174D38] hover:bg-[#174D38] hover:text-white hover:border-[#174D38] transition-colors cursor-pointer';

export function ShareButtons({ url, title, text, label = 'Bagikan', className = '' }: ShareButtonsProps) {
  const [copied, setCopied] = useState(false);
  const [canNativeShare, setCanNativeShare] = useState(false);
  const timer = useRef<number | undefined>(undefined);
  const links = buildShareLinks(url, title);

  useEffect(() => {
    setCanNativeShare(typeof navigator !== 'undefined' && typeof navigator.share === 'function');
    return () => window.clearTimeout(timer.current);
  }, []);

  async function copyLink() {
    try {
      await navigator.clipboard.writeText(url);
    } catch {
      // Cadangan untuk browser lama / tanpa izin clipboard.
      const ta = document.createElement('textarea');
      ta.value = url;
      ta.setAttribute('readonly', '');
      ta.style.position = 'fixed';
      ta.style.opacity = '0';
      document.body.appendChild(ta);
      ta.select();
      try {
        document.execCommand('copy');
      } finally {
        document.body.removeChild(ta);
      }
    }
    setCopied(true);
    window.clearTimeout(timer.current);
    timer.current = window.setTimeout(() => setCopied(false), 2200);
  }

  async function nativeShare() {
    try {
      await navigator.share({ title, text: text ?? title, url });
    } catch {
      // Dibatalkan pengguna: abaikan.
    }
  }

  const external = { target: '_blank', rel: 'noopener noreferrer' } as const;

  return (
    <div className={`flex flex-wrap items-center gap-2.5 ${className}`}>
      {label && <span className="text-xs font-semibold uppercase tracking-[0.12em] text-[#987838] mr-1">{label}</span>}
      {canNativeShare && (
        <button
          type="button"
          onClick={nativeShare}
          className="inline-flex items-center gap-1.5 h-10 px-4 rounded-full bg-[#174D38] text-white text-sm font-semibold hover:bg-[#103629] transition-colors cursor-pointer"
        >
          <IconShare2 size={16} />
          Bagikan
        </button>
      )}
      <a href={links.whatsapp} {...external} className={btn} aria-label="Bagikan ke WhatsApp" title="WhatsApp">
        <IconBrandWhatsappFilled size={18} />
      </a>
      <a href={links.facebook} {...external} className={btn} aria-label="Bagikan ke Facebook" title="Facebook">
        <IconBrandFacebookFilled size={18} />
      </a>
      <a href={links.x} {...external} className={btn} aria-label="Bagikan ke X (Twitter)" title="X (Twitter)">
        <IconBrandX size={17} />
      </a>
      <a href={links.telegram} {...external} className={btn} aria-label="Bagikan ke Telegram" title="Telegram">
        <IconBrandTelegram size={18} />
      </a>
      <button
        type="button"
        onClick={copyLink}
        className={
          copied
            ? 'inline-flex items-center justify-center w-10 h-10 rounded-full border border-[#174D38] bg-[#174D38] text-white cursor-pointer'
            : btn
        }
        aria-label={copied ? 'Tautan tersalin' : 'Salin tautan'}
        title={copied ? 'Tersalin' : 'Salin tautan'}
      >
        {copied ? <IconCheck size={18} /> : <IconLink size={18} />}
      </button>
      <span className="sr-only" aria-live="polite">
        {copied ? 'Tautan artikel tersalin.' : ''}
      </span>
    </div>
  );
}
