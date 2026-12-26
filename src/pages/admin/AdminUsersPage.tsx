import React, { useMemo, useState } from 'react';
import {
  IconAlertTriangleFilled,
  IconCircleCheckFilled,
  IconCircleXFilled,
  IconClockFilled,
  IconCopy,
  IconPencilFilled,
  IconPlayerPauseFilled,
  IconPlayerPlayFilled,
  IconSearchFilled,
  IconShieldCheckFilled,
  IconTrashFilled,
  IconUserPlus,
} from '@tabler/icons-react';
import { ConfirmDialog } from '@/src/components/common/ConfirmDialog';
import { EmptyState, LoadingState, PreviewDataNotice } from '@/src/components/common/StateViews';
import { Pagination } from '@/src/components/ui/Pagination';
import { useDataStore } from '@/src/hooks/useDataStore';
import {
  isUserActive,
  USER_ROLE_LABELS,
  USER_ROLES,
  USER_STATUS_LABELS,
  type RegistrationRequest,
  type User,
  type UserRole,
  type UserStatus,
} from '@/src/types/models';
import { formatDateID, getInitials, isValidEmail } from '@/src/utils/format';

const PAGE_SIZE = 5;

const PERMISSIONS: { module: string; roles: Record<UserRole, string> }[] = [
  {
    module: 'Konten & Artikel',
    roles: {
      super_admin: 'Penuh',
      administrator: 'Penuh',
      editor: 'Penuh',
      event_manager: 'Baca (terbit)',
      organization_manager: 'Baca (terbit)',
      bendahara: 'Baca (terbit)',
    },
  },
  {
    module: 'Kegiatan',
    roles: {
      super_admin: 'Penuh',
      administrator: 'Penuh',
      editor: 'Baca (terbit)',
      event_manager: 'Penuh',
      organization_manager: 'Baca (terbit)',
      bendahara: 'Baca (terbit)',
    },
  },
  {
    module: 'Pendaftaran Kegiatan',
    roles: {
      super_admin: 'Penuh',
      administrator: 'Penuh',
      editor: 'Tidak ada',
      event_manager: 'Penuh',
      organization_manager: 'Tidak ada',
      bendahara: 'Tidak ada',
    },
  },
  {
    module: 'Galeri & Album',
    roles: {
      super_admin: 'Penuh',
      administrator: 'Penuh',
      editor: 'Penuh',
      event_manager: 'Baca',
      organization_manager: 'Baca',
      bendahara: 'Baca',
    },
  },
  {
    module: 'Struktur Kepengurusan',
    roles: {
      super_admin: 'Penuh',
      administrator: 'Penuh',
      editor: 'Baca',
      event_manager: 'Baca',
      organization_manager: 'Penuh',
      bendahara: 'Baca',
    },
  },
  {
    module: 'Pengumuman',
    roles: {
      super_admin: 'Penuh',
      administrator: 'Penuh',
      editor: 'Baca (terbit)',
      event_manager: 'Baca (terbit)',
      organization_manager: 'Baca (terbit)',
      bendahara: 'Baca (terbit)',
    },
  },
  {
    module: 'Minat Anggota & Pesan',
    roles: {
      super_admin: 'Penuh',
      administrator: 'Penuh',
      editor: 'Tidak ada',
      event_manager: 'Tidak ada',
      organization_manager: 'Tidak ada',
      bendahara: 'Tidak ada',
    },
  },
  {
    module: 'Program & Pengaturan Umum',
    roles: {
      super_admin: 'Kelola',
      administrator: 'Kelola',
      editor: 'Baca',
      event_manager: 'Baca',
      organization_manager: 'Baca',
      bendahara: 'Baca',
    },
  },
  {
    module: 'Pengguna & Peran',
    roles: {
      super_admin: 'Penuh',
      administrator: 'Baca',
      editor: 'Profil sendiri',
      event_manager: 'Profil sendiri',
      organization_manager: 'Profil sendiri',
      bendahara: 'Profil sendiri',
    },
  },
  {
    module: 'Keuangan (Kas Umum & Event)',
    roles: {
      super_admin: 'Baca + nota',
      administrator: 'Baca + nota',
      editor: 'Baca (publik)',
      event_manager: 'Baca (publik)',
      organization_manager: 'Baca (publik)',
      bendahara: 'Penuh',
    },
  },
  {
    module: 'Log Audit',
    roles: {
      super_admin: 'Baca & Catat',
      administrator: 'Baca & Catat',
      editor: 'Catat saja',
      event_manager: 'Catat saja',
      organization_manager: 'Catat saja',
      bendahara: 'Catat saja',
    },
  },
];

