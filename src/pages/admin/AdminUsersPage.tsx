import React, { useMemo, useState } from 'react';
import {
  IconCircleXFilled,
  IconPencilFilled,
  IconPlusFilled,
  IconSearchFilled,
  IconShieldCheckFilled,
  IconTrashFilled,
} from '@tabler/icons-react';
import { ConfirmDialog } from '@/src/components/common/ConfirmDialog';
import { EmptyState, LoadingState, PreviewDataNotice } from '@/src/components/common/StateViews';
import { Pagination } from '@/src/components/ui/Pagination';
import { useDataStore } from '@/src/hooks/useDataStore';
import { USER_ROLE_LABELS, type User, type UserRole } from '@/src/types/models';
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
    },
  },
];

const ALL_ROLES: UserRole[] = [
  'super_admin',
  'administrator',
  'editor',
  'event_manager',
  'organization_manager',
];

export function AdminUsersPage() {
  const { users, currentUser, dataSource, loading, notify, createUser, updateUser, updateUserRole, deleteUser } =
    useDataStore();
  const isFirebaseMode = dataSource === 'firebase';
  const canManageUsers = !isFirebaseMode || currentUser?.role === 'super_admin';

  const [query, setQuery] = useState('');
  const [roleFilter, setRoleFilter] = useState<'all' | UserRole>('all');
  const [page, setPage] = useState(1);

  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<User | null>(null);
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [role, setRole] = useState<UserRole>('editor');
  const [formError, setFormError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState<User | null>(null);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return users
      .filter((u) => (roleFilter === 'all' ? true : u.role === roleFilter))
      .filter((u) =>
        q ? u.name.toLowerCase().includes(q) || u.email.toLowerCase().includes(q) : true
      );
  }, [users, query, roleFilter]);

  const safePage = Math.min(page, Math.max(1, Math.ceil(filtered.length / PAGE_SIZE)));
  const paged = filtered.slice((safePage - 1) * PAGE_SIZE, safePage * PAGE_SIZE);

  function openNew() {
    setEditing(null);
    setName('');
    setEmail('');
    setRole('editor');
    setFormError(null);
    setModalOpen(true);
  }

  function openEdit(user: User) {
    setEditing(user);
    setName(user.name);
    setEmail(user.email);
    setRole(user.role);
    setFormError(null);
    setModalOpen(true);
  }

  async function handleSave(e: React.FormEvent) {
    e.preventDefault();
    setFormError(null);
    if (name.trim().length < 3) {
      setFormError('Nama pengguna minimal 3 karakter.');
      return;
    }
    if (!isValidEmail(email)) {
      setFormError('Masukkan alamat email yang valid.');
      return;
    }
    try {
      setSaving(true);
      if (editing) {
        await updateUser(editing.id, { name: name.trim(), email: email.trim(), role });
      } else {
        await createUser({ name: name.trim(), email: email.trim(), role, photoURL: '' });
      }
      setModalOpen(false);
    } catch (err) {
      setFormError(err instanceof Error ? err.message : 'Gagal menyimpan data pengguna.');
    } finally {
      setSaving(false);
    }
  }

  if (loading) return <LoadingState label="Memuat daftar pengguna..." />;

  return (
    <div className="space-y-8">
      <PreviewDataNotice compact />

      {!canManageUsers && (
        <p className="text-xs text-[#565B56] bg-[#FAF8F3] border border-[#E0D8C8] rounded-lg px-4 py-3 leading-relaxed">
          Mode baca saja: sesuai aturan keamanan Firestore, penambahan, perubahan peran, dan
          penghapusan akun hanya dapat dilakukan oleh <strong className="text-[#103629]">Super Admin</strong>.
        </p>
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
              placeholder="Cari nama atau email..."
              aria-label="Cari pengguna"
              className="pl-9 pr-3 py-2 text-sm bg-white border border-[#E0D8C8] rounded-lg w-56 focus:border-[#174D38]"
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
        </div>

        {canManageUsers && (
          <button
            type="button"
            onClick={openNew}
            className="inline-flex items-center justify-center gap-2 px-4 py-2 text-sm font-semibold text-white bg-[#174D38] hover:bg-[#103629] rounded-lg editorial-btn whitespace-nowrap cursor-pointer"
          >
            <IconPlusFilled size={16} />
            Tambah Pengguna
          </button>
        )}
      </div>

      {filtered.length === 0 ? (
        <EmptyState
          title="Pengguna tidak ditemukan"
          description="Tidak ada akun yang cocok dengan filter atau kata kunci pencarian."
          actionLabel={canManageUsers ? 'Tambah Pengguna' : undefined}
          onAction={canManageUsers ? openNew : undefined}
        />
      ) : (
        <section className="bg-white border border-[#E0D8C8] rounded-xl overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse min-w-[740px]">
              <thead>
                <tr className="border-b border-[#E0D8C8] text-xs font-semibold text-[#565B56] bg-[#FAF8F3]">
                  <th className="py-3.5 px-4">Pengguna</th>
                  <th className="py-3.5 px-4">Email</th>
                  <th className="py-3.5 px-4">Terdaftar</th>
                  <th className="py-3.5 px-4">Peran (RBAC)</th>
                  {canManageUsers && <th className="py-3.5 px-4 text-right">Aksi</th>}
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E0D8C8] text-sm">
                {paged.map((u) => (
                  <tr key={u.id} className="hover:bg-[#FAF8F3]/70 transition-colors">
                    <td className="py-3.5 px-4">
                      <div className="flex items-center gap-2.5">
                        <span className="w-8 h-8 rounded-md bg-[#174D38] text-white text-xs font-bold flex items-center justify-center shrink-0">
                          {getInitials(u.name)}
                        </span>
                        <span className="font-semibold text-[#292D29]">{u.name}</span>
                      </div>
                    </td>
                    <td className="py-3.5 px-4 text-xs text-[#565B56]">{u.email}</td>
                    <td className="py-3.5 px-4 text-xs text-[#565B56] tabular-nums whitespace-nowrap">
                      {formatDateID(u.createdAt)}
                    </td>
                    <td className="py-3.5 px-4">
                      {canManageUsers ? (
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
                        <span className="inline-block px-2.5 py-1 text-xs font-medium bg-[#FAF8F3] border border-[#E0D8C8] rounded-md text-[#292D29]">
                          {USER_ROLE_LABELS[u.role]}
                        </span>
                      )}
                    </td>
                    {canManageUsers && (
                      <td className="py-3.5 px-4">
                        <div className="flex items-center justify-end gap-1.5">
                          <button
                            type="button"
                            onClick={() => openEdit(u)}
                            title="Sunting pengguna"
                            aria-label="Sunting pengguna"
                            className="p-1.5 text-[#292D29] hover:bg-[#F5F1E8] rounded cursor-pointer"
                          >
                            <IconPencilFilled size={16} />
                          </button>
                          <button
                            type="button"
                            disabled={u.id === currentUser?.id}
                            onClick={() => setDeleteTarget(u)}
                            title={
                              u.id === currentUser?.id
                                ? 'Akun yang sedang digunakan tidak dapat dihapus'
                                : 'Hapus pengguna'
                            }
                            aria-label="Hapus pengguna"
                            className="p-1.5 text-[#9E2A2B] hover:bg-[#FDF2F2] disabled:opacity-40 disabled:cursor-not-allowed rounded cursor-pointer"
                          >
                            <IconTrashFilled size={16} />
                          </button>
                        </div>
                      </td>
                    )}
                  </tr>
                ))}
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
      </section>

      {modalOpen && (
        <div
          className="fixed inset-0 z-50 bg-[#103629]/50 flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
        >
          <form
            onSubmit={handleSave}
            noValidate
            className="bg-white border border-[#E0D8C8] rounded-xl w-full max-w-md p-6 space-y-4"
          >
            <div className="flex items-center justify-between pb-3 border-b border-[#E0D8C8]">
              <h2 className="text-base font-bold text-[#103629]">
                {editing
                  ? 'Sunting Pengguna'
                  : isFirebaseMode
                  ? 'Tambah Data Pengguna'
                  : 'Tambah Pengguna Pratinjau'}
              </h2>
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                className="cursor-pointer text-[#565B56]"
                aria-label="Tutup form"
              >
                <IconCircleXFilled size={20} />
              </button>
            </div>

            {!editing && isFirebaseMode && (
              <p className="text-xs text-[#565B56] bg-[#FAF8F3] border border-[#E0D8C8] rounded-lg px-3.5 py-2.5 leading-relaxed">
                Catatan: Untuk mengaktifkan akses login RBAC pada Firebase Authentication, ID
                dokumen di koleksi <code className="px-1 bg-white rounded">users</code> harus
                sama dengan UID akun di Firebase Console.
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

            <div>
              <label className="block text-xs font-medium text-[#292D29] mb-1">Peran</label>
              <select
                value={role}
                onChange={(e) => setRole(e.target.value as UserRole)}
                className="w-full px-3 py-2 text-sm bg-[#FAF8F3] border border-[#E0D8C8] rounded-lg"
              >
                {ALL_ROLES.map((r) => (
                  <option key={r} value={r}>
                    {USER_ROLE_LABELS[r]}
                  </option>
                ))}
              </select>
            </div>

            <div className="pt-3 border-t border-[#E0D8C8] flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                className="px-4 py-2 text-sm bg-[#F5F1E8] rounded-lg cursor-pointer"
              >
                Batal
              </button>
              <button
                type="submit"
                disabled={saving}
                className="px-4 py-2 text-sm font-semibold bg-[#174D38] text-white rounded-lg disabled:opacity-60 cursor-pointer"
              >
                {saving ? 'Menyimpan...' : 'Simpan'}
              </button>
            </div>
          </form>
        </div>
      )}

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title="Hapus Pengguna?"
        description={
          isFirebaseMode
            ? `Data pengguna "${deleteTarget?.name}" akan dihapus dari koleksi users.`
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
