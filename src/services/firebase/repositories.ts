import { doc, getDoc, orderBy, where, writeBatch } from 'firebase/firestore';
import { HOMEPAGE_DOC_ID } from '@/src/config/homepage';
import { getPageFields } from '@/src/config/pageContent';
import { SITE_CONFIG } from '@/src/config/site';
import { getFirebaseServices } from '@/src/services/firebase/app';
import {
  FIRESTORE_COLLECTIONS,
  getMissingFirebaseEnvKeys,
  isFirebaseConfigured,
} from '@/src/services/firebase/config';
import {
  createCollectionDoc,
  deleteDocumentById,
  getDocumentById,
  handleFirestoreError,
  listCollectionDocs,
  OperationType,
  recordAuditLog,
  setDocumentById,
  stripUndefined,
  updateDocumentById,
} from '@/src/services/firebase/firestoreService';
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
  RegistrationRequest,
  SiteSettings,
  User,
  UserRole,
} from '@/src/types/models';

const SITE_SETTINGS_DOC_ID = 'general';

let activeFirebaseRole: UserRole | null = null;

/**
 * Menyinkronkan peran pengguna Firebase yang terverifikasi agar kueri
 * koleksi berbatas status (`published` vs draf) selalu selaras dengan `firestore.rules`.
 */
export function setActiveFirebaseRole(role: UserRole | null): void {
  activeFirebaseRole = role;
}

function isActiveRoleIn(allowed: UserRole[]): boolean {
  return hasAuthenticatedSession() && activeFirebaseRole !== null && allowed.includes(activeFirebaseRole);
}

function defaultSiteSettings(): SiteSettings {
  return {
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
    updatedAt: new Date().toISOString(),
  };
}

function hasAuthenticatedSession(): boolean {
  try {
    return Boolean(getFirebaseServices().auth.currentUser);
  } catch {
    return false;
  }
}

function sortByDateDesc<T>(items: T[], getDate: (item: T) => string | null | undefined): T[] {
  return [...items].sort((a, b) => {
    const da = getDate(a) ?? '';
    const db = getDate(b) ?? '';
    return db.localeCompare(da);
  });
}

/**
 * Implementasi lengkap repositori Cloud Firestore untuk Shihabul Fatta.
 * Kueri koleksi publik secara otomatis memfilter `status == 'published'`
 * kecuali sesi pengurus aktif memang memiliki peran pembacaan draf sesuai `firestore.rules`.
 */