const ALL_ROLES: UserRole[] = [...USER_ROLES];
const UID_PATTERN = /^[A-Za-z0-9_-]{6,128}$/;

/**
 * Dokumen lama yang dibuat dengan `addDoc` memiliki ID acak 20 karakter dan tanpa field `uid`,
 * sehingga tidak pernah cocok dengan UID Firebase Auth (umumnya 28 karakter).
 */
function looksLikeRandomDocId(user: User): boolean {
  return user.id.length === 20 && !user.id.startsWith('usr-');
}

function CopyUidButton({ uid }: { uid: string }) {
  const [copied, setCopied] = useState(false);
  return (
    <button
      type="button"
      onClick={() => {
        void navigator.clipboard
          .writeText(uid)
          .catch(() => undefined)
          .finally(() => {
            setCopied(true);
            window.setTimeout(() => setCopied(false), 1500);
          });
      }}
      title="Salin UID"
      aria-label="Salin UID"
      className="p-1 text-[#565B56] hover:text-[#174D38] rounded cursor-pointer shrink-0"
    >
      {copied ? <IconCircleCheckFilled size={14} className="text-[#174D38]" /> : <IconCopy size={14} />}
    </button>
  );
}

function UidLine({ uid }: { uid: string }) {
  return (
    <span className="flex items-center gap-1 min-w-0">
      <code className="text-[11px] text-[#565B56] truncate max-w-[180px]" title={uid}>
        {uid}
      </code>
      <CopyUidButton uid={uid} />
    </span>
  );
}

function StatusBadge({ status }: { status: UserStatus }) {
  const active = status === 'active';
  return (
    <span
      className={`inline-flex items-center gap-1 px-2 py-0.5 text-xs font-medium rounded-md border ${
        active
          ? 'bg-[#EEF6F1] border-[#BFDCCB] text-[#174D38]'
          : 'bg-[#F4F4F4] border-[#DADADA] text-[#666666]'
      }`}
    >
      {active ? <IconCircleCheckFilled size={12} /> : <IconPlayerPauseFilled size={12} />}
      {USER_STATUS_LABELS[status]}
    </span>
  );
}

type ModalMode = { kind: 'register'; fromRequest: RegistrationRequest | null } | { kind: 'edit'; user: User };

