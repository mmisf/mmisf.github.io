import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { useAuth } from '@/src/contexts/AuthContext';
import { getActiveDataSource, getRepositories } from '@/src/services/repositories';
import { setActiveFirebaseRole } from '@/src/services/firebase/repositories';
import type { DataSourceMode } from '@/src/services/firebase/config';
import type {
  Album,
  Announcement,
  Article,
  AuditAction,
  AuditLogEntry,
  ContactMessage,
  DashboardMetrics,
  Department,
  Event,
  EventRegistration,
  GalleryItem,
  HomepageContent,
  MembershipApplication,
  OrganizationMember,
  OrganizationPeriod,
  Position,
  ProgramItem,
  RegistrationRequest,
  SiteSettings,
  User,
  UserRegistrationInput,
  UserRole,
  UserStatus,
} from '@/src/types/models';
import { HOMEPAGE_DOC_ID, mergeHomepageContent } from '@/src/config/homepage';
import { getFirebaseClientConfig, isFirebaseConfigured } from '@/src/services/firebase/config';
import { readSiteContentCache, writeSiteContentCache } from '@/src/services/siteContentCache';
import { isUpcomingEvent } from '@/src/utils/format';

export interface ToastItem {
  id: string;
  type: 'success' | 'error' | 'info';
  message: string;
}

interface DataContextValue {
  loading: boolean;
  error: string | null;
  refresh: () => Promise<void>;

  // Data collections
  articles: Article[];
  events: Event[];
  registrations: EventRegistration[];
  albums: Album[];
  galleryItems: GalleryItem[];
  periods: OrganizationPeriod[];
  departments: Department[];
  positions: Position[];
  members: OrganizationMember[];
  applications: MembershipApplication[];
  announcements: Announcement[];
  programs: ProgramItem[];
  users: User[];
  contacts: ContactMessage[];
  settings: SiteSettings | null;
  /** Isi Beranda (selalu lengkap: data tersimpan digabung dengan isi bawaan). */
  homepageContent: HomepageContent;
  /** Konten tersimpan per halaman (mentah). Pakai usePageContent() untuk nilai siap tampil. */
  pageContents: Record<string, Record<string, unknown>>;
  /**
   * true bila konten publik (pengaturan, Beranda, konten halaman, logo) sudah tersedia —
   * dari cache browser atau Firestore — atau batas waktu tunggu habis.
   */
  siteContentReady: boolean;
  auditLogs: AuditLogEntry[];
  dataSource: DataSourceMode;
  metrics: DashboardMetrics;

  // Auth session (Firebase Auth saat mode firebase aktif; pratinjau lokal saat mode mock)
  currentUser: User | null;
  signInPreview: (role: UserRole) => void;
  signOutPreview: () => void;

  // Toasts
  toasts: ToastItem[];
  notify: (message: string, type?: ToastItem['type']) => void;
  dismissToast: (id: string) => void;

  // Mutations
  createArticle: (input: Omit<Article, 'id' | 'createdAt' | 'updatedAt'>) => Promise<void>;
  updateArticle: (id: string, patch: Partial<Article>) => Promise<void>;
  deleteArticle: (id: string) => Promise<void>;

  createEvent: (input: Omit<Event, 'id' | 'createdAt'>) => Promise<void>;
  updateEvent: (id: string, patch: Partial<Event>) => Promise<void>;
  deleteEvent: (id: string) => Promise<void>;
  registerForEvent: (input: Omit<EventRegistration, 'id' | 'createdAt'>) => Promise<void>;
  updateRegistrationStatus: (
    id: string,
    status: EventRegistration['registrationStatus']
  ) => Promise<void>;
  deleteRegistration: (id: string) => Promise<void>;

  createAlbum: (input: Omit<Album, 'id' | 'createdAt'>) => Promise<void>;
  updateAlbum: (id: string, patch: Partial<Album>) => Promise<void>;
  deleteAlbum: (id: string) => Promise<void>;
  createGalleryItem: (input: Omit<GalleryItem, 'id' | 'createdAt'>) => Promise<void>;
  updateGalleryItem: (id: string, patch: Partial<GalleryItem>) => Promise<void>;
  deleteGalleryItem: (id: string) => Promise<void>;