export function createFirebaseRepositoryBundle(): IRepositoryBundle {
  if (!isFirebaseConfigured) {
    const missing = getMissingFirebaseEnvKeys().join(', ');
    throw new Error(
      `Firebase belum dikonfigurasi. Lengkapi konfigurasi berikut: ${missing}.`
    );
  }

  return {
    articles: {
      getAll: async () => {
        const canReadDrafts = isActiveRoleIn(['super_admin', 'administrator', 'editor']);
        const items = await listCollectionDocs<Article>(
          FIRESTORE_COLLECTIONS.articles,
          canReadDrafts ? [] : [where('status', '==', 'published')]
        );
        return sortByDateDesc(items, (a) => a.createdAt);
      },
      getBySlug: async (slug) => {
        const canReadDrafts = isActiveRoleIn(['super_admin', 'administrator', 'editor']);
        const items = await listCollectionDocs<Article>(
          FIRESTORE_COLLECTIONS.articles,
          canReadDrafts
            ? [where('slug', '==', slug)]
            : [where('slug', '==', slug), where('status', '==', 'published')],
          1
        );
        return items[0] ?? null;
      },
      create: (input) => {
        const now = new Date().toISOString();
        const uid = getFirebaseServices().auth.currentUser?.uid;
        return createCollectionDoc<Article>(FIRESTORE_COLLECTIONS.articles, {
          ...input,
          authorId: uid ?? input.authorId,
          createdAt: now,
          updatedAt: now,
        });
      },
      update: (id, patch) =>
        updateDocumentById<Article>(FIRESTORE_COLLECTIONS.articles, id, {
          ...patch,
          updatedAt: new Date().toISOString(),
        }),
      remove: (id) => deleteDocumentById(FIRESTORE_COLLECTIONS.articles, id),
    },

    events: {
      getAll: async () => {
        const canReadDrafts = isActiveRoleIn(['super_admin', 'administrator', 'event_manager']);
        const items = await listCollectionDocs<Event>(
          FIRESTORE_COLLECTIONS.events,
          canReadDrafts ? [] : [where('status', '==', 'published')]
        );
        return sortByDateDesc(items, (e) => e.startDate);
      },
      getBySlug: async (slug) => {
        const canReadDrafts = isActiveRoleIn(['super_admin', 'administrator', 'event_manager']);
        const items = await listCollectionDocs<Event>(
          FIRESTORE_COLLECTIONS.events,
          canReadDrafts
            ? [where('slug', '==', slug)]
            : [where('slug', '==', slug), where('status', '==', 'published')],
          1
        );
        return items[0] ?? null;
      },
      create: (input) =>
        createCollectionDoc<Event>(FIRESTORE_COLLECTIONS.events, {
          ...input,
          createdAt: new Date().toISOString(),
        }),
      update: (id, patch) => updateDocumentById<Event>(FIRESTORE_COLLECTIONS.events, id, patch),
      remove: (id) => deleteDocumentById(FIRESTORE_COLLECTIONS.events, id),
      getRegistrations: async (eventId) => {
        const items = await listCollectionDocs<EventRegistration>(
          FIRESTORE_COLLECTIONS.eventRegistrations,
          eventId ? [where('eventId', '==', eventId)] : []
        );
        return sortByDateDesc(items, (r) => r.createdAt);
      },
      registerParticipant: (input) => {
        const canSetStatus = isActiveRoleIn(['super_admin', 'administrator', 'event_manager']);
        return createCollectionDoc<EventRegistration>(FIRESTORE_COLLECTIONS.eventRegistrations, {
          ...input,
          registrationStatus: canSetStatus ? input.registrationStatus : 'pending',
          createdAt: new Date().toISOString(),
        });
      },
      updateRegistrationStatus: (id, status) =>
        updateDocumentById<EventRegistration>(FIRESTORE_COLLECTIONS.eventRegistrations, id, {
          registrationStatus: status,
        }),
      removeRegistration: (id) =>
        deleteDocumentById(FIRESTORE_COLLECTIONS.eventRegistrations, id),
    },

    gallery: {
      getAlbums: async () => {
        const items = await listCollectionDocs<Album>(FIRESTORE_COLLECTIONS.albums);
        return sortByDateDesc(items, (a) => a.createdAt);
      },
      createAlbum: (input) =>
        createCollectionDoc<Album>(FIRESTORE_COLLECTIONS.albums, {
          ...input,
          createdAt: new Date().toISOString(),
        }),
      updateAlbum: (id, patch) =>
        updateDocumentById<Album>(FIRESTORE_COLLECTIONS.albums, id, patch),
      removeAlbum: (id) => deleteDocumentById(FIRESTORE_COLLECTIONS.albums, id),
      getItems: async (albumId) => {
        const items = await listCollectionDocs<GalleryItem>(
          FIRESTORE_COLLECTIONS.galleryItems,
          albumId ? [where('albumId', '==', albumId)] : []
        );
        return sortByDateDesc(items, (g) => g.createdAt);
      },
      createItem: (input) =>
        createCollectionDoc<GalleryItem>(FIRESTORE_COLLECTIONS.galleryItems, {
          ...input,
          createdAt: new Date().toISOString(),
        }),
      updateItem: (id, patch) =>
        updateDocumentById<GalleryItem>(FIRESTORE_COLLECTIONS.galleryItems, id, patch),
      removeItem: (id) => deleteDocumentById(FIRESTORE_COLLECTIONS.galleryItems, id),
    },

    organization: {
      getPeriods: () =>
        listCollectionDocs<OrganizationPeriod>(FIRESTORE_COLLECTIONS.organizationPeriods, [
          orderBy('startYear', 'desc'),
        ]),
      createPeriod: (input) =>
        createCollectionDoc<OrganizationPeriod>(
          FIRESTORE_COLLECTIONS.organizationPeriods,
          input
        ),
      updatePeriod: (id, patch) =>
        updateDocumentById<OrganizationPeriod>(
          FIRESTORE_COLLECTIONS.organizationPeriods,
          id,
          patch
        ),
      removePeriod: (id) =>
        deleteDocumentById(FIRESTORE_COLLECTIONS.organizationPeriods, id),
      getDepartments: () =>
        listCollectionDocs<Department>(FIRESTORE_COLLECTIONS.departments, [
          orderBy('order', 'asc'),
        ]),
      createDepartment: (input) =>
        createCollectionDoc<Department>(FIRESTORE_COLLECTIONS.departments, input),
      updateDepartment: (id, patch) =>
        updateDocumentById<Department>(FIRESTORE_COLLECTIONS.departments, id, patch),
      removeDepartment: (id) => deleteDocumentById(FIRESTORE_COLLECTIONS.departments, id),
      getPositions: () =>
        listCollectionDocs<Position>(FIRESTORE_COLLECTIONS.positions, [
          orderBy('order', 'asc'),
        ]),
      createPosition: (input) =>
        createCollectionDoc<Position>(FIRESTORE_COLLECTIONS.positions, input),
      updatePosition: (id, patch) =>
        updateDocumentById<Position>(FIRESTORE_COLLECTIONS.positions, id, patch),
      removePosition: (id) => deleteDocumentById(FIRESTORE_COLLECTIONS.positions, id),
      getMembers: () =>
        listCollectionDocs<OrganizationMember>(FIRESTORE_COLLECTIONS.organizationMembers),
      createMember: (input) =>
        createCollectionDoc<OrganizationMember>(
          FIRESTORE_COLLECTIONS.organizationMembers,
          input
        ),
      updateMember: (id, patch) =>
        updateDocumentById<OrganizationMember>(
          FIRESTORE_COLLECTIONS.organizationMembers,
          id,
          patch
        ),
      removeMember: (id) =>
        deleteDocumentById(FIRESTORE_COLLECTIONS.organizationMembers, id),
    },

    memberships: {
      getAll: async () => {
        const items = await listCollectionDocs<MembershipApplication>(
          FIRESTORE_COLLECTIONS.membershipApplications
        );
        return sortByDateDesc(items, (m) => m.createdAt);
      },
      submit: (input) =>
        createCollectionDoc<MembershipApplication>(
          FIRESTORE_COLLECTIONS.membershipApplications,
          {
            ...input,
            status: 'pending',
            adminNotes: '',
            createdAt: new Date().toISOString(),
          }
        ),
      updateStatus: (id, status, adminNotes) =>
        updateDocumentById<MembershipApplication>(
          FIRESTORE_COLLECTIONS.membershipApplications,
          id,
          { status, adminNotes }
        ),
      remove: (id) =>
        deleteDocumentById(FIRESTORE_COLLECTIONS.membershipApplications, id),
    },

    announcements: {
      getAll: () => {
        const canReadDrafts = isActiveRoleIn(['super_admin', 'administrator']);
        return listCollectionDocs<Announcement>(
          FIRESTORE_COLLECTIONS.announcements,
          canReadDrafts ? [] : [where('status', '==', 'published')]
        );
      },
      create: (input) =>
        createCollectionDoc<Announcement>(FIRESTORE_COLLECTIONS.announcements, input),
      update: (id, patch) =>
        updateDocumentById<Announcement>(FIRESTORE_COLLECTIONS.announcements, id, patch),
      remove: (id) => deleteDocumentById(FIRESTORE_COLLECTIONS.announcements, id),
    },

    programs: {
      getAll: () => listCollectionDocs<ProgramItem>(FIRESTORE_COLLECTIONS.programs),
    },

    users: {
      getAll: async () => {
        const items = await listCollectionDocs<User>(FIRESTORE_COLLECTIONS.users);
        // Normalisasi: ID dokumen adalah UID; profil lama tanpa status dianggap aktif.
        return items.map((u) => ({ ...u, uid: u.id, status: u.status ?? 'active' }));
      },
      register: async (uid, input) => {
        const cleanUid = uid.trim();
        if (!/^[A-Za-z0-9_-]{6,128}$/.test(cleanUid)) {
          throw new Error('UID Firebase Authentication tidak valid.');
        }
        const { db } = getFirebaseServices();
        const userRef = doc(db, FIRESTORE_COLLECTIONS.users, cleanUid);
        const existing = await getDoc(userRef).catch((error) =>
          handleFirestoreError(error, OperationType.GET, `${FIRESTORE_COLLECTIONS.users}/${cleanUid}`)
        );
        if (existing.exists()) {
          throw new Error('UID ini sudah terdaftar sebagai pengurus. Gunakan menu sunting.');
        }
        const profile: Omit<User, 'id'> = {
          uid: cleanUid,
          name: input.name,
          email: input.email,
          role: input.role,
          status: input.status,
          photoURL: input.photoURL,
          createdAt: new Date().toISOString(),
        };
        const batch = writeBatch(db);
        batch.set(userRef, stripUndefined(profile as Record<string, unknown>));
        batch.delete(doc(db, FIRESTORE_COLLECTIONS.registrationRequests, cleanUid));
        try {
          await batch.commit();
        } catch (error) {
          handleFirestoreError(error, OperationType.CREATE, `${FIRESTORE_COLLECTIONS.users}/${cleanUid}`);
        }
        return { id: cleanUid, ...profile };
      },
      update: (id, patch) => {
        // UID, ID, dan createdAt tidak boleh diubah dari klien.
        const { id: _id, uid: _uid, createdAt: _createdAt, ...rest } = patch;
        return updateDocumentById<User>(FIRESTORE_COLLECTIONS.users, id, {
          ...rest,
          updatedAt: new Date().toISOString(),
        });
      },
      updateRole: (id, role) =>
        updateDocumentById<User>(FIRESTORE_COLLECTIONS.users, id, {
          role,
          updatedAt: new Date().toISOString(),
        }),
      setStatus: (id, status) =>
        updateDocumentById<User>(FIRESTORE_COLLECTIONS.users, id, {
          status,
          updatedAt: new Date().toISOString(),
        }),
      remove: (id) => deleteDocumentById(FIRESTORE_COLLECTIONS.users, id),
      getRegistrationRequests: async () => {
        const items = await listCollectionDocs<RegistrationRequest>(
          FIRESTORE_COLLECTIONS.registrationRequests
        );
        return sortByDateDesc(items, (r) => r.createdAt);
      },
      dismissRegistrationRequest: (uid) =>
        deleteDocumentById(FIRESTORE_COLLECTIONS.registrationRequests, uid),
    },

    contacts: {
      getAll: async () => {
        const items = await listCollectionDocs<ContactMessage>(
          FIRESTORE_COLLECTIONS.contactMessages
        );
        return sortByDateDesc(items, (c) => c.createdAt);
      },
      submit: (input) =>
        createCollectionDoc<ContactMessage>(FIRESTORE_COLLECTIONS.contactMessages, {
          ...input,
          createdAt: new Date().toISOString(),
        }),
    },

    siteContent: {
      getHomepage: async () => {
        const docData = await getDocumentById<HomepageContent & { id: string }>(
          FIRESTORE_COLLECTIONS.siteContent,
          HOMEPAGE_DOC_ID
        );
        if (!docData) return null;
        const { id: _id, ...content } = docData;
        return content;
      },
      saveHomepage: async (content) => {
        const slides = (content.heroSlides ?? []).map((u) => u.trim()).filter(Boolean);
        const { heroSlides: _s, ...rest } = content;
        // heroSlides hanya ditulis bila ada isinya, agar tetap lolos aturan Firestore versi lama.
        const payload = {
          ...rest,
          ...(slides.length ? { heroSlides: slides } : {}),
          values: content.values.map((v) => ({ title: v.title, description: v.description })),
          updatedAt: new Date().toISOString(),
        } as HomepageContent;
        // merge=false: dokumen diganti utuh agar sesuai skema ketat di firestore.rules.
        await setDocumentById<HomepageContent & { id: string }>(
          FIRESTORE_COLLECTIONS.siteContent,
          HOMEPAGE_DOC_ID,
          payload,
          false
        );
        return payload;
      },
      getPages: async () => {
        const docs = await listCollectionDocs<{ id: string } & Record<string, unknown>>(
          FIRESTORE_COLLECTIONS.siteContent
        );
        const out: Record<string, Record<string, unknown>> = {};
        for (const { id, ...rest } of docs) {
          if (id !== HOMEPAGE_DOC_ID) out[id] = rest;
        }
        return out;
      },
      savePage: async (pageId, values) => {
        // Hanya field yang terdaftar di skema yang dikirim (aturan Firestore memakai hasOnly).
        const payload: Record<string, string> = {};
        for (const f of getPageFields(pageId)) payload[f.key] = values[f.key] ?? '';
        payload.updatedAt = new Date().toISOString();
        await setDocumentById<{ id: string } & Record<string, string>>(
          FIRESTORE_COLLECTIONS.siteContent,
          pageId,
          payload,
          false
        );
        return payload;
      },
    },

    settings: {
      get: async () => {
        const docData = await getDocumentById<SiteSettings & { id: string }>(
          FIRESTORE_COLLECTIONS.settings,
          SITE_SETTINGS_DOC_ID
        );
        if (!docData) return defaultSiteSettings();
        const { id: _id, ...settings } = docData;
        return settings;
      },
      update: async (patch) => {
        const current = await getDocumentById<SiteSettings & { id: string }>(
          FIRESTORE_COLLECTIONS.settings,
          SITE_SETTINGS_DOC_ID
        );
        const merged: SiteSettings = {
          ...(current
            ? (() => {
                const { id: _id, ...rest } = current;
                return rest;
              })()
            : defaultSiteSettings()),
          ...patch,
          updatedAt: new Date().toISOString(),
        };
        const saved = await setDocumentById<SiteSettings & { id: string }>(
          FIRESTORE_COLLECTIONS.settings,
          SITE_SETTINGS_DOC_ID,
          merged,
          true
        );
        const { id: _savedId, ...result } = saved;
        return result;
      },
    },

    auditLogs: {
      getAll: async () => {
        const items = await listCollectionDocs<AuditLogEntry>(
          FIRESTORE_COLLECTIONS.auditLogs
        );
        return sortByDateDesc(items, (l) => l.createdAt);
      },
      append: (entry) => recordAuditLog(entry),
    },
  };
}