export function AdminUsersPage() {
  const {
    users,
    registrationRequests,
    currentUser,
    dataSource,
    loading,
    notify,
    registerUser,
    dismissRegistrationRequest,
    refreshRegistrationRequests,
    updateUser,
    updateUserRole,
    setUserStatus,
    deleteUser,
  } = useDataStore();
  const isFirebaseMode = dataSource === 'firebase';
  const canManageUsers = !isFirebaseMode || currentUser?.role === 'super_admin';

  const [query, setQuery] = useState('');
  const [roleFilter, setRoleFilter] = useState<'all' | UserRole>('all');
  const [statusFilter, setStatusFilter] = useState<'all' | UserStatus>('all');
  const [page, setPage] = useState(1);
  const [requestQuery, setRequestQuery] = useState('');
  const [refreshingRequests, setRefreshingRequests] = useState(false);

  const [modal, setModal] = useState<ModalMode | null>(null);
  const [uid, setUid] = useState('');
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [role, setRole] = useState<UserRole>('editor');
  const [status, setStatus] = useState<UserStatus>('active');
  const [formError, setFormError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState<User | null>(null);
  const [deactivateTarget, setDeactivateTarget] = useState<User | null>(null);
  const [dismissTarget, setDismissTarget] = useState<RegistrationRequest | null>(null);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return users
      .filter((u) => (roleFilter === 'all' ? true : u.role === roleFilter))
      .filter((u) => (statusFilter === 'all' ? true : (u.status ?? 'active') === statusFilter))
      .filter((u) =>
        q
          ? u.name.toLowerCase().includes(q) ||
            u.email.toLowerCase().includes(q) ||
            u.id.toLowerCase().includes(q)
          : true
      );
  }, [users, query, roleFilter, statusFilter]);

  const filteredRequests = useMemo(() => {
    const q = requestQuery.trim().toLowerCase();
    if (!q) return registrationRequests;
    return registrationRequests.filter(
      (r) =>
        r.email.toLowerCase().includes(q) ||
        r.uid.toLowerCase().includes(q) ||
        r.name.toLowerCase().includes(q)
    );
  }, [registrationRequests, requestQuery]);

  const safePage = Math.min(page, Math.max(1, Math.ceil(filtered.length / PAGE_SIZE)));
  const paged = filtered.slice((safePage - 1) * PAGE_SIZE, safePage * PAGE_SIZE);

  function openRegister(fromRequest: RegistrationRequest | null) {
    setModal({ kind: 'register', fromRequest });
    setUid(fromRequest?.uid ?? '');
    setName(fromRequest?.name ?? '');
    setEmail(fromRequest?.email ?? '');
    setRole('editor');
    setStatus('active');
    setFormError(null);
  }

  function openEdit(user: User) {
    setModal({ kind: 'edit', user });
    setUid(user.id);
    setName(user.name);
    setEmail(user.email);
    setRole(user.role);
    setStatus(user.status ?? 'active');
    setFormError(null);
  }

  const isEditingSelf = modal?.kind === 'edit' && modal.user.id === currentUser?.id;

  async function handleSave(e: React.FormEvent) {
    e.preventDefault();
    if (!modal) return;
    setFormError(null);
    const cleanUid = uid.trim();
    if (modal.kind === 'register' && !UID_PATTERN.test(cleanUid)) {
      setFormError('Masukkan UID Firebase Authentication yang valid (huruf, angka, - atau _).');
      return;
    }
    if (name.trim().length < 2) {
      setFormError('Nama pengguna minimal 2 karakter.');
      return;
    }
    if (!isValidEmail(email)) {
      setFormError('Masukkan alamat email yang valid.');
      return;
    }
    try {
      setSaving(true);
      if (modal.kind === 'edit') {
        await updateUser(modal.user.id, {
          name: name.trim(),
          email: email.trim(),
          ...(isEditingSelf ? {} : { role, status }),
        });
      } else {
        await registerUser(cleanUid, {
          name: name.trim(),
          email: email.trim(),
          role,
          status,
          photoURL: modal.fromRequest?.photoURL ?? '',
        });
      }
      setModal(null);
    } catch (err) {
      setFormError(err instanceof Error ? err.message : 'Gagal menyimpan data pengguna.');
    } finally {
      setSaving(false);
    }
  }

  async function handleRefreshRequests() {
    setRefreshingRequests(true);
    try {
      await refreshRegistrationRequests();
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Gagal memuat permintaan pendaftaran.', 'error');
    } finally {
      setRefreshingRequests(false);
    }
  }

  if (loading) return <LoadingState label="Memuat daftar pengguna..." />;

  return (
    <div className="space-y-8">
      <PreviewDataNotice compact />

      {!canManageUsers && (
        <p className="text-xs text-[#565B56] bg-[#FAF8F3] border border-[#E0D8C8] rounded-lg px-4 py-3 leading-relaxed">
          Mode baca saja: sesuai aturan keamanan Firestore, pendaftaran akun, perubahan peran,
          status, dan penghapusan hanya dapat dilakukan oleh{' '}
          <strong className="text-[#103629]">Super Admin</strong>.
        </p>
      )}

      {/* Permintaan pendaftaran (khusus Super Admin) */}
      {canManageUsers && (
        <section className="bg-white border border-[#E0D8C8] rounded-xl overflow-hidden">
          <div className="px-5 py-4 border-b border-[#E0D8C8] flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="flex items-center gap-2">
              <IconClockFilled size={18} className="text-[#B08A2E]" />
              <h2 className="text-base font-bold text-[#103629]">Menunggu Pendaftaran</h2>
              <span className="px-2 py-0.5 text-xs font-semibold bg-[#FBF6E9] border border-[#E8D6A8] text-[#7A5A12] rounded-md">
                {registrationRequests.length}
              </span>
            </div>
            <div className="flex items-center gap-2">
              <input
                type="search"
                value={requestQuery}
                onChange={(e) => setRequestQuery(e.target.value)}
                placeholder="Cari email atau UID..."
                aria-label="Cari permintaan pendaftaran"
                className="px-3 py-1.5 text-sm bg-white border border-[#E0D8C8] rounded-lg w-52 focus:border-[#174D38]"
              />
              <button
                type="button"
                onClick={() => void handleRefreshRequests()}
                disabled={refreshingRequests}
                className="px-3 py-1.5 text-xs font-semibold bg-[#F5F1E8] hover:bg-[#EDE6D6] rounded-lg disabled:opacity-60 cursor-pointer"
              >
                {refreshingRequests ? 'Memuat...' : 'Muat ulang'}
              </button>
            </div>
          </div>

          {filteredRequests.length === 0 ? (
            <p className="px-5 py-6 text-sm text-[#565B56]">
              {registrationRequests.length === 0
                ? 'Belum ada akun yang menunggu pendaftaran. Akun yang login tetapi belum terdaftar akan muncul di sini secara otomatis.'
                : 'Tidak ada permintaan yang cocok dengan pencarian.'}
            </p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse min-w-[720px]">
                <thead>
                  <tr className="border-b border-[#E0D8C8] text-xs font-semibold text-[#565B56] bg-[#FAF8F3]">
                    <th className="py-3 px-4">Akun</th>
                    <th className="py-3 px-4">UID</th>
                    <th className="py-3 px-4">Diminta</th>
                    <th className="py-3 px-4 text-right">Aksi</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#E0D8C8] text-sm">
                  {filteredRequests.map((r) => (
                    <tr key={r.uid} className="hover:bg-[#FAF8F3]/70">
                      <td className="py-3 px-4">
                        <p className="font-semibold text-[#292D29]">{r.name}</p>
                        <p className="text-xs text-[#565B56] break-all">
                          {r.email || '(tanpa email)'}
                          {r.emailVerified ? (
                            <span className="ml-1.5 text-[#174D38]">· terverifikasi</span>
                          ) : (
                            <span className="ml-1.5 text-[#9E2A2B]">· email belum terverifikasi</span>
                          )}
                        </p>
                      </td>
                      <td className="py-3 px-4">
                        <UidLine uid={r.uid} />
                      </td>
                      <td className="py-3 px-4 text-xs text-[#565B56] whitespace-nowrap">
                        {formatDateID(r.createdAt)}
                      </td>
                      <td className="py-3 px-4">
                        <div className="flex items-center justify-end gap-1.5">
                          <button
                            type="button"
                            onClick={() => openRegister(r)}
                            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-white bg-[#174D38] hover:bg-[#103629] rounded-md cursor-pointer"
                          >
                            <IconUserPlus size={14} />
                            Daftarkan
                          </button>
                          <button
                            type="button"
                            onClick={() => setDismissTarget(r)}
                            title="Hapus permintaan"
                            aria-label="Hapus permintaan"
                            className="p-1.5 text-[#9E2A2B] hover:bg-[#FDF2F2] rounded cursor-pointer"
                          >
                            <IconTrashFilled size={16} />
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>
      )}

      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div className="flex flex-wrap items-center gap-3">
          <div className="relative">
            <IconSearchFilled
              size={16}
              className="text-[#565B56] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none"
            />
            <input
              type="search"
              value={query}
              onChange={(e) => {
                setQuery(e.target.value);
                setPage(1);
              }}
              placeholder="Cari nama, email, atau UID..."
              aria-label="Cari pengguna"
              className="pl-9 pr-3 py-2 text-sm bg-white border border-[#E0D8C8] rounded-lg w-64 focus:border-[#174D38]"
            />
          </div>
          <select
            value={roleFilter}
            onChange={(e) => {
              setRoleFilter(e.target.value as 'all' | UserRole);
              setPage(1);
            }}
            aria-label="Filter peran pengguna"
            className="px-3 py-2 text-sm bg-white border border-[#E0D8C8] rounded-lg focus:border-[#174D38]"
          >
            <option value="all">Semua Peran</option>
            {ALL_ROLES.map((r) => (
              <option key={r} value={r}>
                {USER_ROLE_LABELS[r]}
              </option>
            ))}
          </select>
          <select
            value={statusFilter}
            onChange={(e) => {
              setStatusFilter(e.target.value as 'all' | UserStatus);
              setPage(1);
            }}
            aria-label="Filter status akun"
            className="px-3 py-2 text-sm bg-white border border-[#E0D8C8] rounded-lg focus:border-[#174D38]"
          >
            <option value="all">Semua Status</option>
            <option value="active">Aktif</option>
            <option value="inactive">Nonaktif</option>
          </select>
        </div>

        {canManageUsers && (
          <button
            type="button"
            onClick={() => openRegister(null)}
            className="inline-flex items-center justify-center gap-2 px-4 py-2 text-sm font-semibold text-white bg-[#174D38] hover:bg-[#103629] rounded-lg editorial-btn whitespace-nowrap cursor-pointer"
          >
            <IconUserPlus size={16} />
            Daftarkan UID
          </button>
        )}
      </div>

      {filtered.length === 0 ? (
        <EmptyState
          title="Pengguna tidak ditemukan"
          description="Tidak ada akun yang cocok dengan filter atau kata kunci pencarian."
          actionLabel={canManageUsers ? 'Daftarkan UID' : undefined}
          onAction={canManageUsers ? () => openRegister(null) : undefined}
        />
      ) : (
        <section className="bg-white border border-[#E0D8C8] rounded-xl overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse min-w-[880px]">
              <thead>
                <tr className="border-b border-[#E0D8C8] text-xs font-semibold text-[#565B56] bg-[#FAF8F3]">
                  <th className="py-3.5 px-4">Pengguna</th>
                  <th className="py-3.5 px-4">Email</th>
                  <th className="py-3.5 px-4">Status</th>
                  <th className="py-3.5 px-4">Peran (RBAC)</th>
                  <th className="py-3.5 px-4">Terdaftar</th>
                  {canManageUsers && <th className="py-3.5 px-4 text-right">Aksi</th>}
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E0D8C8] text-sm">
                {paged.map((u) => {
                  const isSelf = u.id === currentUser?.id;
                  const active = isUserActive(u);
                  const suspicious = isFirebaseMode && looksLikeRandomDocId(u);
                  return (
                    <tr key={u.id} className={`hover:bg-[#FAF8F3]/70 transition-colors ${active ? '' : 'opacity-70'}`}>
                      <td className="py-3.5 px-4">
                        <div className="flex items-center gap-2.5">
                          <span className="w-8 h-8 rounded-md bg-[#174D38] text-white text-xs font-bold flex items-center justify-center shrink-0">
                            {getInitials(u.name)}
                          </span>
                          <div className="min-w-0">
                            <p className="font-semibold text-[#292D29]">
                              {u.name}
                              {isSelf && <span className="ml-1.5 text-xs font-normal text-[#565B56]">(Anda)</span>}
                            </p>
                            <UidLine uid={u.id} />
                            {suspicious && (
                              <p className="mt-0.5 inline-flex items-center gap-1 text-[11px] text-[#9E2A2B]">
                                <IconAlertTriangleFilled size={12} />
                                ID acak, bukan UID — hapus lalu daftarkan ulang dengan UID asli
                              </p>
                            )}
                          </div>
                        </div>
                      </td>
                      <td className="py-3.5 px-4 text-xs text-[#565B56] break-all">{u.email}</td>
                      <td className="py-3.5 px-4">
                        <StatusBadge status={u.status ?? 'active'} />
                      </td>
                      <td className="py-3.5 px-4">
                        {canManageUsers && !isSelf ? (
                          <select
                            value={u.role}
                            onChange={(e) => {
                              void updateUserRole(u.id, e.target.value as UserRole).catch((err) => {
                                notify(
                                  err instanceof Error ? err.message : 'Gagal mengubah peran pengguna.',
                                  'error'
                                );
                              });
                            }}
                            aria-label={`Peran untuk ${u.name}`}
                            className="px-2.5 py-1.5 text-xs bg-[#FAF8F3] border border-[#E0D8C8] rounded-md text-[#292D29]"
                          >
                            {ALL_ROLES.map((r) => (
                              <option key={r} value={r}>
                                {USER_ROLE_LABELS[r]}
                              </option>
                            ))}
                          </select>
                        ) : (
                          <span
                            title={isSelf && canManageUsers ? 'Peran akun sendiri tidak dapat diubah' : undefined}
                            className="inline-block px-2.5 py-1 text-xs font-medium bg-[#FAF8F3] border border-[#E0D8C8] rounded-md text-[#292D29]"
                          >
                            {USER_ROLE_LABELS[u.role]}
                          </span>
                        )}
                      </td>
                      <td className="py-3.5 px-4 text-xs text-[#565B56] tabular-nums whitespace-nowrap">
                        {formatDateID(u.createdAt)}
                      </td>
                      {canManageUsers && (
                        <td className="py-3.5 px-4">
                          <div className="flex items-center justify-end gap-1.5">
                            <button
                              type="button"
                              onClick={() => openEdit(u)}
                              title="Sunting profil"
                              aria-label="Sunting profil"
                              className="p-1.5 text-[#292D29] hover:bg-[#F5F1E8] rounded cursor-pointer"
                            >
                              <IconPencilFilled size={16} />
                            </button>
                            <button
                              type="button"
                              disabled={isSelf}
                              onClick={() => {
                                if (active) {
                                  setDeactivateTarget(u);
                                } else {
                                  void setUserStatus(u.id, 'active').catch((err) =>
                                    notify(err instanceof Error ? err.message : 'Gagal mengaktifkan akun.', 'error')
                                  );
                                }
                              }}
                              title={
                                isSelf
                                  ? 'Akun sendiri tidak dapat dinonaktifkan'
                                  : active
                                  ? 'Nonaktifkan akun'
                                  : 'Aktifkan akun'
                              }
                              aria-label={active ? 'Nonaktifkan akun' : 'Aktifkan akun'}
                              className="p-1.5 text-[#565B56] hover:bg-[#F5F1E8] disabled:opacity-40 disabled:cursor-not-allowed rounded cursor-pointer"
                            >
                              {active ? <IconPlayerPauseFilled size={16} /> : <IconPlayerPlayFilled size={16} />}
                            </button>
                            <button
                              type="button"
                              disabled={isSelf}
                              onClick={() => setDeleteTarget(u)}
                              title={isSelf ? 'Akun yang sedang digunakan tidak dapat dihapus' : 'Hapus profil pengurus'}
                              aria-label="Hapus profil pengurus"
                              className="p-1.5 text-[#9E2A2B] hover:bg-[#FDF2F2] disabled:opacity-40 disabled:cursor-not-allowed rounded cursor-pointer"
                            >
                              <IconTrashFilled size={16} />
                            </button>
                          </div>
                        </td>
                      )}
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
          <Pagination
            currentPage={safePage}
            pageSize={PAGE_SIZE}
            totalItems={filtered.length}
            onPageChange={setPage}
          />
        </section>
      )}

      {/* RBAC Matrix */}
      <section className="bg-white border border-[#E0D8C8] rounded-xl overflow-hidden">
        <div className="px-5 py-4 border-b border-[#E0D8C8] flex items-center gap-2">
          <IconShieldCheckFilled size={19} className="text-[#174D38]" />
          <h2 className="text-base font-bold text-[#103629]">
            Matriks Hak Akses (Siap Firebase Security Rules)
          </h2>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse min-w-[720px]">
            <thead>
              <tr className="border-b border-[#E0D8C8] text-xs font-semibold text-[#565B56] bg-[#FAF8F3]">
                <th className="py-3 px-4">Modul</th>
                {ALL_ROLES.map((r) => (
                  <th key={r} className="py-3 px-3 text-center">
                    {USER_ROLE_LABELS[r]}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E0D8C8] text-xs">
              {PERMISSIONS.map((row) => (
                <tr key={row.module}>
                  <td className="py-3 px-4 font-medium text-[#292D29]">{row.module}</td>
                  {ALL_ROLES.map((r) => (
                    <td
                      key={r}
                      className={`py-3 px-3 text-center ${
                        row.roles[r] === 'Tidak ada'
                          ? 'text-[#777777]/70'
                          : 'text-[#174D38] font-semibold'
                      }`}
                    >
                      {row.roles[r]}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <p className="px-5 py-3 border-t border-[#E0D8C8] text-xs text-[#565B56]">
          Akun berstatus <strong>Nonaktif</strong> tidak memiliki hak akses apa pun, berapa pun perannya.
        </p>
      </section>

      {modal && (
        <div
          className="fixed inset-0 z-50 bg-[#103629]/50 flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
        >
          <form
            onSubmit={handleSave}
            noValidate
            className="bg-white border border-[#E0D8C8] rounded-xl w-full max-w-md p-6 space-y-4 max-h-[90vh] overflow-y-auto"
          >
            <div className="flex items-center justify-between pb-3 border-b border-[#E0D8C8]">
              <h2 className="text-base font-bold text-[#103629]">
                {modal.kind === 'edit' ? 'Sunting Profil Pengurus' : 'Daftarkan Akun sebagai Pengurus'}
              </h2>
              <button
                type="button"
                onClick={() => setModal(null)}
                className="cursor-pointer text-[#565B56]"
                aria-label="Tutup form"
              >
                <IconCircleXFilled size={20} />
              </button>
            </div>

            {modal.kind === 'register' && (
              <p className="text-xs text-[#565B56] bg-[#FAF8F3] border border-[#E0D8C8] rounded-lg px-3.5 py-2.5 leading-relaxed">
                Profil disimpan di <code className="px-1 bg-white rounded">users/&#123;UID&#125;</code>.
                UID harus sama persis dengan UID akun di Firebase Authentication — salin dari layar
                “Menunggu persetujuan” milik pengguna atau dari Firebase Console.
              </p>
            )}

            {modal.kind === 'register' && modal.fromRequest && !modal.fromRequest.emailVerified && (
              <p className="flex items-start gap-2 text-xs text-[#9E2A2B] bg-[#FDF2F2] border border-[#F2CCCC] rounded-lg px-3.5 py-2.5 leading-relaxed">
                <IconAlertTriangleFilled size={14} className="shrink-0 mt-0.5" />
                Email akun ini belum terverifikasi. Pastikan pemilik akun benar-benar orang yang Anda
                kenal sebelum memberi peran.
              </p>
            )}

            {formError && (
              <p
                role="alert"
                className="text-xs text-[#9E2A2B] bg-[#FDF2F2] border border-[#F2CCCC] rounded-lg px-3.5 py-2.5"
              >
                {formError}
              </p>
            )}

            <div>
              <label className="block text-xs font-medium text-[#292D29] mb-1">UID Firebase Authentication *</label>
              <input
                value={uid}
                maxLength={128}
                readOnly={modal.kind === 'edit' || Boolean(modal.kind === 'register' && modal.fromRequest)}
                onChange={(e) => setUid(e.target.value)}
                placeholder="mis. Xy12AbCdEf34GhIjKl56MnOpQr78"
                className="w-full px-3 py-2 text-sm font-mono bg-[#FAF8F3] border border-[#E0D8C8] rounded-lg read-only:text-[#565B56] read-only:bg-[#F1ECE1]"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-[#292D29] mb-1">Nama *</label>
              <input
                value={name}
                maxLength={120}
                onChange={(e) => setName(e.target.value)}
                className="w-full px-3 py-2 text-sm bg-[#FAF8F3] border border-[#E0D8C8] rounded-lg"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-[#292D29] mb-1">Email *</label>
              <input
                type="email"
                maxLength={254}
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="w-full px-3 py-2 text-sm bg-[#FAF8F3] border border-[#E0D8C8] rounded-lg"
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-medium text-[#292D29] mb-1">Peran</label>
                <select
                  value={role}
                  disabled={isEditingSelf}
                  onChange={(e) => setRole(e.target.value as UserRole)}
                  className="w-full px-3 py-2 text-sm bg-[#FAF8F3] border border-[#E0D8C8] rounded-lg disabled:opacity-60"
                >
                  {ALL_ROLES.map((r) => (
                    <option key={r} value={r}>
                      {USER_ROLE_LABELS[r]}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-xs font-medium text-[#292D29] mb-1">Status</label>
                <select
                  value={status}
                  disabled={isEditingSelf}
                  onChange={(e) => setStatus(e.target.value as UserStatus)}
                  className="w-full px-3 py-2 text-sm bg-[#FAF8F3] border border-[#E0D8C8] rounded-lg disabled:opacity-60"
                >
                  <option value="active">Aktif</option>
                  <option value="inactive">Nonaktif</option>
                </select>
              </div>
            </div>
            {isEditingSelf && (
              <p className="text-xs text-[#565B56]">
                Peran dan status akun Anda sendiri tidak dapat diubah dari sini.
              </p>
            )}

            <div className="pt-3 border-t border-[#E0D8C8] flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setModal(null)}
                className="px-4 py-2 text-sm bg-[#F5F1E8] rounded-lg cursor-pointer"
              >
                Batal
              </button>
              <button
                type="submit"
                disabled={saving}
                className="px-4 py-2 text-sm font-semibold bg-[#174D38] text-white rounded-lg disabled:opacity-60 cursor-pointer"
              >
                {saving ? 'Menyimpan...' : modal.kind === 'edit' ? 'Simpan' : 'Daftarkan'}
              </button>
            </div>
          </form>
        </div>
      )}

      <ConfirmDialog
        open={Boolean(deactivateTarget)}
        title="Nonaktifkan Akun?"
        description={`"${deactivateTarget?.name}" tidak akan bisa mengakses dashboard sampai diaktifkan kembali. Data profilnya tetap tersimpan.`}
        confirmLabel="Nonaktifkan"
        destructive
        onCancel={() => setDeactivateTarget(null)}
        onConfirm={async () => {
          if (deactivateTarget) {
            try {
              await setUserStatus(deactivateTarget.id, 'inactive');
              setDeactivateTarget(null);
            } catch (err) {
              notify(err instanceof Error ? err.message : 'Gagal menonaktifkan akun.', 'error');
            }
          }
        }}
      />

      <ConfirmDialog
        open={Boolean(dismissTarget)}
        title="Hapus Permintaan Pendaftaran?"
        description={`Permintaan dari ${dismissTarget?.email || dismissTarget?.uid} akan dihapus. Akun tersebut tetap tidak memiliki akses; permintaan baru tercatat lagi bila ia login kembali.`}
        confirmLabel="Hapus"
        destructive
        onCancel={() => setDismissTarget(null)}
        onConfirm={async () => {
          if (dismissTarget) {
            try {
              await dismissRegistrationRequest(dismissTarget.uid);
              setDismissTarget(null);
            } catch (err) {
              notify(err instanceof Error ? err.message : 'Gagal menghapus permintaan.', 'error');
            }
          }
        }}
      />

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title="Hapus Profil Pengurus?"
        description={
          isFirebaseMode
            ? `Profil "${deleteTarget?.name}" akan dihapus dari koleksi users. Akun Firebase Authentication-nya tidak ikut terhapus; untuk sekadar mencabut akses, gunakan Nonaktifkan.`
            : `Akun pratinjau "${deleteTarget?.name}" akan dihapus dari repositori.`
        }
        confirmLabel="Hapus"
        destructive
        onCancel={() => setDeleteTarget(null)}
        onConfirm={async () => {
          if (deleteTarget) {
            try {
              await deleteUser(deleteTarget.id);
              setDeleteTarget(null);
            } catch (err) {
              notify(err instanceof Error ? err.message : 'Gagal menghapus pengguna.', 'error');
            }
          }
        }}
      />
    </div>
  );
}
