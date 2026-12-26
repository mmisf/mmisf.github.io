export type UserRole =
  | 'super_admin'
  | 'administrator'
  | 'editor'
  | 'event_manager'
  | 'organization_manager'
  | 'bendahara';

export const USER_ROLE_LABELS: Record<UserRole, string> = {
  super_admin: 'Super Admin',
  administrator: 'Administrator',
  editor: 'Editor',
  event_manager: 'Event Manager',
  organization_manager: 'Organization Manager',
  bendahara: 'Bendahara',
};

export const USER_ROLES: readonly UserRole[] = [
  'super_admin',
  'administrator',
  'editor',
  'event_manager',
  'organization_manager',
  'bendahara',
] as const;

export function isUserRole(value: unknown): value is UserRole {
  return typeof value === 'string' && (USER_ROLES as readonly string[]).includes(value);
}

export type UserStatus = 'active' | 'inactive';

export const USER_STATUS_LABELS: Record<UserStatus, string> = {
  active: 'Aktif',
  inactive: 'Nonaktif',
};

export interface User {
  /** ID dokumen Firestore = UID Firebase Authentication. */
  id: string;
  /** Salinan UID di dalam dokumen; wajib sama dengan ID dokumen (ditegakkan firestore.rules). */
  uid?: string;
  name: string;
  email: string;
  role: UserRole;
  /** Profil lama tanpa field ini dianggap aktif. */
  status?: UserStatus;
  photoURL: string;
  createdAt: string;
  updatedAt?: string;
}

export function isUserActive(user: Pick<User, 'status'>): boolean {
  return (user.status ?? 'active') === 'active';
}

/**
 * Permintaan pendaftaran yang dibuat otomatis oleh akun yang sudah login
 * tetapi belum memiliki profil pengurus. Tidak pernah berisi peran.
 * ID dokumen = UID Firebase Authentication.
 */
export interface RegistrationRequest {
  id: string;
  uid: string;
  email: string;
  name: string;
  photoURL: string;
  emailVerified: boolean;
  createdAt: string;
}

/** Input Super Admin saat mendaftarkan UID menjadi pengurus. */
export interface UserRegistrationInput {
  name: string;
  email: string;
  role: UserRole;
  status: UserStatus;
  photoURL: string;
}

export type PublicationStatus = 'draft' | 'published' | 'archived';

export interface Article {
  id: string;
  title: string;
  slug: string;
  excerpt: string;
  content: string;
  coverImage: string;
  category: string;
  authorId: string;
  authorName?: string;
  featured?: boolean;
  readTimeMinutes?: number;
  status: PublicationStatus;
  publishedAt: string | null;
  createdAt: string;
  updatedAt: string;
}

export type EventRegistrationStatus = 'open' | 'closed' | 'full' | 'not_required';

export interface Event {
  id: string;
  title: string;
  slug: string;
  category: string;
  summary: string;
  description: string;
  location: string;
  startDate: string;
  endDate: string;
  coverImage: string;
  capacity: number;
  registrationStatus: EventRegistrationStatus;
  status: PublicationStatus;
  createdAt: string;
}

export type ParticipantStatus = 'confirmed' | 'pending' | 'cancelled';

export interface EventRegistration {
  id: string;
  eventId: string;
  fullName: string;
  phone: string;
  email: string;
  note?: string;
  registrationStatus: ParticipantStatus;
  createdAt: string;
}

export interface Album {
  id: string;
  title: string;
  category: string;
  description: string;
  coverImage: string;
  date: string;
  createdAt: string;
}

export type GalleryMediaType = 'photo' | 'video';

export interface GalleryItem {
  id: string;
  albumId: string;
  mediaType: GalleryMediaType;
  category: string;
  imageURL: string;
  videoURL?: string;
  duration?: string;
  caption: string;
  createdAt: string;
}

export type PeriodStatus = 'active' | 'archived' | 'planned';

export interface OrganizationPeriod {
  id: string;
  name: string;
  startYear: number;
  endYear: number;
  status: PeriodStatus;
}

export interface Department {
  id: string;
  name: string;
  description: string;
  order: number;
}

export interface Position {
  id: string;
  title: string;
  departmentId: string;
  level: 'core' | 'head' | 'staff';
  order: number;
}

