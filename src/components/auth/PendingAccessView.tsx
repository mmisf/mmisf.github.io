import { useState } from 'react';
import { PublicLink } from '@/src/components/common/PublicLink';
import {
  IconAlertTriangleFilled,
  IconCircleCheckFilled,
  IconClockFilled,
  IconCopy,
  IconLockFilled,
  IconLogout,
  IconRefresh,
} from '@tabler/icons-react';
import { SiteLogo } from '@/src/components/common/SiteLogo';
import { useSiteIdentity } from '@/src/hooks/useSiteContent';
import type { RestrictedAccount } from '@/src/contexts/AuthContext';

interface PendingAccessViewProps {
  account: RestrictedAccount;
  checking: boolean;
  onRefresh: () => void;
  onSignOut: () => void;
}

const COPY: Record<
  RestrictedAccount['accessStatus'],
  { title: string; badge: string; description: string }
> = {
  pending: {
    title: 'Menunggu persetujuan Super Admin',
    badge: 'Belum terdaftar',
    description:
      'Anda sudah berhasil masuk, tetapi akun ini belum didaftarkan sebagai pengurus. Permintaan pendaftaran sudah tercatat otomatis. Kirimkan UID di bawah ini kepada Super Admin agar akun Anda diberi peran.',
  },
  inactive: {
    title: 'Akun pengurus dinonaktifkan',
    badge: 'Nonaktif',
    description:
      'Profil pengurus untuk akun ini ada, tetapi sedang dinonaktifkan oleh Super Admin. Hubungi Super Admin bila Anda perlu mengakses dashboard kembali.',
  },
  invalid: {
    title: 'Data profil pengurus tidak valid',
    badge: 'Perlu diperbaiki',
    description:
      'Profil pengurus untuk akun ini ditemukan, tetapi peran atau UID-nya tidak valid. Minta Super Admin memeriksa data akun Anda di menu Pengguna & Peran.',
  },
};

export function PendingAccessView({ account, checking, onRefresh, onSignOut }: PendingAccessViewProps) {
  const identity = useSiteIdentity();
  const [copied, setCopied] = useState(false);
  const text = COPY[account.accessStatus];
  const isPending = account.accessStatus === 'pending';

  async function handleCopy() {
    try {
      await navigator.clipboard.writeText(account.uid);
    } catch {
      // Fallback untuk browser tanpa izin clipboard.
      const el = document.createElement('textarea');
      el.value = account.uid;
      document.body.appendChild(el);
      el.select();
      document.execCommand('copy');
      el.remove();
    }
    setCopied(true);
    window.setTimeout(() => setCopied(false), 2000);
  }

  return (
    <div className="min-h-screen bg-[#F5F1E8] geometric-lattice flex items-center justify-center p-4 sm:p-6">
      <section
        aria-labelledby="pending-access-title"
        className="w-full max-w-lg bg-white border border-[#E0D8C8] rounded-2xl p-6 sm:p-8 space-y-6 shadow-[0_18px_50px_-24px_rgba(16,54,41,0.22)]"
      >
        <div className="flex items-center justify-between gap-3">
          <PublicLink to="/" className="inline-flex items-center gap-2.5 text-[#103629] font-heading font-bold">
            <SiteLogo size={28} withName />
          </PublicLink>
          <span
            className={`inline-flex items-center gap-1.5 px-2.5 py-1 text-xs font-semibold rounded-md border ${
              isPending
                ? 'bg-[#FBF6E9] border-[#E8D6A8] text-[#7A5A12]'
                : 'bg-[#FDF2F2] border-[#F2CCCC] text-[#9E2A2B]'
            }`}
          >
            {isPending ? <IconClockFilled size={14} /> : <IconAlertTriangleFilled size={14} />}
            {text.badge}
          </span>
        </div>

        <div className="space-y-2">
          <h1 id="pending-access-title" className="text-xl font-bold text-[#103629]">
            {text.title}
          </h1>
          <p className="text-sm text-[#565B56] leading-relaxed">{text.description}</p>
        </div>

        <dl className="bg-[#FAF8F3] border border-[#E0D8C8] rounded-xl divide-y divide-[#E0D8C8] text-sm">
          <div className="px-4 py-3">
            <dt className="text-xs font-medium text-[#565B56]">Email akun</dt>
            <dd className="mt-0.5 font-semibold text-[#292D29] break-all">
              {account.email || '(tidak ada email)'}
              {!account.emailVerified && account.email && (
                <span className="ml-2 align-middle text-[11px] font-medium text-[#9E2A2B]">
                  belum terverifikasi
                </span>
              )}
            </dd>
          </div>
          <div className="px-4 py-3">
            <dt className="text-xs font-medium text-[#565B56]">UID Firebase Authentication</dt>
            <dd className="mt-1 flex items-center gap-2">
              <code className="flex-1 min-w-0 px-2.5 py-1.5 bg-white border border-[#E0D8C8] rounded-md text-xs text-[#292D29] break-all">
                {account.uid}
              </code>
              <button
                type="button"
                onClick={() => void handleCopy()}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-white bg-[#174D38] hover:bg-[#103629] rounded-md cursor-pointer shrink-0"
                aria-label="Salin UID"
              >
                {copied ? <IconCircleCheckFilled size={14} /> : <IconCopy size={14} />}
                {copied ? 'Tersalin' : 'Salin UID'}
              </button>
            </dd>
          </div>
        </dl>

        <p className="flex items-start gap-2 text-xs text-[#565B56] leading-relaxed">
          <IconLockFilled size={14} className="text-[#174D38] shrink-0 mt-0.5" />
          <span>
            Halaman administrasi tidak ditampilkan sampai Super Admin menyetujui akun Anda. Peran
            tidak pernah diberikan otomatis.
          </span>
        </p>

        <div className="flex flex-col sm:flex-row gap-2 pt-2 border-t border-[#E0D8C8]">
          <button
            type="button"
            onClick={onRefresh}
            disabled={checking}
            className="flex-1 inline-flex items-center justify-center gap-2 px-4 py-2.5 text-sm font-semibold text-white bg-[#174D38] hover:bg-[#103629] rounded-lg disabled:opacity-60 cursor-pointer"
          >
            <IconRefresh size={16} className={checking ? 'animate-spin' : ''} />
            {checking ? 'Memeriksa...' : 'Periksa ulang status'}
          </button>
          <button
            type="button"
            onClick={onSignOut}
            className="flex-1 inline-flex items-center justify-center gap-2 px-4 py-2.5 text-sm font-semibold text-[#292D29] bg-[#F5F1E8] hover:bg-[#EDE6D6] rounded-lg cursor-pointer"
          >
            <IconLogout size={16} />
            Keluar
          </button>
        </div>
      </section>
    </div>
  );
}