  createPeriod: (input: Omit<OrganizationPeriod, 'id'>) => Promise<void>;
  updatePeriod: (id: string, patch: Partial<OrganizationPeriod>) => Promise<void>;
  deletePeriod: (id: string) => Promise<void>;
  createDepartment: (input: Omit<Department, 'id'>) => Promise<void>;
  updateDepartment: (id: string, patch: Partial<Department>) => Promise<void>;
  deleteDepartment: (id: string) => Promise<void>;
  createPosition: (input: Omit<Position, 'id'>) => Promise<void>;
  updatePosition: (id: string, patch: Partial<Position>) => Promise<void>;
  deletePosition: (id: string) => Promise<void>;
  createMember: (input: Omit<OrganizationMember, 'id'>) => Promise<void>;
  updateMember: (id: string, patch: Partial<OrganizationMember>) => Promise<void>;
  deleteMember: (id: string) => Promise<void>;

  submitMembership: (
    input: Omit<MembershipApplication, 'id' | 'status' | 'adminNotes' | 'createdAt'>
  ) => Promise<void>;
  updateMembershipStatus: (
    id: string,
    status: MembershipApplication['status'],
    adminNotes: string
  ) => Promise<void>;
  deleteMembership: (id: string) => Promise<void>;

  createAnnouncement: (input: Omit<Announcement, 'id'>) => Promise<void>;
  updateAnnouncement: (id: string, patch: Partial<Announcement>) => Promise<void>;
  deleteAnnouncement: (id: string) => Promise<void>;

  /** Permintaan pendaftaran dari akun yang sudah login tetapi belum terdaftar (khusus Super Admin). */
  registrationRequests: RegistrationRequest[];
  refreshRegistrationRequests: () => Promise<void>;
  registerUser: (uid: string, input: UserRegistrationInput) => Promise<void>;
  dismissRegistrationRequest: (uid: string) => Promise<void>;
  updateUser: (id: string, patch: Partial<User>) => Promise<void>;
  updateUserRole: (id: string, role: UserRole) => Promise<void>;
  setUserStatus: (id: string, status: UserStatus) => Promise<void>;
  deleteUser: (id: string) => Promise<void>;

  submitContactMessage: (input: Omit<ContactMessage, 'id' | 'createdAt'>) => Promise<void>;
  updateSettings: (patch: Partial<SiteSettings>) => Promise<void>;
  saveHomepageContent: (content: Omit<HomepageContent, 'updatedAt'>) => Promise<void>;
  savePageContent: (pageId: string, values: Record<string, string>) => Promise<void>;
}

const DataContext = createContext<DataContextValue | null>(null);

