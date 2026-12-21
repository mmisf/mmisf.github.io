import React, { useMemo, useState } from 'react';
import {
  IconCircleXFilled,
  IconPencilFilled,
  IconPlusFilled,
  IconSearchFilled,
  IconTrashFilled,
} from '@tabler/icons-react';
import { ConfirmDialog } from '@/src/components/common/ConfirmDialog';
import { EmptyState, LoadingState, PreviewDataNotice } from '@/src/components/common/StateViews';
import { StatusLabel } from '@/src/components/common/StatusLabel';
import { Pagination } from '@/src/components/ui/Pagination';
import { useDataStore } from '@/src/hooks/useDataStore';
import type {
  Department,
  OrganizationMember,
  OrganizationPeriod,
  PeriodStatus,
  Position,
} from '@/src/types/models';
import { getInitials } from '@/src/utils/format';

const PAGE_SIZE = 6;

const POSITION_LEVEL_LABELS: Record<Position['level'], string> = {
  core: 'Pengurus Inti',
  head: 'Koordinator / Ketua Divisi',
  staff: 'Anggota Divisi',
};

type ConfirmTarget =
  | { kind: 'period'; item: OrganizationPeriod }
  | { kind: 'department'; item: Department }
  | { kind: 'position'; item: Position }
  | { kind: 'member'; item: OrganizationMember };