export interface OrganizationMember {
  id: string;
  periodId: string;
  name: string;
  positionId: string;
  departmentId: string;
  photoURL: string;
  bio: string;
}

export type MembershipStatus = 'pending' | 'approved' | 'rejected';

export interface MembershipApplication {
  id: string;
  fullName: string;
  phone: string;
  email: string;
  address: string;
  interest: string;
  motivation: string;
  privacyConsent: boolean;
  status: MembershipStatus;
  adminNotes: string;
  createdAt: string;
}

export interface Announcement {
  id: string;
  title: string;
  content: string;
  publishedAt: string | null;
  status: PublicationStatus;
}

export interface ProgramItem {
  id: string;
  category: string;
  title: string;
  description: string;
  scheduleLabel: string;
  focusArea: string;
  imageURL: string;
  iconKey:
    | 'book'
    | 'moon'
    | 'heart'
    | 'users'
    | 'school'
    | 'sport'
    | 'bulb'
    | 'community';
}

export interface ContactMessage {
  id: string;
  fullName: string;
  email: string;
  phone: string;
  subject: string;
  message: string;
  createdAt: string;
}

export interface DashboardMetrics {
  totalArticles: number;
  publishedArticles: number;
  totalEvents: number;
  upcomingEvents: number;
  totalRegistrations: number;
  galleryAlbums: number;
  pendingApplications: number;
}

export interface HomepageValue {
  title: string;
  description: string;
}

/**
 * Isi halaman Beranda yang dapat diubah Super Admin (dokumen `siteContent/homepage`).
 * Kegiatan, artikel, galeri, program, dan pengumuman tetap diambil dari koleksinya masing-masing.
 */
export interface HomepageContent {
  heroDescription: string;
  heroImage: string;
  /** Foto tambahan untuk slideshow hero (setelah heroImage). Boleh kosong. */
  heroSlides: string[];
  heroImageAlt: string;
  heroCaption: string;
  introTitle: string;
  introParagraph1: string;
  introParagraph2: string;
  valuesTitle: string;
  valuesNote: string;
  /** Tepat 4 nilai. */
  values: HomepageValue[];
  ctaTitle: string;
  ctaText: string;
  updatedAt: string;
}

export interface SiteSettings {
  organizationName: string;
  shortName: string;
  location: string;
  supportingDescription: string;
  address: string;
  email: string;
  whatsapp: string;
  instagram: string;
  /** Link Google Maps lokasi sekretariat (opsional). */
  mapsUrl?: string;
  officeHours: string;
  registrationOpenGlobally: boolean;
  showAnnouncementBanner: boolean;
  updatedAt: string;
}

export type AuditAction =
  | 'create'
  | 'update'
  | 'delete'
  | 'status_change'
  | 'role_change'
  | 'settings_update';

export interface AuditLogEntry {
  id: string;
  actorId: string;
  actorName: string;
  actorRole: UserRole;
  action: AuditAction;
  resource: string;
  resourceId: string;
  summary: string;
  createdAt: string;
}

// -----------------------------------------------------------------------------
// Keuangan
// -----------------------------------------------------------------------------

export type FinanceType = 'income' | 'expense';
/** Kas Umum = operasional organisasi; Kas Event = dana per kegiatan. */
export type FinanceFund = 'umum' | 'event';

export interface FinanceTransaction {
  id: string;
  /** Tanggal transaksi, format YYYY-MM-DD. */
  date: string;
  type: FinanceType;
  fund: FinanceFund;
  /** Nama kegiatan (wajib bila fund = 'event'). */
  eventName?: string;
  /** ID dokumen kegiatan bila dipilih dari daftar Kegiatan. */
  eventId?: string;
  category: string;
  /** Rupiah bulat, selalu > 0. */
  amount: number;
  description: string;
  /** Nilai bertanda (+ pemasukan, − pengeluaran) untuk penjumlahan saldo di server. */
  net: number;
  netUmum: number;
  netEvent: number;
  createdBy: string;
  createdAt: string;
  updatedBy: string;
  updatedAt: string;
}

/** Isian formulir transaksi (tanpa kolom turunan & metadata). */
export interface FinanceTransactionInput {
  date: string;
  type: FinanceType;
  fund: FinanceFund;
  eventName?: string;
  eventId?: string;
  category: string;
  amount: number;
  description: string;
}
