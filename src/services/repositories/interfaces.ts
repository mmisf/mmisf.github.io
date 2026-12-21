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
  UserRegistrationInput,
  UserStatus,
} from '@/src/types/models';

/**
 * Kontrak repositori data yang terpisah dari komponen UI.
 * Saat integrasi Firebase siap, cukup implementasikan antarmuka ini di
 * `src/services/firebase/repositories.ts` lalu alihkan factory di
 * `src/services/repositories/index.ts`.
 */

export interface IArticleRepository {
  getAll(): Promise<Article[]>;
  getBySlug(slug: string): Promise<Article | null>;
  create(input: Omit<Article, 'id' | 'createdAt' | 'updatedAt'>): Promise<Article>;
  update(id: string, patch: Partial<Article>): Promise<Article>;
  remove(id: string): Promise<void>;
}

export interface IEventRepository {
  getAll(): Promise<Event[]>;
  getBySlug(slug: string): Promise<Event | null>;
  create(input: Omit<Event, 'id' | 'createdAt'>): Promise<Event>;
  update(id: string, patch: Partial<Event>): Promise<Event>;
  remove(id: string): Promise<void>;
  getRegistrations(eventId?: string): Promise<EventRegistration[]>;
  registerParticipant(
    input: Omit<EventRegistration, 'id' | 'createdAt'>
  ): Promise<EventRegistration>;
  updateRegistrationStatus(
    id: string,
    status: EventRegistration['registrationStatus']
  ): Promise<EventRegistration>;
  removeRegistration(id: string): Promise<void>;
}

export interface IGalleryRepository {
  getAlbums(): Promise<Album[]>;
  createAlbum(input: Omit<Album, 'id' | 'createdAt'>): Promise<Album>;
  updateAlbum(id: string, patch: Partial<Album>): Promise<Album>;
  removeAlbum(id: string): Promise<void>;
  getItems(albumId?: string): Promise<GalleryItem[]>;
  createItem(input: Omit<GalleryItem, 'id' | 'createdAt'>): Promise<GalleryItem>;
  updateItem(id: string, patch: Partial<GalleryItem>): Promise<GalleryItem>;
  removeItem(id: string): Promise<void>;
}

export interface IOrganizationRepository {
  getPeriods(): Promise<OrganizationPeriod[]>;
  createPeriod(input: Omit<OrganizationPeriod, 'id'>): Promise<OrganizationPeriod>;
  updatePeriod(id: string, patch: Partial<OrganizationPeriod>): Promise<OrganizationPeriod>;
  removePeriod(id: string): Promise<void>;
  getDepartments(): Promise<Department[]>;
  createDepartment(input: Omit<Department, 'id'>): Promise<Department>;
  updateDepartment(id: string, patch: Partial<Department>): Promise<Department>;
  removeDepartment(id: string): Promise<void>;
  getPositions(): Promise<Position[]>;
  createPosition(input: Omit<Position, 'id'>): Promise<Position>;
  updatePosition(id: string, patch: Partial<Position>): Promise<Position>;
  removePosition(id: string): Promise<void>;
  getMembers(): Promise<OrganizationMember[]>;
  createMember(input: Omit<OrganizationMember, 'id'>): Promise<OrganizationMember>;
  updateMember(id: string, patch: Partial<OrganizationMember>): Promise<OrganizationMember>;
  removeMember(id: string): Promise<void>;
}

export interface IMembershipRepository {
  getAll(): Promise<MembershipApplication[]>;
  submit(
    input: Omit<MembershipApplication, 'id' | 'status' | 'adminNotes' | 'createdAt'>
  ): Promise<MembershipApplication>;
  updateStatus(
    id: string,
    status: MembershipApplication['status'],
    adminNotes: string
  ): Promise<MembershipApplication>;
  remove(id: string): Promise<void>;
}

export interface IAnnouncementRepository {
  getAll(): Promise<Announcement[]>;
  create(input: Omit<Announcement, 'id'>): Promise<Announcement>;
  update(id: string, patch: Partial<Announcement>): Promise<Announcement>;
  remove(id: string): Promise<void>;
}

export interface IProgramRepository {
  getAll(): Promise<ProgramItem[]>;
}

export interface IUserRepository {
  getAll(): Promise<User[]>;
  /**
   * Mendaftarkan UID Firebase Authentication yang sudah ada sebagai pengurus.
   * Dokumen dibuat di `users/{uid}` (ID dokumen = UID) dan permintaan pendaftaran
   * terkait dihapus dalam satu batch. Hanya Super Admin (ditegakkan firestore.rules).
   */
  register(uid: string, input: UserRegistrationInput): Promise<User>;
  update(id: string, patch: Partial<User>): Promise<User>;
  updateRole(id: string, role: User['role']): Promise<User>;
  setStatus(id: string, status: UserStatus): Promise<User>;
  remove(id: string): Promise<void>;
  getRegistrationRequests(): Promise<RegistrationRequest[]>;
  dismissRegistrationRequest(uid: string): Promise<void>;
}

export interface IContactRepository {
  getAll(): Promise<ContactMessage[]>;
  submit(input: Omit<ContactMessage, 'id' | 'createdAt'>): Promise<ContactMessage>;
}

export interface ISiteContentRepository {
  /** null bila Super Admin belum pernah menyimpan (Beranda memakai isi bawaan). */
  getHomepage(): Promise<Partial<HomepageContent> | null>;
  saveHomepage(content: Omit<HomepageContent, 'updatedAt'>): Promise<HomepageContent>;
  /** Semua dokumen konten halaman (selain Beranda), dikelompokkan per ID halaman. */
  getPages(): Promise<Record<string, Record<string, unknown>>>;
  savePage(pageId: string, values: Record<string, string>): Promise<Record<string, string>>;
}

export interface ISettingsRepository {
  get(): Promise<SiteSettings>;
  update(patch: Partial<SiteSettings>): Promise<SiteSettings>;
}

export interface IAuditLogRepository {
  getAll(): Promise<AuditLogEntry[]>;
  append(entry: Omit<AuditLogEntry, 'id' | 'createdAt'>): Promise<AuditLogEntry>;
}

export interface IRepositoryBundle {
  articles: IArticleRepository;
  events: IEventRepository;
  gallery: IGalleryRepository;
  organization: IOrganizationRepository;
  memberships: IMembershipRepository;
  announcements: IAnnouncementRepository;
  programs: IProgramRepository;
  users: IUserRepository;
  contacts: IContactRepository;
  settings: ISettingsRepository;
  siteContent: ISiteContentRepository;
  auditLogs: IAuditLogRepository;
}