export function AdminOrganizationPage() {
  const {
    loading,
    dataSource,
    notify,
    periods,
    departments,
    positions,
    members,
    createPeriod,
    updatePeriod,
    deletePeriod,
    createDepartment,
    updateDepartment,
    deleteDepartment,
    createPosition,
    updatePosition,
    deletePosition,
    createMember,
    updateMember,
    deleteMember,
  } = useDataStore();
  const isFirebaseMode = dataSource === 'firebase';

  // Member table filters & pagination
  const [searchQuery, setSearchQuery] = useState('');
  const [periodFilter, setPeriodFilter] = useState('all');
  const [departmentFilter, setDepartmentFilter] = useState('all');
  const [currentPage, setCurrentPage] = useState(1);

  // Period modal
  const [periodModal, setPeriodModal] = useState(false);
  const [editingPeriod, setEditingPeriod] = useState<OrganizationPeriod | null>(null);
  const [pName, setPName] = useState('');
  const [pStart, setPStart] = useState(2027);
  const [pEnd, setPEnd] = useState(2029);
  const [pStatus, setPStatus] = useState<PeriodStatus>('planned');
  const [pErrors, setPErrors] = useState<{ name?: string; years?: string }>({});

  // Department modal
  const [deptModal, setDeptModal] = useState(false);
  const [editingDept, setEditingDept] = useState<Department | null>(null);
  const [deptName, setDeptName] = useState('');
  const [deptDesc, setDeptDesc] = useState('');
  const [deptOrder, setDeptOrder] = useState(1);
  const [deptErrors, setDeptErrors] = useState<{ name?: string }>({});

  // Position modal
  const [posModal, setPosModal] = useState(false);
  const [editingPos, setEditingPos] = useState<Position | null>(null);
  const [posTitle, setPosTitle] = useState('');
  const [posDeptId, setPosDeptId] = useState('');
  const [posLevel, setPosLevel] = useState<Position['level']>('staff');
  const [posOrder, setPosOrder] = useState(1);
  const [posErrors, setPosErrors] = useState<{ title?: string; departmentId?: string }>({});

  // Member modal
  const [memberModal, setMemberModal] = useState(false);
  const [editingMember, setEditingMember] = useState<OrganizationMember | null>(null);
  const [mName, setMName] = useState('');
  const [mPeriodId, setMPeriodId] = useState('');
  const [mDeptId, setMDeptId] = useState('');
  const [mPosId, setMPosId] = useState('');
  const [mPhotoURL, setMPhotoURL] = useState('');
  const [mBio, setMBio] = useState('');
  const [mErrors, setMErrors] = useState<{
    name?: string;
    periodId?: string;
    departmentId?: string;
    positionId?: string;
    photoURL?: string;
  }>({});

  const [confirmTarget, setConfirmTarget] = useState<ConfirmTarget | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const filteredMembers = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return members.filter((m) => {
      if (periodFilter !== 'all' && m.periodId !== periodFilter) return false;
      if (departmentFilter !== 'all' && m.departmentId !== departmentFilter) return false;
      if (!q) return true;
      const posTitle = positions.find((p) => p.id === m.positionId)?.title.toLowerCase() ?? '';
      const deptLabel = departments.find((d) => d.id === m.departmentId)?.name.toLowerCase() ?? '';
      return (
        m.name.toLowerCase().includes(q) ||
        m.bio.toLowerCase().includes(q) ||
        posTitle.includes(q) ||
        deptLabel.includes(q)
      );
    });
  }, [members, positions, departments, searchQuery, periodFilter, departmentFilter]);

  const totalPages = Math.max(1, Math.ceil(filteredMembers.length / PAGE_SIZE));
  const safePage = Math.min(currentPage, totalPages);
  const paginatedMembers = useMemo(() => {
    const start = (safePage - 1) * PAGE_SIZE;
    return filteredMembers.slice(start, start + PAGE_SIZE);
  }, [filteredMembers, safePage]);

  // Period handlers
  function openCreatePeriod() {
    setEditingPeriod(null);
    setPName('');
    setPStart(new Date().getFullYear());
    setPEnd(new Date().getFullYear() + 2);
    setPStatus('planned');
    setPErrors({});
    setPeriodModal(true);
  }

  function openEditPeriod(period: OrganizationPeriod) {
    setEditingPeriod(period);
    setPName(period.name);
    setPStart(period.startYear);
    setPEnd(period.endYear);
    setPStatus(period.status);
    setPErrors({});
    setPeriodModal(true);
  }

  async function handleSubmitPeriod(e: React.FormEvent) {
    e.preventDefault();
    const errs: { name?: string; years?: string } = {};
    if (pName.trim().length < 3) errs.name = 'Nama periode minimal 3 karakter.';
    if (Number(pEnd) < Number(pStart)) errs.years = 'Tahun selesai tidak boleh lebih kecil dari tahun mulai.';
    setPErrors(errs);
    if (Object.keys(errs).length > 0) return;

    setSubmitting(true);
    try {
      const payload = {
        name: pName.trim(),
        startYear: Number(pStart),
        endYear: Number(pEnd),
        status: pStatus,
      };
      if (editingPeriod) {
        await updatePeriod(editingPeriod.id, payload);
      } else {
        await createPeriod(payload);
      }
      setPeriodModal(false);
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Gagal menyimpan periode kepengurusan.', 'error');
    } finally {
      setSubmitting(false);
    }
  }

  // Department handlers
  function openCreateDept() {
    setEditingDept(null);
    setDeptName('');
    setDeptDesc('');
    setDeptOrder(departments.length + 1);
    setDeptErrors({});
    setDeptModal(true);
  }

  function openEditDept(dept: Department) {
    setEditingDept(dept);
    setDeptName(dept.name);
    setDeptDesc(dept.description);
    setDeptOrder(dept.order);
    setDeptErrors({});
    setDeptModal(true);
  }

  async function handleSubmitDept(e: React.FormEvent) {
    e.preventDefault();
    if (deptName.trim().length < 2) {
      setDeptErrors({ name: 'Nama divisi minimal 2 karakter.' });
      return;
    }
    setSubmitting(true);
    try {
      const payload = {
        name: deptName.trim(),
        description: deptDesc.trim(),
        order: Number(deptOrder) || departments.length + 1,
      };
      if (editingDept) {
        await updateDepartment(editingDept.id, payload);
      } else {
        await createDepartment(payload);
      }
      setDeptModal(false);
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Gagal menyimpan divisi.', 'error');
    } finally {
      setSubmitting(false);
    }
  }

  // Position handlers
  function openCreatePos() {
    setEditingPos(null);
    setPosTitle('');
    setPosDeptId(departments[0]?.id ?? '');
    setPosLevel('staff');
    setPosOrder(positions.length + 1);
    setPosErrors({});
    setPosModal(true);
  }

  function openEditPos(pos: Position) {
    setEditingPos(pos);
    setPosTitle(pos.title);
    setPosDeptId(pos.departmentId);
    setPosLevel(pos.level);
    setPosOrder(pos.order);
    setPosErrors({});
    setPosModal(true);
  }

  async function handleSubmitPos(e: React.FormEvent) {
    e.preventDefault();
    const errs: { title?: string; departmentId?: string } = {};
    if (posTitle.trim().length < 2) errs.title = 'Nama jabatan minimal 2 karakter.';
    if (!posDeptId) errs.departmentId = 'Pilih divisi terkait.';
    setPosErrors(errs);
    if (Object.keys(errs).length > 0) return;

    setSubmitting(true);
    try {
      const payload = {
        title: posTitle.trim(),
        departmentId: posDeptId,
        level: posLevel,
        order: Number(posOrder) || positions.length + 1,
      };
      if (editingPos) {
        await updatePosition(editingPos.id, payload);
      } else {
        await createPosition(payload);
      }
      setPosModal(false);
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Gagal menyimpan jabatan.', 'error');
    } finally {
      setSubmitting(false);
    }
  }

  // Member handlers
  function openCreateMember() {
    setEditingMember(null);
    setMName('');
    setMPeriodId(periods[0]?.id ?? '');
    setMDeptId(departments[0]?.id ?? '');
    setMPosId(positions[0]?.id ?? '');
    setMPhotoURL('');
    setMBio('');
    setMErrors({});
    setMemberModal(true);
  }

  function openEditMember(member: OrganizationMember) {
    setEditingMember(member);
    setMName(member.name);
    setMPeriodId(member.periodId);
    setMDeptId(member.departmentId);
    setMPosId(member.positionId);
    setMPhotoURL(member.photoURL);
    setMBio(member.bio);
    setMErrors({});
    setMemberModal(true);
  }

  async function handleSubmitMember(e: React.FormEvent) {
    e.preventDefault();
    const errs: typeof mErrors = {};
    if (mName.trim().length < 2) errs.name = 'Nama pengurus minimal 2 karakter.';
    if (!mPeriodId) errs.periodId = 'Pilih periode kepengurusan.';
    if (!mDeptId) errs.departmentId = 'Pilih divisi.';
    if (!mPosId) errs.positionId = 'Pilih jabatan.';
    if (mPhotoURL.trim() && !/^(https?:\/\/|\/|data:image\/)/.test(mPhotoURL.trim())) {
      errs.photoURL = 'URL foto harus diawali http://, https://, atau /.';
    }
    setMErrors(errs);
    if (Object.keys(errs).length > 0) return;

    setSubmitting(true);
    try {
      const payload = {
        name: mName.trim(),
        periodId: mPeriodId,
        departmentId: mDeptId,
        positionId: mPosId,
        photoURL: mPhotoURL.trim(),
        bio: mBio.trim(),
      };
      if (editingMember) {
        await updateMember(editingMember.id, payload);
      } else {
        await createMember(payload);
      }
      setMemberModal(false);
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Gagal menyimpan profil pengurus.', 'error');
    } finally {
      setSubmitting(false);
    }
  }

  async function handleConfirmedDelete() {
    if (!confirmTarget) return;
    try {
      if (confirmTarget.kind === 'period') {
        await deletePeriod(confirmTarget.item.id);
        if (periodFilter === confirmTarget.item.id) setPeriodFilter('all');
      } else if (confirmTarget.kind === 'department') {
        await deleteDepartment(confirmTarget.item.id);
        if (departmentFilter === confirmTarget.item.id) setDepartmentFilter('all');
      } else if (confirmTarget.kind === 'position') {
        await deletePosition(confirmTarget.item.id);
      } else if (confirmTarget.kind === 'member') {
        await deleteMember(confirmTarget.item.id);
      }
      setConfirmTarget(null);
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Gagal menghapus data struktur.', 'error');
    }
  }

  function resetMemberFilters() {
    setSearchQuery('');
    setPeriodFilter('all');
    setDepartmentFilter('all');
    setCurrentPage(1);
  }

  const hasMemberFilters =
    searchQuery.trim() !== '' || periodFilter !== 'all' || departmentFilter !== 'all';

  if (loading) {
    return <LoadingState label="Memuat struktur kepengurusan..." />;
  }

  const confirmCopy = (() => {
    if (!confirmTarget) return { title: '', description: '' };
    switch (confirmTarget.kind) {
      case 'period':
        return {
          title: 'Hapus Periode Kepengurusan?',
          description: `Periode "${confirmTarget.item.name}" beserta relasi pengurus pada periode tersebut akan dihapus.`,
        };
      case 'department':
        return {
          title: 'Hapus Divisi?',
          description: `Divisi "${confirmTarget.item.name}" beserta jabatan dan keterkaitannya akan dihapus.`,
        };
      case 'position':
        return {
          title: 'Hapus Jabatan?',
          description: `Jabatan "${confirmTarget.item.title}" akan dihapus dari daftar jabatan.`,
        };
      case 'member':
        return {
          title: 'Hapus Profil Pengurus?',
          description: isFirebaseMode
            ? `Data "${confirmTarget.item.name}" akan dihapus dari struktur kepengurusan.`
            : `Data "${confirmTarget.item.name}" akan dihapus dari struktur pratinjau.`,
        };
    }
  })();

  return (
    <div className="space-y-8">
      <PreviewDataNotice compact />

      {/* Periods */}
      <section className="bg-white border border-[#E0D8C8] rounded-xl overflow-hidden">
        <div className="px-5 py-4 border-b border-[#E0D8C8] flex flex-wrap items-center justify-between gap-3">
          <h2 className="text-base font-semibold text-[#103629] tabular-nums">
            Periode Kepengurusan ({periods.length})
          </h2>
          <button
            type="button"
            onClick={openCreatePeriod}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold bg-[#174D38] hover:bg-[#103629] text-white rounded-md cursor-pointer"
          >
            <IconPlusFilled size={14} />
            Tambah Periode
          </button>
        </div>
        {periods.length === 0 ? (
          <div className="p-5">
            <EmptyState
              title="Belum ada periode"
              description="Tambahkan periode kepengurusan untuk mulai menyusun struktur organisasi."
              actionLabel="Tambah Periode"
              onAction={openCreatePeriod}
            />
          </div>
        ) : (
          <div className="divide-y divide-[#E0D8C8]">
            {periods.map((p) => (
              <div key={p.id} className="px-5 py-3.5 flex items-center justify-between gap-4">
                <div>
                  <p className="text-sm font-medium text-[#292D29]">{p.name}</p>
                  <p className="text-xs text-[#565B56] tabular-nums">
                    {p.startYear}–{p.endYear}
                  </p>
                </div>
                <div className="flex items-center gap-3">
                  <StatusLabel status={p.status} />
                  <div className="flex items-center gap-1">
                    <button
                      type="button"
                      onClick={() => openEditPeriod(p)}
                      className="p-1.5 text-[#174D38] hover:bg-[#FAF8F3] rounded cursor-pointer"
                      aria-label={`Ubah periode ${p.name}`}
                    >
                      <IconPencilFilled size={15} />
                    </button>
                    <button
                      type="button"
                      onClick={() => setConfirmTarget({ kind: 'period', item: p })}
                      className="p-1.5 text-[#9E2A2B] hover:bg-[#FDF2F2] rounded cursor-pointer"
                      aria-label={`Hapus periode ${p.name}`}
                    >
                      <IconTrashFilled size={15} />
                    </button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>

      {/* Departments & Positions */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <section className="bg-white border border-[#E0D8C8] rounded-xl overflow-hidden flex flex-col">
          <div className="px-5 py-4 border-b border-[#E0D8C8] flex items-center justify-between gap-3">
            <h2 className="text-base font-semibold text-[#103629] tabular-nums">
              Divisi / Departemen ({departments.length})
            </h2>
            <button
              type="button"
              onClick={openCreateDept}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold bg-[#174D38] hover:bg-[#103629] text-white rounded-md cursor-pointer"
            >
              <IconPlusFilled size={14} />
              Tambah
            </button>
          </div>
          {departments.length === 0 ? (
            <div className="p-5">
              <EmptyState
                title="Belum ada divisi"
                description="Tambahkan divisi atau bidang kerja organisasi."
                actionLabel="Tambah Divisi"
                onAction={openCreateDept}
              />
            </div>
          ) : (
            <ul className="divide-y divide-[#E0D8C8] flex-1">
              {departments
                .slice()
                .sort((a, b) => a.order - b.order)
                .map((d) => (
                  <li key={d.id} className="px-5 py-3 flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <p className="text-sm font-medium text-[#292D29]">{d.name}</p>
                      {d.description && (
                        <p className="text-xs text-[#565B56] mt-0.5 line-clamp-2">
                          {d.description}
                        </p>
                      )}
                    </div>
                    <div className="flex items-center gap-1 shrink-0">
                      <button
                        type="button"
                        onClick={() => openEditDept(d)}
                        className="p-1.5 text-[#174D38] hover:bg-[#FAF8F3] rounded cursor-pointer"
                        aria-label={`Ubah divisi ${d.name}`}
                      >
                        <IconPencilFilled size={15} />
                      </button>
                      <button
                        type="button"
                        onClick={() => setConfirmTarget({ kind: 'department', item: d })}
                        className="p-1.5 text-[#9E2A2B] hover:bg-[#FDF2F2] rounded cursor-pointer"
                        aria-label={`Hapus divisi ${d.name}`}
                      >
                        <IconTrashFilled size={15} />
                      </button>
                    </div>
                  </li>
                ))}
            </ul>
          )}
        </section>

        <section className="bg-white border border-[#E0D8C8] rounded-xl overflow-hidden flex flex-col">
          <div className="px-5 py-4 border-b border-[#E0D8C8] flex items-center justify-between gap-3">
            <h2 className="text-base font-semibold text-[#103629] tabular-nums">
              Jabatan ({positions.length})
            </h2>
            <button
              type="button"
              onClick={openCreatePos}
              disabled={departments.length === 0}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold bg-[#174D38] hover:bg-[#103629] text-white rounded-md disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer"
            >
              <IconPlusFilled size={14} />
              Tambah
            </button>
          </div>
          {positions.length === 0 ? (
            <div className="p-5">
              <EmptyState
                title="Belum ada jabatan"
                description="Tambahkan daftar jabatan untuk setiap divisi organisasi."
                actionLabel={departments.length > 0 ? 'Tambah Jabatan' : undefined}
                onAction={departments.length > 0 ? openCreatePos : undefined}
              />
            </div>
          ) : (
            <ul className="divide-y divide-[#E0D8C8] flex-1">
              {positions
                .slice()
                .sort((a, b) => a.order - b.order)
                .map((pos) => {
                  const dept = departments.find((d) => d.id === pos.departmentId);
                  return (
                    <li key={pos.id} className="px-5 py-3 flex items-start justify-between gap-3">
                      <div className="min-w-0">
                        <p className="text-sm font-medium text-[#292D29]">{pos.title}</p>
                        <p className="text-xs text-[#565B56] mt-0.5">
                          {dept?.name ?? 'Tanpa divisi'} · {POSITION_LEVEL_LABELS[pos.level]}
                        </p>
                      </div>
                      <div className="flex items-center gap-1 shrink-0">
                        <button
                          type="button"
                          onClick={() => openEditPos(pos)}
                          className="p-1.5 text-[#174D38] hover:bg-[#FAF8F3] rounded cursor-pointer"
                          aria-label={`Ubah jabatan ${pos.title}`}
                        >
                          <IconPencilFilled size={15} />
                        </button>
                        <button
                          type="button"
                          onClick={() => setConfirmTarget({ kind: 'position', item: pos })}
                          className="p-1.5 text-[#9E2A2B] hover:bg-[#FDF2F2] rounded cursor-pointer"
                          aria-label={`Hapus jabatan ${pos.title}`}
                        >
                          <IconTrashFilled size={15} />
                        </button>
                      </div>
                    </li>
                  );
                })}
            </ul>
          )}
        </section>
      </div>

      {/* Members Data Table */}
      <section className="bg-white border border-[#E0D8C8] rounded-xl overflow-hidden">
        <div className="px-5 py-4 border-b border-[#E0D8C8] flex flex-col lg:flex-row lg:items-center justify-between gap-3">
          <h2 className="text-base font-semibold text-[#103629] tabular-nums">
            Profil Pengurus ({filteredMembers.length})
          </h2>

          <div className="flex flex-wrap items-center gap-2.5">
            <div className="relative flex-1 min-w-[200px] sm:flex-none">
              <IconSearchFilled
                size={15}
                className="text-[#565B56] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none"
              />
              <input
                type="search"
                value={searchQuery}
                onChange={(e) => {
                  setSearchQuery(e.target.value);
                  setCurrentPage(1);
                }}
                placeholder="Cari nama atau jabatan..."
                aria-label="Cari pengurus"
                className="w-full sm:w-52 pl-8 pr-3 py-1.5 text-sm bg-[#FAF8F3] border border-[#E0D8C8] rounded-md focus:outline-none focus:border-[#174D38]"
              />
            </div>

            <select
              value={periodFilter}
              onChange={(e) => {
                setPeriodFilter(e.target.value);
                setCurrentPage(1);
              }}
              aria-label="Filter periode pengurus"
              className="px-3 py-1.5 text-sm bg-[#FAF8F3] border border-[#E0D8C8] rounded-md"
            >
              <option value="all">Semua Periode</option>
              {periods.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.name}
                </option>
              ))}
            </select>

            <select
              value={departmentFilter}
              onChange={(e) => {
                setDepartmentFilter(e.target.value);
                setCurrentPage(1);
              }}
              aria-label="Filter divisi pengurus"
              className="px-3 py-1.5 text-sm bg-[#FAF8F3] border border-[#E0D8C8] rounded-md"
            >
              <option value="all">Semua Divisi</option>
              {departments.map((d) => (
                <option key={d.id} value={d.id}>
                  {d.name}
                </option>
              ))}
            </select>

            {hasMemberFilters && (
              <button
                type="button"
                onClick={resetMemberFilters}
                className="text-xs font-medium text-[#174D38] hover:underline px-1 cursor-pointer"
              >
                Reset
              </button>
            )}

            <button
              type="button"
              onClick={openCreateMember}
              disabled={periods.length === 0 || departments.length === 0 || positions.length === 0}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold bg-[#174D38] hover:bg-[#103629] text-white rounded-md disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer"
            >
              <IconPlusFilled size={14} />
              Tambah Pengurus
            </button>
          </div>
        </div>

        {filteredMembers.length === 0 ? (
          <div className="p-5">
            <EmptyState
              title="Data pengurus tidak ditemukan"
              description={
                hasMemberFilters
                  ? 'Tidak ada profil pengurus yang sesuai dengan filter atau pencarian saat ini.'
                  : 'Tambahkan profil pengurus untuk mengisi struktur organisasi.'
              }
              actionLabel={
                hasMemberFilters
                  ? 'Reset Filter'
                  : periods.length > 0 && departments.length > 0 && positions.length > 0
                  ? 'Tambah Pengurus'
                  : undefined
              }
              onAction={
                hasMemberFilters
                  ? resetMemberFilters
                  : periods.length > 0 && departments.length > 0 && positions.length > 0
                  ? openCreateMember
                  : undefined
              }
            />
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse min-w-[700px]">
              <thead>
                <tr className="border-b border-[#E0D8C8] text-xs font-semibold text-[#565B56] bg-[#FAF8F3]">
                  <th className="py-3 px-4">Nama</th>
                  <th className="py-3 px-4">Jabatan</th>
                  <th className="py-3 px-4">Divisi</th>
                  <th className="py-3 px-4">Periode</th>
                  <th className="py-3 px-4 text-right">Aksi</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E0D8C8] text-sm">
                {paginatedMembers.map((m) => {
                  const pos = positions.find((p) => p.id === m.positionId);
                  const dept = departments.find((d) => d.id === m.departmentId);
                  const per = periods.find((p) => p.id === m.periodId);
                  return (
                    <tr key={m.id} className="hover:bg-[#FAF8F3]/60">
                      <td className="py-3 px-4">
                        <div className="flex items-center gap-2.5">
                          <span className="w-8 h-8 rounded bg-[#174D38] text-white text-[11px] font-bold flex items-center justify-center shrink-0">
                            {getInitials(m.name)}
                          </span>
                          <div className="min-w-0">
                            <p className="font-medium text-[#292D29]">{m.name}</p>
                            {m.bio && (
                              <p className="text-xs text-[#565B56] truncate max-w-[260px]">
                                {m.bio}
                              </p>
                            )}
                          </div>
                        </div>
                      </td>
                      <td className="py-3 px-4 text-xs text-[#292D29]">{pos?.title ?? '-'}</td>
                      <td className="py-3 px-4 text-xs text-[#565B56]">{dept?.name ?? '-'}</td>
                      <td className="py-3 px-4 text-xs text-[#565B56] tabular-nums">
                        {per ? `${per.startYear}–${per.endYear}` : '-'}
                      </td>
                      <td className="py-3 px-4 text-right">
                        <div className="inline-flex items-center gap-1">
                          <button
                            type="button"
                            onClick={() => openEditMember(m)}
                            className="p-1.5 text-[#174D38] hover:bg-[#FAF8F3] rounded cursor-pointer"
                            aria-label={`Ubah pengurus ${m.name}`}
                          >
                            <IconPencilFilled size={15} />
                          </button>
                          <button
                            type="button"
                            onClick={() => setConfirmTarget({ kind: 'member', item: m })}
                            className="p-1.5 text-[#9E2A2B] hover:bg-[#FDF2F2] rounded cursor-pointer"
                            aria-label={`Hapus pengurus ${m.name}`}
                          >
                            <IconTrashFilled size={15} />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}

        <Pagination
          currentPage={safePage}
          pageSize={PAGE_SIZE}
          totalItems={filteredMembers.length}
          onPageChange={setCurrentPage}
        />
      </section>

      {/* Period Modal */}
      {periodModal && (
        <div
          className="fixed inset-0 z-50 bg-[#103629]/50 flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="period-modal-title"
        >
          <form
            onSubmit={handleSubmitPeriod}
            noValidate
            className="bg-white border border-[#E0D8C8] rounded-xl w-full max-w-md p-6 space-y-4"
          >
            <div className="flex items-center justify-between pb-3 border-b border-[#E0D8C8]">
              <h3 id="period-modal-title" className="text-base font-bold text-[#103629]">
                {editingPeriod ? 'Ubah Periode' : 'Tambah Periode'}
              </h3>
              <button
                type="button"
                onClick={() => setPeriodModal(false)}
                className="p-1 text-[#565B56] hover:text-[#103629] cursor-pointer"
                aria-label="Tutup dialog periode"
              >
                <IconCircleXFilled size={20} />
              </button>
            </div>
            <div>
              <label htmlFor="period-name" className="block text-xs font-medium text-[#292D29] mb-1">
                Nama Periode *
              </label>
              <input
                id="period-name"
                value={pName}
                onChange={(e) => {
                  setPName(e.target.value);
                  setPErrors((prev) => ({ ...prev, name: undefined }));
                }}
                placeholder="Contoh: Periode Khidmat 2027–2029"
                className="w-full px-3 py-2 text-sm bg-[#FAF8F3] border border-[#E0D8C8] rounded-md focus:outline-none focus:border-[#174D38]"
              />
              {pErrors.name && <p className="mt-1 text-xs text-[#9E2A2B]">{pErrors.name}</p>}
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label
                  htmlFor="period-start"
                  className="block text-xs font-medium text-[#292D29] mb-1"
                >
                  Tahun Mulai
                </label>
                <input
                  id="period-start"
                  type="number"
                  value={pStart}
                  onChange={(e) => {
                    setPStart(Number(e.target.value));
                    setPErrors((prev) => ({ ...prev, years: undefined }));
                  }}
                  className="w-full px-3 py-2 text-sm bg-[#FAF8F3] border border-[#E0D8C8] rounded-md tabular-nums focus:outline-none focus:border-[#174D38]"
                />
              </div>
              <div>
                <label
                  htmlFor="period-end"
                  className="block text-xs font-medium text-[#292D29] mb-1"
                >
                  Tahun Selesai
                </label>
                <input
                  id="period-end"
                  type="number"
                  value={pEnd}
                  onChange={(e) => {
                    setPEnd(Number(e.target.value));
                    setPErrors((prev) => ({ ...prev, years: undefined }));
                  }}
                  className="w-full px-3 py-2 text-sm bg-[#FAF8F3] border border-[#E0D8C8] rounded-md tabular-nums focus:outline-none focus:border-[#174D38]"
                />
              </div>
            </div>
            {pErrors.years && <p className="text-xs text-[#9E2A2B]">{pErrors.years}</p>}
            <div>
              <label
                htmlFor="period-status"
                className="block text-xs font-medium text-[#292D29] mb-1"
              >
                Status
              </label>
              <select
                id="period-status"
                value={pStatus}
                onChange={(e) => setPStatus(e.target.value as PeriodStatus)}
                className="w-full px-3 py-2 text-sm bg-[#FAF8F3] border border-[#E0D8C8] rounded-md focus:outline-none focus:border-[#174D38]"
              >
                <option value="planned">Direncanakan</option>
                <option value="active">Aktif</option>
                <option value="archived">Diarsipkan</option>
              </select>
            </div>
            <div className="flex justify-end gap-2 pt-2 border-t border-[#E0D8C8]">
              <button
                type="button"
                onClick={() => setPeriodModal(false)}
                className="px-4 py-2 text-sm font-medium bg-[#F5F1E8] hover:bg-[#EBE5D8] text-[#292D29] rounded-md cursor-pointer"
              >
                Batal
              </button>
              <button
                type="submit"
                disabled={submitting}
                className="px-4 py-2 text-sm font-semibold bg-[#174D38] hover:bg-[#103629] text-white rounded-md disabled:opacity-50 cursor-pointer"
              >
                {editingPeriod ? 'Simpan Perubahan' : 'Simpan'}
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Department Modal */}
      {deptModal && (
        <div
          className="fixed inset-0 z-50 bg-[#103629]/50 flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="dept-modal-title"
        >
          <form
            onSubmit={handleSubmitDept}
            noValidate
            className="bg-white border border-[#E0D8C8] rounded-xl w-full max-w-md p-6 space-y-4"
          >
            <div className="flex items-center justify-between pb-3 border-b border-[#E0D8C8]">
              <h3 id="dept-modal-title" className="text-base font-bold text-[#103629]">
                {editingDept ? 'Ubah Divisi' : 'Tambah Divisi'}
              </h3>
              <button
                type="button"
                onClick={() => setDeptModal(false)}
                className="p-1 text-[#565B56] hover:text-[#103629] cursor-pointer"
                aria-label="Tutup dialog divisi"
              >
                <IconCircleXFilled size={20} />
              </button>
            </div>
            <div>
              <label htmlFor="dept-name" className="block text-xs font-medium text-[#292D29] mb-1">
                Nama Divisi *
              </label>
              <input
                id="dept-name"
                value={deptName}
                onChange={(e) => {
                  setDeptName(e.target.value);
                  setDeptErrors({});
                }}
                placeholder="Contoh: Divisi Syiar & Dakwah"
                className="w-full px-3 py-2 text-sm bg-[#FAF8F3] border border-[#E0D8C8] rounded-md focus:outline-none focus:border-[#174D38]"
              />
              {deptErrors.name && <p className="mt-1 text-xs text-[#9E2A2B]">{deptErrors.name}</p>}
            </div>
            <div>
              <label htmlFor="dept-desc" className="block text-xs font-medium text-[#292D29] mb-1">
                Deskripsi Singkat
              </label>
              <textarea
                id="dept-desc"
                rows={3}
                value={deptDesc}
                onChange={(e) => setDeptDesc(e.target.value)}
                placeholder="Fokus dan ruang lingkup tugas divisi"
                className="w-full px-3 py-2 text-sm bg-[#FAF8F3] border border-[#E0D8C8] rounded-md focus:outline-none focus:border-[#174D38]"
              />
            </div>
            <div>
              <label htmlFor="dept-order" className="block text-xs font-medium text-[#292D29] mb-1">
                Urutan Tampilan
              </label>
              <input
                id="dept-order"
                type="number"
                min={1}
                value={deptOrder}
                onChange={(e) => setDeptOrder(Number(e.target.value))}
                className="w-full px-3 py-2 text-sm bg-[#FAF8F3] border border-[#E0D8C8] rounded-md tabular-nums focus:outline-none focus:border-[#174D38]"
              />
            </div>
            <div className="flex justify-end gap-2 pt-2 border-t border-[#E0D8C8]">
              <button
                type="button"
                onClick={() => setDeptModal(false)}
                className="px-4 py-2 text-sm font-medium bg-[#F5F1E8] hover:bg-[#EBE5D8] text-[#292D29] rounded-md cursor-pointer"
              >
                Batal
              </button>
              <button
                type="submit"
                disabled={submitting}
                className="px-4 py-2 text-sm font-semibold bg-[#174D38] hover:bg-[#103629] text-white rounded-md disabled:opacity-50 cursor-pointer"
              >
                {editingDept ? 'Simpan Perubahan' : 'Simpan'}
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Position Modal */}
      {posModal && (
        <div
          className="fixed inset-0 z-50 bg-[#103629]/50 flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="pos-modal-title"
        >
          <form
            onSubmit={handleSubmitPos}
            noValidate
            className="bg-white border border-[#E0D8C8] rounded-xl w-full max-w-md p-6 space-y-4"
          >
            <div className="flex items-center justify-between pb-3 border-b border-[#E0D8C8]">
              <h3 id="pos-modal-title" className="text-base font-bold text-[#103629]">
                {editingPos ? 'Ubah Jabatan' : 'Tambah Jabatan'}
              </h3>
              <button
                type="button"
                onClick={() => setPosModal(false)}
                className="p-1 text-[#565B56] hover:text-[#103629] cursor-pointer"
                aria-label="Tutup dialog jabatan"
              >
                <IconCircleXFilled size={20} />
              </button>
            </div>
            <div>
              <label htmlFor="pos-title" className="block text-xs font-medium text-[#292D29] mb-1">
                Nama Jabatan *
              </label>
              <input
                id="pos-title"
                value={posTitle}
                onChange={(e) => {
                  setPosTitle(e.target.value);
                  setPosErrors((prev) => ({ ...prev, title: undefined }));
                }}
                placeholder="Contoh: Koordinator Media"
                className="w-full px-3 py-2 text-sm bg-[#FAF8F3] border border-[#E0D8C8] rounded-md focus:outline-none focus:border-[#174D38]"
              />
              {posErrors.title && <p className="mt-1 text-xs text-[#9E2A2B]">{posErrors.title}</p>}
            </div>
            <div>
              <label htmlFor="pos-dept" className="block text-xs font-medium text-[#292D29] mb-1">
                Divisi *
              </label>
              <select
                id="pos-dept"
                value={posDeptId}
                onChange={(e) => {
                  setPosDeptId(e.target.value);
                  setPosErrors((prev) => ({ ...prev, departmentId: undefined }));
                }}
                className="w-full px-3 py-2 text-sm bg-[#FAF8F3] border border-[#E0D8C8] rounded-md focus:outline-none focus:border-[#174D38]"
              >
                <option value="">— Pilih divisi —</option>
                {departments.map((d) => (
                  <option key={d.id} value={d.id}>
                    {d.name}
                  </option>
                ))}
              </select>
              {posErrors.departmentId && (
                <p className="mt-1 text-xs text-[#9E2A2B]">{posErrors.departmentId}</p>
              )}
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label
                  htmlFor="pos-level"
                  className="block text-xs font-medium text-[#292D29] mb-1"
                >
                  Tingkat
                </label>
                <select
                  id="pos-level"
                  value={posLevel}
                  onChange={(e) => setPosLevel(e.target.value as Position['level'])}
                  className="w-full px-3 py-2 text-sm bg-[#FAF8F3] border border-[#E0D8C8] rounded-md focus:outline-none focus:border-[#174D38]"
                >
                  <option value="core">Pengurus Inti</option>
                  <option value="head">Koordinator Divisi</option>
                  <option value="staff">Anggota Divisi</option>
                </select>
              </div>
              <div>
                <label
                  htmlFor="pos-order"
                  className="block text-xs font-medium text-[#292D29] mb-1"
                >
                  Urutan
                </label>
                <input
                  id="pos-order"
                  type="number"
                  min={1}
                  value={posOrder}
                  onChange={(e) => setPosOrder(Number(e.target.value))}
                  className="w-full px-3 py-2 text-sm bg-[#FAF8F3] border border-[#E0D8C8] rounded-md tabular-nums focus:outline-none focus:border-[#174D38]"
                />
              </div>
            </div>
            <div className="flex justify-end gap-2 pt-2 border-t border-[#E0D8C8]">
              <button
                type="button"
                onClick={() => setPosModal(false)}
                className="px-4 py-2 text-sm font-medium bg-[#F5F1E8] hover:bg-[#EBE5D8] text-[#292D29] rounded-md cursor-pointer"
              >
                Batal
              </button>
              <button
                type="submit"
                disabled={submitting}
                className="px-4 py-2 text-sm font-semibold bg-[#174D38] hover:bg-[#103629] text-white rounded-md disabled:opacity-50 cursor-pointer"
              >
                {editingPos ? 'Simpan Perubahan' : 'Simpan'}
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Member Modal (Create / Edit) */}
      {memberModal && (
        <div
          className="fixed inset-0 z-50 bg-[#103629]/50 flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="member-modal-title"
        >
          <form
            onSubmit={handleSubmitMember}
            noValidate
            className="bg-white border border-[#E0D8C8] rounded-xl w-full max-w-md max-h-[90vh] overflow-y-auto p-6 space-y-4"
          >
            <div className="flex items-center justify-between pb-3 border-b border-[#E0D8C8]">
              <h3 id="member-modal-title" className="text-base font-bold text-[#103629]">
                {editingMember ? 'Ubah Profil Pengurus' : 'Tambah Profil Pengurus'}
              </h3>
              <button
                type="button"
                onClick={() => setMemberModal(false)}
                className="p-1 text-[#565B56] hover:text-[#103629] cursor-pointer"
                aria-label="Tutup dialog pengurus"
              >
                <IconCircleXFilled size={20} />
              </button>
            </div>
            <div>
              <label htmlFor="member-name" className="block text-xs font-medium text-[#292D29] mb-1">
                Nama Pengurus *
              </label>
              <input
                id="member-name"
                value={mName}
                onChange={(e) => {
                  setMName(e.target.value);
                  setMErrors((prev) => ({ ...prev, name: undefined }));
                }}
                placeholder="Nama lengkap atau label contoh"
                className="w-full px-3 py-2 text-sm bg-[#FAF8F3] border border-[#E0D8C8] rounded-md focus:outline-none focus:border-[#174D38]"
              />
              {mErrors.name && <p className="mt-1 text-xs text-[#9E2A2B]">{mErrors.name}</p>}
            </div>
            <div>
              <label
                htmlFor="member-period"
                className="block text-xs font-medium text-[#292D29] mb-1"
              >
                Periode *
              </label>
              <select
                id="member-period"
                value={mPeriodId}
                onChange={(e) => {
                  setMPeriodId(e.target.value);
                  setMErrors((prev) => ({ ...prev, periodId: undefined }));
                }}
                className="w-full px-3 py-2 text-sm bg-[#FAF8F3] border border-[#E0D8C8] rounded-md focus:outline-none focus:border-[#174D38]"
              >
                <option value="">— Pilih periode —</option>
                {periods.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.name}
                  </option>
                ))}
              </select>
              {mErrors.periodId && (
                <p className="mt-1 text-xs text-[#9E2A2B]">{mErrors.periodId}</p>
              )}
            </div>
            <div>
              <label htmlFor="member-dept" className="block text-xs font-medium text-[#292D29] mb-1">
                Divisi *
              </label>
              <select
                id="member-dept"
                value={mDeptId}
                onChange={(e) => {
                  setMDeptId(e.target.value);
                  setMErrors((prev) => ({ ...prev, departmentId: undefined }));
                }}
                className="w-full px-3 py-2 text-sm bg-[#FAF8F3] border border-[#E0D8C8] rounded-md focus:outline-none focus:border-[#174D38]"
              >
                <option value="">— Pilih divisi —</option>
                {departments.map((d) => (
                  <option key={d.id} value={d.id}>
                    {d.name}
                  </option>
                ))}
              </select>
              {mErrors.departmentId && (
                <p className="mt-1 text-xs text-[#9E2A2B]">{mErrors.departmentId}</p>
              )}
            </div>
            <div>
              <label htmlFor="member-pos" className="block text-xs font-medium text-[#292D29] mb-1">
                Jabatan *
              </label>
              <select
                id="member-pos"
                value={mPosId}
                onChange={(e) => {
                  setMPosId(e.target.value);
                  setMErrors((prev) => ({ ...prev, positionId: undefined }));
                }}
                className="w-full px-3 py-2 text-sm bg-[#FAF8F3] border border-[#E0D8C8] rounded-md focus:outline-none focus:border-[#174D38]"
              >
                <option value="">— Pilih jabatan —</option>
                {positions.map((pos) => (
                  <option key={pos.id} value={pos.id}>
                    {pos.title}
                  </option>
                ))}
              </select>
              {mErrors.positionId && (
                <p className="mt-1 text-xs text-[#9E2A2B]">{mErrors.positionId}</p>
              )}
            </div>
            <div>
              <label
                htmlFor="member-photo"
                className="block text-xs font-medium text-[#292D29] mb-1"
              >
                URL Foto (Opsional)
              </label>
              <input
                id="member-photo"
                value={mPhotoURL}
                onChange={(e) => {
                  setMPhotoURL(e.target.value);
                  setMErrors((prev) => ({ ...prev, photoURL: undefined }));
                }}
                placeholder="https://... atau /src/assets/images/..."
                className="w-full px-3 py-2 text-sm bg-[#FAF8F3] border border-[#E0D8C8] rounded-md focus:outline-none focus:border-[#174D38]"
              />
              {mErrors.photoURL && (
                <p className="mt-1 text-xs text-[#9E2A2B]">{mErrors.photoURL}</p>
              )}
            </div>
            <div>
              <label htmlFor="member-bio" className="block text-xs font-medium text-[#292D29] mb-1">
                Biografi Singkat
              </label>
              <textarea
                id="member-bio"
                rows={3}
                value={mBio}
                onChange={(e) => setMBio(e.target.value)}
                placeholder="Ringkasan peran atau bidang khidmat"
                className="w-full px-3 py-2 text-sm bg-[#FAF8F3] border border-[#E0D8C8] rounded-md focus:outline-none focus:border-[#174D38]"
              />
            </div>
            <div className="flex justify-end gap-2 pt-2 border-t border-[#E0D8C8]">
              <button
                type="button"
                onClick={() => setMemberModal(false)}
                className="px-4 py-2 text-sm font-medium bg-[#F5F1E8] hover:bg-[#EBE5D8] text-[#292D29] rounded-md cursor-pointer"
              >
                Batal
              </button>
              <button
                type="submit"
                disabled={submitting}
                className="px-4 py-2 text-sm font-semibold bg-[#174D38] hover:bg-[#103629] text-white rounded-md disabled:opacity-50 cursor-pointer"
              >
                {editingMember ? 'Simpan Perubahan' : 'Simpan'}
              </button>
            </div>
          </form>
        </div>
      )}

      <ConfirmDialog
        open={Boolean(confirmTarget)}
        title={confirmCopy.title}
        description={confirmCopy.description}
        confirmLabel="Hapus"
        destructive
        onCancel={() => setConfirmTarget(null)}
        onConfirm={handleConfirmedDelete}
      />
    </div>
  );
}
