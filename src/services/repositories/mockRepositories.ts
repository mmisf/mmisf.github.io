import { SITE_CONFIG } from '@/src/config/site';
import {
  seedAlbums,
  seedAnnouncements,
  seedApplications,
  seedArticles,
  seedContactMessages,
  seedDepartments,
  seedEvents,
  seedGalleryItems,
  seedMembers,
  seedPeriods,
  seedPositions,
  seedPrograms,
  seedRegistrations,
  seedUsers,
} from '@/src/services/mock/seedData';
import type { IRepositoryBundle } from '@/src/services/repositories/interfaces';
import type {
  Album,
  Announcement,
  Article,
  AuditLogEntry,
  ContactMessage,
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
  SiteSettings,
  RegistrationRequest,
  User,
} from '@/src/types/models';
import { getPageFields } from '@/src/config/pageContent';
import { generateId } from '@/src/utils/format';

/**
 * Implementasi repositori in-memory untuk mode pratinjau pengembangan.
 * Tidak menggunakan localStorage sebagai database permanen dan tidak terhubung ke Firebase.
 */
function delay<T>(value: T, ms = 100): Promise<T> {
  return new Promise((resolve) => setTimeout(() => resolve(value), ms));
}

export function createMockRepositoryBundle(): IRepositoryBundle {
  let articles: Article[] = [...seedArticles];
  let events: Event[] = [...seedEvents];
  let registrations: EventRegistration[] = [...seedRegistrations];
  let albums: Album[] = [...seedAlbums];
  let galleryItems: GalleryItem[] = [...seedGalleryItems];
  let periods: OrganizationPeriod[] = [...seedPeriods];
  let departments: Department[] = [...seedDepartments];
  let positions: Position[] = [...seedPositions];
  let members: OrganizationMember[] = [...seedMembers];
  let applications: MembershipApplication[] = [...seedApplications];
  let announcements: Announcement[] = [...seedAnnouncements];
  const programs: ProgramItem[] = [...seedPrograms];
  let users: User[] = [...seedUsers];
  let homepageContent: HomepageContent | null = null;
  let pageContents: Record<string, Record<string, string>> = {};
  // Contoh permintaan pendaftaran agar alur Super Admin dapat dicoba di mode pratinjau.
  let registrationRequests: RegistrationRequest[] = [
    {
      id: 'previewPendingUid0001',
      uid: 'previewPendingUid0001',
      email: 'calon.pengurus@contoh-lokal.id',
      name: '[Calon Pengurus — Contoh]',
      photoURL: '',
      emailVerified: true,
      createdAt: '2026-12-20T09:30:00.000Z',
    },
  ];
  let contacts: ContactMessage[] = [...seedContactMessages];
  let settings: SiteSettings = {
    organizationName: SITE_CONFIG.name,
    shortName: SITE_CONFIG.shortName,
    location: SITE_CONFIG.locationFull,
    supportingDescription: SITE_CONFIG.heroDescription,
    address: SITE_CONFIG.contactPlaceholders.address,
    email: SITE_CONFIG.contactPlaceholders.email,
    whatsapp: SITE_CONFIG.contactPlaceholders.whatsappLabel,
    instagram: SITE_CONFIG.contactPlaceholders.instagramHandle,
    officeHours: SITE_CONFIG.contactPlaceholders.officeHours,
    registrationOpenGlobally: true,
    showAnnouncementBanner: true,
    updatedAt: '2026-12-20T08:00:00.000Z',
  };
  let auditLogs: AuditLogEntry[] = [];

  return {
    articles: {
      getAll: () => delay([...articles]),
      getBySlug: (slug) => delay(articles.find((a) => a.slug === slug) ?? null),
      create: (input) => {
        const now = new Date().toISOString();
        const item: Article = {
          ...input,
          id: generateId('art'),
          createdAt: now,
          updatedAt: now,
        };
        articles = [item, ...articles];
        return delay(item);
      },
      update: (id, patch) => {
        const now = new Date().toISOString();
        let updated: Article | undefined;
        articles = articles.map((a) => {
          if (a.id !== id) return a;
          updated = { ...a, ...patch, updatedAt: now };
          return updated;
        });
        if (!updated) return Promise.reject(new Error('Artikel tidak ditemukan.'));
        return delay(updated);
      },
      remove: (id) => {
        articles = articles.filter((a) => a.id !== id);
        return delay(undefined);
      },
    },

    events: {
      getAll: () => delay([...events]),
      getBySlug: (slug) => delay(events.find((e) => e.slug === slug) ?? null),
      create: (input) => {
        const item: Event = {
          ...input,
          id: generateId('evt'),
          createdAt: new Date().toISOString(),
        };
        events = [item, ...events];
        return delay(item);
      },
      update: (id, patch) => {
        let updated: Event | undefined;
        events = events.map((e) => {
          if (e.id !== id) return e;
          updated = { ...e, ...patch };
          return updated;
        });
        if (!updated) return Promise.reject(new Error('Kegiatan tidak ditemukan.'));
        return delay(updated);
      },
      remove: (id) => {
        events = events.filter((e) => e.id !== id);
        registrations = registrations.filter((r) => r.eventId !== id);
        return delay(undefined);
      },
      getRegistrations: (eventId) =>
        delay(
          eventId
            ? registrations.filter((r) => r.eventId === eventId)
            : [...registrations]
        ),
      registerParticipant: (input) => {
        const item: EventRegistration = {
          ...input,
          id: generateId('reg'),
          createdAt: new Date().toISOString(),
        };
        registrations = [item, ...registrations];
        return delay(item);
      },
      updateRegistrationStatus: (id, status) => {
        let updated: EventRegistration | undefined;
        registrations = registrations.map((r) => {
          if (r.id !== id) return r;
          updated = { ...r, registrationStatus: status };
          return updated;
        });
        if (!updated) return Promise.reject(new Error('Pendaftaran tidak ditemukan.'));
        return delay(updated);
      },
      removeRegistration: (id) => {
        registrations = registrations.filter((r) => r.id !== id);
        return delay(undefined);
      },
    },

    gallery: {
      getAlbums: () => delay([...albums]),
      createAlbum: (input) => {
        const item: Album = {
          ...input,
          id: generateId('alb'),
          createdAt: new Date().toISOString(),
        };
        albums = [item, ...albums];
        return delay(item);
      },
      updateAlbum: (id, patch) => {
        let updated: Album | undefined;
        albums = albums.map((a) => {
          if (a.id !== id) return a;
          updated = { ...a, ...patch };
          return updated;
        });
        if (!updated) return Promise.reject(new Error('Album tidak ditemukan.'));
        return delay(updated);
      },
      removeAlbum: (id) => {
        albums = albums.filter((a) => a.id !== id);
        galleryItems = galleryItems.filter((g) => g.albumId !== id);
        return delay(undefined);
      },
      getItems: (albumId) =>
        delay(
          albumId
            ? galleryItems.filter((i) => i.albumId === albumId)
            : [...galleryItems]
        ),
      createItem: (input) => {
        const item: GalleryItem = {
          ...input,
          id: generateId('gal'),
          createdAt: new Date().toISOString(),
        };
        galleryItems = [item, ...galleryItems];
        return delay(item);
      },
      updateItem: (id, patch) => {
        let updated: GalleryItem | undefined;
        galleryItems = galleryItems.map((g) => {
          if (g.id !== id) return g;
          updated = { ...g, ...patch };
          return updated;
        });
        if (!updated) return Promise.reject(new Error('Media tidak ditemukan.'));
        return delay(updated);
      },
      removeItem: (id) => {
        galleryItems = galleryItems.filter((g) => g.id !== id);
        return delay(undefined);
      },
    },

    organization: {
      getPeriods: () => delay([...periods]),
      createPeriod: (input) => {
        const item: OrganizationPeriod = { ...input, id: generateId('per') };
        periods = [item, ...periods];
        return delay(item);
      },
      updatePeriod: (id, patch) => {
        let updated: OrganizationPeriod | undefined;
        periods = periods.map((p) => {
          if (p.id !== id) return p;
          updated = { ...p, ...patch };
          return updated;
        });
        if (!updated) return Promise.reject(new Error('Periode tidak ditemukan.'));
        return delay(updated);
      },
      removePeriod: (id) => {
        periods = periods.filter((p) => p.id !== id);
        members = members.filter((m) => m.periodId !== id);
        return delay(undefined);
      },
      getDepartments: () => delay([...departments].sort((a, b) => a.order - b.order)),
      createDepartment: (input) => {
        const item: Department = { ...input, id: generateId('dep') };
        departments = [...departments, item];
        return delay(item);
      },
      updateDepartment: (id, patch) => {
        let updated: Department | undefined;
        departments = departments.map((d) => {
          if (d.id !== id) return d;
          updated = { ...d, ...patch };
          return updated;
        });
        if (!updated) return Promise.reject(new Error('Divisi tidak ditemukan.'));
        return delay(updated);
      },
      removeDepartment: (id) => {
        departments = departments.filter((d) => d.id !== id);
        positions = positions.filter((p) => p.departmentId !== id);
        members = members.filter((m) => m.departmentId !== id);
        return delay(undefined);
      },
      getPositions: () => delay([...positions].sort((a, b) => a.order - b.order)),
      createPosition: (input) => {
        const item: Position = { ...input, id: generateId('pos') };
        positions = [...positions, item];
        return delay(item);
      },
      updatePosition: (id, patch) => {
        let updated: Position | undefined;
        positions = positions.map((p) => {
          if (p.id !== id) return p;
          updated = { ...p, ...patch };
          return updated;
        });
        if (!updated) return Promise.reject(new Error('Jabatan tidak ditemukan.'));
        return delay(updated);
      },
      removePosition: (id) => {
        positions = positions.filter((p) => p.id !== id);
        return delay(undefined);
      },
      getMembers: () => delay([...members]),
      createMember: (input) => {
        const item: OrganizationMember = { ...input, id: generateId('mem') };
        members = [...members, item];
        return delay(item);
      },
      updateMember: (id, patch) => {
        let updated: OrganizationMember | undefined;
        members = members.map((m) => {
          if (m.id !== id) return m;
          updated = { ...m, ...patch };
          return updated;
        });
        if (!updated) return Promise.reject(new Error('Anggota pengurus tidak ditemukan.'));
        return delay(updated);
      },
      removeMember: (id) => {
        members = members.filter((m) => m.id !== id);
        return delay(undefined);
      },
    },

    memberships: {
      getAll: () => delay([...applications]),
      submit: (input) => {
        const item: MembershipApplication = {
          ...input,
          id: generateId('app'),
          status: 'pending',
          adminNotes: '',
          createdAt: new Date().toISOString(),
        };
        applications = [item, ...applications];
        return delay(item);
      },
      updateStatus: (id, status, adminNotes) => {
        let updated: MembershipApplication | undefined;
        applications = applications.map((a) => {
          if (a.id !== id) return a;
          updated = { ...a, status, adminNotes };
          return updated;
        });
        if (!updated) return Promise.reject(new Error('Pengajuan tidak ditemukan.'));
        return delay(updated);
      },
      remove: (id) => {
        applications = applications.filter((a) => a.id !== id);
        return delay(undefined);
      },
    },

    announcements: {
      getAll: () => delay([...announcements]),
      create: (input) => {
        const item: Announcement = { ...input, id: generateId('ann') };
        announcements = [item, ...announcements];
        return delay(item);
      },
      update: (id, patch) => {
        let updated: Announcement | undefined;
        announcements = announcements.map((a) => {
          if (a.id !== id) return a;
          updated = { ...a, ...patch };
          return updated;
        });
        if (!updated) return Promise.reject(new Error('Pengumuman tidak ditemukan.'));
        return delay(updated);
      },
      remove: (id) => {
        announcements = announcements.filter((a) => a.id !== id);
        return delay(undefined);
      },
    },

    programs: {
      getAll: () => delay([...programs]),
    },

    users: {
      getAll: () => delay(users.map((u) => ({ ...u, uid: u.id, status: u.status ?? 'active' }))),
      register: (uid, input) => {
        const cleanUid = uid.trim();
        if (!/^[A-Za-z0-9_-]{6,128}$/.test(cleanUid)) {
          return Promise.reject(new Error('UID Firebase Authentication tidak valid.'));
        }
        if (users.some((u) => u.id === cleanUid)) {
          return Promise.reject(
            new Error('UID ini sudah terdaftar sebagai pengurus. Gunakan menu sunting.')
          );
        }
        const item: User = {
          ...input,
          id: cleanUid,
          uid: cleanUid,
          createdAt: new Date().toISOString(),
        };
        users = [item, ...users];
        registrationRequests = registrationRequests.filter((r) => r.uid !== cleanUid);
        return delay(item);
      },
      update: (id, patch) => {
        const { id: _id, uid: _uid, createdAt: _createdAt, ...rest } = patch;
        let updated: User | undefined;
        users = users.map((u) => {
          if (u.id !== id) return u;
          updated = { ...u, ...rest, updatedAt: new Date().toISOString() };
          return updated;
        });
        if (!updated) return Promise.reject(new Error('Pengguna tidak ditemukan.'));
        return delay(updated);
      },
      updateRole: (id, role) => {
        let updated: User | undefined;
        users = users.map((u) => {
          if (u.id !== id) return u;
          updated = { ...u, role, updatedAt: new Date().toISOString() };
          return updated;
        });
        if (!updated) return Promise.reject(new Error('Pengguna tidak ditemukan.'));
        return delay(updated);
      },
      setStatus: (id, status) => {
        let updated: User | undefined;
        users = users.map((u) => {
          if (u.id !== id) return u;
          updated = { ...u, status, updatedAt: new Date().toISOString() };
          return updated;
        });
        if (!updated) return Promise.reject(new Error('Pengguna tidak ditemukan.'));
        return delay(updated);
      },
      remove: (id) => {
        users = users.filter((u) => u.id !== id);
        return delay(undefined);
      },
      getRegistrationRequests: () => delay([...registrationRequests]),
      dismissRegistrationRequest: (uid) => {
        registrationRequests = registrationRequests.filter((r) => r.uid !== uid);
        return delay(undefined);
      },
    },

    contacts: {
      getAll: () => delay([...contacts]),
      submit: (input) => {
        const item: ContactMessage = {
          ...input,
          id: generateId('msg'),
          createdAt: new Date().toISOString(),
        };
        contacts = [item, ...contacts];
        return delay(item);
      },
    },

    siteContent: {
      getHomepage: () => delay(homepageContent ? { ...homepageContent } : null),
      saveHomepage: (content) => {
        homepageContent = { ...content, updatedAt: new Date().toISOString() };
        return delay({ ...homepageContent });
      },
      getPages: () => delay(JSON.parse(JSON.stringify(pageContents))),
      savePage: (pageId, values) => {
        const payload: Record<string, string> = {};
        for (const f of getPageFields(pageId)) payload[f.key] = values[f.key] ?? '';
        payload.updatedAt = new Date().toISOString();
        pageContents = { ...pageContents, [pageId]: payload };
        return delay({ ...payload });
      },
    },

    settings: {
      get: () => delay({ ...settings }),
      update: (patch) => {
        settings = {
          ...settings,
          ...patch,
          updatedAt: new Date().toISOString(),
        };
        return delay({ ...settings });
      },
    },

    auditLogs: {
      getAll: () => delay([...auditLogs]),
      append: (entry) => {
        const item: AuditLogEntry = {
          ...entry,
          id: generateId('log'),
          createdAt: new Date().toISOString(),
        };
        auditLogs = [item, ...auditLogs];
        return delay(item);
      },
    },
  };
}