export function DataProvider({ children }: { children: React.ReactNode }) {
  const repos = useMemo(() => getRepositories(), []);
  const dataSource = useMemo(() => getActiveDataSource(), []);
  const {
    currentUser,
    authReady,
    isFirebaseMode,
    signInPreview: authSignInPreview,
    signOut: authSignOut,
  } = useAuth();

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [articles, setArticles] = useState<Article[]>([]);
  const [events, setEvents] = useState<Event[]>([]);
  const [registrations, setRegistrations] = useState<EventRegistration[]>([]);
  const [albums, setAlbums] = useState<Album[]>([]);
  const [galleryItems, setGalleryItems] = useState<GalleryItem[]>([]);
  const [periods, setPeriods] = useState<OrganizationPeriod[]>([]);
  const [departments, setDepartments] = useState<Department[]>([]);
  const [positions, setPositions] = useState<Position[]>([]);
  const [members, setMembers] = useState<OrganizationMember[]>([]);
  const [applications, setApplications] = useState<MembershipApplication[]>([]);
  const [announcements, setAnnouncements] = useState<Announcement[]>([]);
  const [programs, setPrograms] = useState<ProgramItem[]>([]);
  const [users, setUsers] = useState<User[]>([]);
  const [registrationRequests, setRegistrationRequests] = useState<RegistrationRequest[]>([]);
  const [contacts, setContacts] = useState<ContactMessage[]>([]);
  // Cache konten publik di browser: dipakai sebagai isi awal agar refresh langsung
  // menampilkan logo/gambar/teks terbaru tanpa kedipan isi bawaan.
  const cacheScope = useMemo(
    () => `${dataSource}:${isFirebaseConfigured ? getFirebaseClientConfig().projectId : 'local'}`,
    [dataSource]
  );
  const [initialCache] = useState(() => readSiteContentCache(cacheScope));
  const [settings, setSettings] = useState<SiteSettings | null>(initialCache?.settings ?? null);
  const [homepageContent, setHomepageContent] = useState<HomepageContent>(() =>
    mergeHomepageContent(initialCache?.homepage)
  );
  const [pageContents, setPageContents] = useState<Record<string, Record<string, unknown>>>(
    () => initialCache?.pages ?? {}
  );
  const [siteContentReady, setSiteContentReady] = useState<boolean>(Boolean(initialCache));
  const [siteContentFresh, setSiteContentFresh] = useState(false);
  const [auditLogs, setAuditLogs] = useState<AuditLogEntry[]>([]);
  const [toasts, setToasts] = useState<ToastItem[]>([]);

  const dismissToast = useCallback((id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const notify = useCallback(
    (message: string, type: ToastItem['type'] = 'success') => {
      const id = `toast-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
      setToasts((prev) => [...prev, { id, type, message }]);
      setTimeout(() => dismissToast(id), 4000);
    },
    [dismissToast]
  );

  const isSuperAdminRole = useMemo(
    () => !isFirebaseMode || currentUser?.role === 'super_admin',
    [isFirebaseMode, currentUser]
  );

  const isAdminRole = useMemo(
    () =>
      !isFirebaseMode ||
      currentUser?.role === 'super_admin' ||
      currentUser?.role === 'administrator',
    [isFirebaseMode, currentUser]
  );

  const isEventManagerRole = useMemo(
    () => isAdminRole || currentUser?.role === 'event_manager',
    [isAdminRole, currentUser]
  );

  const appendAudit = useCallback(
    async (action: AuditAction, resource: string, resourceId: string, summary: string) => {
      if (!currentUser) return;
      try {
        await repos.auditLogs.append({
          actorId: currentUser.id,
          actorName: currentUser.name,
          actorRole: currentUser.role,
          action,
          resource,
          resourceId,
          summary,
        });
        if (isAdminRole) {
          setAuditLogs(await repos.auditLogs.getAll());
        }
      } catch {
        // Jangan gagalkan operasi utama hanya karena log audit gagal dicatat.
      }
    },
    [currentUser, repos, isAdminRole]
  );

  const loadAll = useCallback(async () => {
    try {
      setError(null);
      setActiveFirebaseRole(isFirebaseMode ? (currentUser?.role ?? null) : null);

      const [
        nextArticles,
        nextEvents,
        nextAlbums,
        nextGallery,
        nextPeriods,
        nextDepts,
        nextPositions,
        nextMembers,
        nextAnnouncements,
        nextPrograms,
        nextSettings,
      ] = await Promise.all([
        repos.articles.getAll(),
        repos.events.getAll(),
        repos.gallery.getAlbums(),
        repos.gallery.getItems(),
        repos.organization.getPeriods(),
        repos.organization.getDepartments(),
        repos.organization.getPositions(),
        repos.organization.getMembers(),
        repos.announcements.getAll(),
        repos.programs.getAll(),
        repos.settings.get(),
      ]);


      setArticles(nextArticles);
      setEvents(nextEvents);
      setAlbums(nextAlbums);
      setGalleryItems(nextGallery);
      setPeriods(nextPeriods);
      setDepartments(nextDepts);
      setPositions(nextPositions);
      setMembers(nextMembers);
      setAnnouncements(nextAnnouncements);
      setPrograms(nextPrograms);
      setSettings(nextSettings);

      if (isEventManagerRole) {
        setRegistrations(await repos.events.getRegistrations());
      } else {
        setRegistrations([]);
      }

      if (isAdminRole) {
        const [nextApps, nextUsers, nextContacts, nextAuditLogs] = await Promise.all([
          repos.memberships.getAll(),
          repos.users.getAll(),
          repos.contacts.getAll(),
          repos.auditLogs.getAll(),
        ]);
        setApplications(nextApps);
        setUsers(nextUsers);
        setContacts(nextContacts);
        setAuditLogs(nextAuditLogs);
        // Daftar permintaan pendaftaran hanya boleh dibaca Super Admin (firestore.rules).
        if (isSuperAdminRole) {
          try {
            setRegistrationRequests(await repos.users.getRegistrationRequests());
          } catch {
            setRegistrationRequests([]);
          }
        } else {
          setRegistrationRequests([]);
        }
      } else {
        setApplications([]);
        setUsers([]);
        setRegistrationRequests([]);
        setContacts([]);
        setAuditLogs([]);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Gagal memuat data.');
    } finally {
      setLoading(false);
    }
  }, [repos, isFirebaseMode, currentUser, isAdminRole, isEventManagerRole, isSuperAdminRole]);

  useEffect(() => {
    if (!authReady) return;
    void loadAll();
  }, [authReady, loadAll]);

  // Konten publik (pengaturan, Beranda, konten halaman, logo) dimuat SENDIRI dan PALING AWAL:
  // tidak menunggu login maupun data lain, sehingga satu koleksi yang gagal dimuat tidak
  // membuat logo/gambar kembali ke bawaan. Dicoba ulang otomatis bila gagal.
  useEffect(() => {
    let cancelled = false;
    const timers: ReturnType<typeof setTimeout>[] = [];
    // Jangan menunggu selamanya: setelah 4 detik tampilkan apa yang ada (cache/bawaan).
    timers.push(setTimeout(() => !cancelled && setSiteContentReady(true), 4000));

    const attempt = async (n: number) => {
      const [s, h, p] = await Promise.allSettled([
        repos.settings.get(),
        repos.siteContent.getHomepage(),
        repos.siteContent.getPages(),
      ]);
      if (cancelled) return;
      if (s.status === 'fulfilled') setSettings(s.value);
      if (h.status === 'fulfilled') setHomepageContent(mergeHomepageContent(h.value));
      if (p.status === 'fulfilled') setPageContents(p.value);
      const allOk = s.status === 'fulfilled' && h.status === 'fulfilled' && p.status === 'fulfilled';
      if (allOk) {
        setSiteContentFresh(true);
        setSiteContentReady(true);
        return;
      }
      if (n < 3) {
        timers.push(setTimeout(() => void attempt(n + 1), n === 1 ? 1500 : 4000));
      } else {
        setSiteContentReady(true);
        console.warn('[konten] Gagal memuat sebagian konten situs dari Firestore; memakai cache/bawaan.', { s, h, p });
      }
    };
    void attempt(1);
    return () => {
      cancelled = true;
      timers.forEach(clearTimeout);
    };
  }, [repos]);

  // Simpan salinan terbaru ke cache browser setelah data segar didapat atau disimpan.
  useEffect(() => {
    if (!siteContentFresh) return;
    writeSiteContentCache(cacheScope, { settings, homepage: homepageContent, pages: pageContents });
  }, [siteContentFresh, cacheScope, settings, homepageContent, pageContents]);

  const signInPreview = useCallback(
    (role: UserRole) => {
      authSignInPreview(role, users);
      notify('Masuk ke mode pratinjau dashboard pengurus.', 'info');
    },
    [authSignInPreview, users, notify]
  );

  const signOutPreview = useCallback(() => {
    void authSignOut().then(() => {
      notify(
        isFirebaseMode
          ? 'Berhasil keluar dari akun pengurus.'
          : 'Keluar dari sesi pratinjau dashboard.',
        'info'
      );
    });
  }, [authSignOut, isFirebaseMode, notify]);

  const metrics: DashboardMetrics = useMemo(
    () => ({
      totalArticles: articles.length,
      publishedArticles: articles.filter((a) => a.status === 'published').length,
      totalEvents: events.length,
      upcomingEvents: events.filter((e) => isUpcomingEvent(e.startDate, e.endDate)).length,
      totalRegistrations: registrations.length,
      galleryAlbums: albums.length,
      pendingApplications: applications.filter((a) => a.status === 'pending').length,
    }),
    [articles, events, registrations, albums, applications]
  );

  const value: DataContextValue = useMemo(
    () => ({
      loading,
      error,
      refresh: loadAll,
      articles,
      events,
      registrations,
      albums,
      galleryItems,
      periods,
      departments,
      positions,
      members,
      applications,
      announcements,
      programs,
      users,
      contacts,
      settings,
      homepageContent,
      pageContents,
      siteContentReady,
      auditLogs,
      dataSource,
      metrics,
      currentUser,
      signInPreview,
      signOutPreview,
      toasts,
      notify,
      dismissToast,

      createArticle: async (input) => {
        const created = await repos.articles.create(input);
        setArticles(await repos.articles.getAll());
        void appendAudit('create', 'articles', created.id, `Membuat artikel "${created.title}"`);
        notify(
          isFirebaseMode
            ? 'Artikel berhasil disimpan.'
            : 'Artikel berhasil ditambahkan (mode pratinjau).'
        );
      },
      updateArticle: async (id, patch) => {
        const updated = await repos.articles.update(id, patch);
        setArticles(await repos.articles.getAll());
        void appendAudit('update', 'articles', id, `Memperbarui artikel "${updated.title}"`);
        notify('Perubahan artikel berhasil disimpan.');
      },
      deleteArticle: async (id) => {
        await repos.articles.remove(id);
        setArticles(await repos.articles.getAll());
        void appendAudit('delete', 'articles', id, `Menghapus artikel (${id})`);
        notify('Artikel berhasil dihapus.');
      },

      createEvent: async (input) => {
        await repos.events.create(input);
        setEvents(await repos.events.getAll());
        notify('Kegiatan baru berhasil ditambahkan.');
      },
      updateEvent: async (id, patch) => {
        await repos.events.update(id, patch);
        setEvents(await repos.events.getAll());
        notify('Data kegiatan berhasil diperbarui.');
      },
      deleteEvent: async (id) => {
        await repos.events.remove(id);
        setEvents(await repos.events.getAll());
        if (isEventManagerRole) {
          setRegistrations(await repos.events.getRegistrations());
        }
        notify('Kegiatan berhasil dihapus.');
      },
      registerForEvent: async (input) => {
        await repos.events.registerParticipant(input);
        if (isEventManagerRole) {
          setRegistrations(await repos.events.getRegistrations());
        }
        notify(
          isFirebaseMode
            ? 'Pendaftaran kegiatan berhasil dikirim.'
            : 'Pendaftaran kegiatan berhasil dicatat (mode pratinjau).'
        );
      },
      updateRegistrationStatus: async (id, status) => {
        await repos.events.updateRegistrationStatus(id, status);
        setRegistrations(await repos.events.getRegistrations());
        notify('Status peserta berhasil diperbarui.');
      },
      deleteRegistration: async (id) => {
        await repos.events.removeRegistration(id);
        setRegistrations(await repos.events.getRegistrations());
        notify('Data pendaftaran berhasil dihapus.');
      },

      createAlbum: async (input) => {
        await repos.gallery.createAlbum(input);
        setAlbums(await repos.gallery.getAlbums());
        notify('Album baru berhasil dibuat.');
      },
      updateAlbum: async (id, patch) => {
        await repos.gallery.updateAlbum(id, patch);
        setAlbums(await repos.gallery.getAlbums());
        notify('Album berhasil diperbarui.');
      },
      deleteAlbum: async (id) => {
        await repos.gallery.removeAlbum(id);
        setAlbums(await repos.gallery.getAlbums());
        setGalleryItems(await repos.gallery.getItems());
        notify('Album dan isinya berhasil dihapus.');
      },
      createGalleryItem: async (input) => {
        await repos.gallery.createItem(input);
        setGalleryItems(await repos.gallery.getItems());
        notify('Media berhasil ditambahkan ke album.');
      },
      updateGalleryItem: async (id, patch) => {
        await repos.gallery.updateItem(id, patch);
        setGalleryItems(await repos.gallery.getItems());
        notify('Data media berhasil diperbarui.');
      },
      deleteGalleryItem: async (id) => {
        await repos.gallery.removeItem(id);
        setGalleryItems(await repos.gallery.getItems());
        notify('Media berhasil dihapus.');
      },

      createPeriod: async (input) => {
        await repos.organization.createPeriod(input);
        setPeriods(await repos.organization.getPeriods());
        notify('Periode kepengurusan berhasil ditambahkan.');
      },
      updatePeriod: async (id, patch) => {
        await repos.organization.updatePeriod(id, patch);
        setPeriods(await repos.organization.getPeriods());
        notify('Periode kepengurusan berhasil diperbarui.');
      },
      deletePeriod: async (id) => {
        await repos.organization.removePeriod(id);
        setPeriods(await repos.organization.getPeriods());
        setMembers(await repos.organization.getMembers());
        notify('Periode kepengurusan berhasil dihapus.');
      },
      createDepartment: async (input) => {
        await repos.organization.createDepartment(input);
        setDepartments(await repos.organization.getDepartments());
        notify('Divisi berhasil ditambahkan.');
      },
      updateDepartment: async (id, patch) => {
        await repos.organization.updateDepartment(id, patch);
        setDepartments(await repos.organization.getDepartments());
        notify('Divisi berhasil diperbarui.');
      },
      deleteDepartment: async (id) => {
        await repos.organization.removeDepartment(id);
        setDepartments(await repos.organization.getDepartments());
        setPositions(await repos.organization.getPositions());
        setMembers(await repos.organization.getMembers());
        notify('Divisi berhasil dihapus.');
      },
      createPosition: async (input) => {
        await repos.organization.createPosition(input);
        setPositions(await repos.organization.getPositions());
        notify('Jabatan berhasil ditambahkan.');
      },
      updatePosition: async (id, patch) => {
        await repos.organization.updatePosition(id, patch);
        setPositions(await repos.organization.getPositions());
        notify('Jabatan berhasil diperbarui.');
      },
      deletePosition: async (id) => {
        await repos.organization.removePosition(id);
        setPositions(await repos.organization.getPositions());
        notify('Jabatan berhasil dihapus.');
      },
      createMember: async (input) => {
        await repos.organization.createMember(input);
        setMembers(await repos.organization.getMembers());
        notify('Pengurus berhasil ditambahkan.');
      },
      updateMember: async (id, patch) => {
        await repos.organization.updateMember(id, patch);
        setMembers(await repos.organization.getMembers());
        notify('Profil pengurus berhasil diperbarui.');
      },
      deleteMember: async (id) => {
        await repos.organization.removeMember(id);
        setMembers(await repos.organization.getMembers());
        notify('Profil pengurus berhasil dihapus.');
      },

      submitMembership: async (input) => {
        await repos.memberships.submit(input);
        if (isAdminRole) {
          setApplications(await repos.memberships.getAll());
        }
        notify('Pengajuan minat keanggotaan diterima untuk ditinjau pengurus.');
      },
      updateMembershipStatus: async (id, status, adminNotes) => {
        await repos.memberships.updateStatus(id, status, adminNotes);
        setApplications(await repos.memberships.getAll());
        notify('Status pengajuan anggota berhasil diperbarui.');
      },
      deleteMembership: async (id) => {
        await repos.memberships.remove(id);
        setApplications(await repos.memberships.getAll());
        notify('Data pengajuan berhasil dihapus.');
      },

      createAnnouncement: async (input) => {
        await repos.announcements.create(input);
        setAnnouncements(await repos.announcements.getAll());
        notify('Pengumuman berhasil ditambahkan.');
      },
      updateAnnouncement: async (id, patch) => {
        await repos.announcements.update(id, patch);
        setAnnouncements(await repos.announcements.getAll());
        notify('Pengumuman berhasil diperbarui.');
      },
      deleteAnnouncement: async (id) => {
        await repos.announcements.remove(id);
        setAnnouncements(await repos.announcements.getAll());
        notify('Pengumuman berhasil dihapus.');
      },

      registrationRequests,
      refreshRegistrationRequests: async () => {
        if (!isSuperAdminRole) return;
        setRegistrationRequests(await repos.users.getRegistrationRequests());
      },
      registerUser: async (uid, input) => {
        const created = await repos.users.register(uid, input);
        setUsers(await repos.users.getAll());
        setRegistrationRequests(await repos.users.getRegistrationRequests());
        await appendAudit(
          'create',
          'users',
          created.id,
          `Mendaftarkan UID ${created.id} (${created.email}) sebagai ${created.role}.`
        );
        notify('Akun berhasil didaftarkan sebagai pengurus.');
      },
      dismissRegistrationRequest: async (uid) => {
        await repos.users.dismissRegistrationRequest(uid);
        setRegistrationRequests(await repos.users.getRegistrationRequests());
        notify('Permintaan pendaftaran dihapus.', 'info');
      },
      updateUser: async (id, patch) => {
        if (currentUser && id === currentUser.id && (patch.role || patch.status)) {
          const selfDemote =
            (patch.role && patch.role !== currentUser.role) ||
            (patch.status && patch.status !== 'active');
          if (selfDemote) {
            throw new Error('Anda tidak dapat mengubah peran atau menonaktifkan akun Anda sendiri.');
          }
        }
        await repos.users.update(id, patch);
        setUsers(await repos.users.getAll());
        await appendAudit('update', 'users', id, 'Memperbarui profil pengurus.');
        notify('Data pengguna berhasil diperbarui.');
      },
      updateUserRole: async (id, role) => {
        if (currentUser && id === currentUser.id) {
          throw new Error('Anda tidak dapat mengubah peran akun Anda sendiri.');
        }
        await repos.users.updateRole(id, role);
        setUsers(await repos.users.getAll());
        await appendAudit('role_change', 'users', id, `Mengubah peran menjadi ${role}.`);
        notify(
          isFirebaseMode
            ? 'Peran pengguna berhasil diperbarui.'
            : 'Peran pengguna berhasil diperbarui (pratinjau RBAC).'
        );
      },
      setUserStatus: async (id, status) => {
        if (currentUser && id === currentUser.id) {
          throw new Error('Anda tidak dapat menonaktifkan akun Anda sendiri.');
        }
        await repos.users.setStatus(id, status);
        setUsers(await repos.users.getAll());
        await appendAudit(
          'status_change',
          'users',
          id,
          status === 'active' ? 'Mengaktifkan akun pengurus.' : 'Menonaktifkan akun pengurus.'
        );
        notify(status === 'active' ? 'Akun pengurus diaktifkan.' : 'Akun pengurus dinonaktifkan.');
      },
      deleteUser: async (id) => {
        await repos.users.remove(id);
        setUsers(await repos.users.getAll());
        notify(
          isFirebaseMode
            ? 'Data pengguna berhasil dihapus.'
            : 'Pengguna pratinjau berhasil dihapus.'
        );
      },

      submitContactMessage: async (input) => {
        await repos.contacts.submit(input);
        if (isAdminRole) {
          setContacts(await repos.contacts.getAll());
        }
        notify(
          isFirebaseMode
            ? 'Pesan Anda berhasil dikirim.'
            : 'Pesan Anda telah dicatat dalam mode pratinjau.'
        );
      },
      saveHomepageContent: async (content) => {
        if (isFirebaseMode && currentUser?.role !== 'super_admin') {
          throw new Error('Hanya Super Admin yang dapat mengubah tampilan Beranda.');
        }
        const saved = await repos.siteContent.saveHomepage(content);
        setHomepageContent(mergeHomepageContent(saved));
        setSiteContentFresh(true);
        await appendAudit('settings_update', 'siteContent', HOMEPAGE_DOC_ID, 'Memperbarui tampilan Beranda.');
        notify(
          isFirebaseMode
            ? 'Tampilan Beranda berhasil disimpan.'
            : 'Tampilan Beranda disimpan (mode pratinjau).'
        );
      },
      savePageContent: async (pageId, values) => {
        if (isFirebaseMode && currentUser?.role !== 'super_admin') {
          throw new Error('Hanya Super Admin yang dapat mengubah konten halaman.');
        }
        const saved = await repos.siteContent.savePage(pageId, values);
        setPageContents((prev) => ({ ...prev, [pageId]: saved }));
        setSiteContentFresh(true);
        await appendAudit('settings_update', 'siteContent', pageId, `Memperbarui konten halaman ${pageId}.`);
        notify(isFirebaseMode ? 'Konten halaman berhasil disimpan.' : 'Konten halaman disimpan (mode pratinjau).');
      },
      updateSettings: async (patch) => {
        const next = await repos.settings.update(patch);
        setSettings(next);
        setSiteContentFresh(true);
        notify(
          isFirebaseMode
            ? 'Pengaturan umum berhasil disimpan.'
            : 'Pengaturan umum berhasil disimpan (mode pratinjau).'
        );
      },
    }),
    [
      loading,
      error,
      loadAll,
      articles,
      events,
      registrations,
      albums,
      galleryItems,
      periods,
      departments,
      positions,
      members,
      applications,
      announcements,
      programs,
      users,
      registrationRequests,
      contacts,
      settings,
      homepageContent,
      pageContents,
      siteContentReady,
      auditLogs,
      dataSource,
      isFirebaseMode,
      isSuperAdminRole,
      isAdminRole,
      isEventManagerRole,
      appendAudit,
      metrics,
      currentUser,
      signInPreview,
      signOutPreview,
      toasts,
      notify,
      dismissToast,
      repos,
    ]
  );

  return <DataContext.Provider value={value}>{children}</DataContext.Provider>;
}

/** Seperti useDataStore(), tetapi mengembalikan null bila dipakai di luar DataProvider. */
export function useDataStoreOptional(): DataContextValue | null {
  return useContext(DataContext);
}

export function useDataStore(): DataContextValue {
  const ctx = useContext(DataContext);
  if (!ctx) throw new Error('useDataStore harus digunakan di dalam DataProvider.');
  return ctx;
}
