import {
  addDoc,
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  limit,
  query,
  setDoc,
  updateDoc,
  type QueryConstraint,
} from 'firebase/firestore';
import { getFirebaseServices, getFirebaseServicesOrNull } from '@/src/services/firebase/app';
import { FIRESTORE_COLLECTIONS } from '@/src/services/firebase/config';
import type { AuditLogEntry } from '@/src/types/models';

export enum OperationType {
  CREATE = 'create',
  UPDATE = 'update',
  DELETE = 'delete',
  LIST = 'list',
  GET = 'get',
  WRITE = 'write',
}

export interface FirestoreErrorInfo {
  error: string;
  operationType: OperationType;
  path: string | null;
  authInfo: {
    userId?: string | null;
    email?: string | null;
    emailVerified?: boolean | null;
    isAnonymous?: boolean | null;
    tenantId?: string | null;
    providerInfo?: {
      providerId?: string | null;
      email?: string | null;
    }[];
  };
}

/**
 * Penangan kesalahan terstruktur untuk Cloud Firestore.
 * Mencatat konteks operasi, path, dan identitas autentikasi tanpa membocorkan rahasia.
 */
export function handleFirestoreError(
  error: unknown,
  operationType: OperationType,
  path: string | null
): never {
  const services = getFirebaseServicesOrNull();
  const user = services?.auth.currentUser ?? null;

  const errInfo: FirestoreErrorInfo = {
    error: error instanceof Error ? error.message : String(error),
    operationType,
    path,
    authInfo: {
      userId: user?.uid ?? null,
      email: user?.email ?? null,
      emailVerified: user?.emailVerified ?? null,
      isAnonymous: user?.isAnonymous ?? null,
      tenantId: user?.tenantId ?? null,
      providerInfo:
        user?.providerData?.map((provider) => ({
          providerId: provider.providerId,
          email: provider.email,
        })) ?? [],
    },
  };

  console.error('Firestore Error: ', JSON.stringify(errInfo));
  throw new Error(JSON.stringify(errInfo));
}

export function stripUndefined<T extends Record<string, unknown>>(obj: T): Partial<T> {
  const clean: Record<string, unknown> = {};
  for (const [key, value] of Object.entries(obj)) {
    if (value !== undefined) {
      clean[key] = value;
    }
  }
  return clean as Partial<T>;
}

const DEFAULT_QUERY_LIMIT = 100;

export async function listCollectionDocs<T extends { id: string }>(
  collectionName: string,
  constraints: QueryConstraint[] = [],
  maxItems = DEFAULT_QUERY_LIMIT
): Promise<T[]> {
  const { db } = getFirebaseServices();
  try {
    const q = query(collection(db, collectionName), ...constraints, limit(maxItems));
    const snapshot = await getDocs(q);
    return snapshot.docs.map((d) => ({
      ...(d.data() as Omit<T, 'id'>),
      id: d.id,
    })) as T[];
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, collectionName);
  }
}

export async function getDocumentById<T extends { id: string }>(
  collectionName: string,
  id: string
): Promise<T | null> {
  const { db } = getFirebaseServices();
  const path = `${collectionName}/${id}`;
  try {
    const snap = await getDoc(doc(db, collectionName, id));
    if (!snap.exists()) return null;
    return {
      ...(snap.data() as Omit<T, 'id'>),
      id: snap.id,
    } as T;
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, path);
  }
}

export async function createCollectionDoc<T extends { id: string }>(
  collectionName: string,
  payload: Omit<T, 'id'>
): Promise<T> {
  const { db } = getFirebaseServices();
  try {
    const cleanPayload = stripUndefined(payload as Record<string, unknown>);
    const ref = await addDoc(collection(db, collectionName), cleanPayload);
    return {
      ...(cleanPayload as Omit<T, 'id'>),
      id: ref.id,
    } as T;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, collectionName);
  }
}

export async function setDocumentById<T extends { id: string }>(
  collectionName: string,
  id: string,
  payload: Omit<T, 'id'>,
  merge = true
): Promise<T> {
  const { db } = getFirebaseServices();
  const path = `${collectionName}/${id}`;
  try {
    const cleanPayload = stripUndefined(payload as Record<string, unknown>);
    await setDoc(doc(db, collectionName, id), cleanPayload, { merge });
    return {
      ...(cleanPayload as Omit<T, 'id'>),
      id,
    } as T;
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function updateDocumentById<T extends { id: string }>(
  collectionName: string,
  id: string,
  patch: Partial<Omit<T, 'id'>>
): Promise<T> {
  const { db } = getFirebaseServices();
  const path = `${collectionName}/${id}`;
  try {
    const cleanPatch = stripUndefined(patch as Record<string, unknown>);
    const ref = doc(db, collectionName, id);
    await updateDoc(ref, cleanPatch);
    const updated = await getDoc(ref);
    if (!updated.exists()) {
      throw new Error(`Dokumen pada ${path} tidak ditemukan setelah pembaruan.`);
    }
    return {
      ...(updated.data() as Omit<T, 'id'>),
      id: updated.id,
    } as T;
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function deleteDocumentById(collectionName: string, id: string): Promise<void> {
  const { db } = getFirebaseServices();
  const path = `${collectionName}/${id}`;
  try {
    await deleteDoc(doc(db, collectionName, id));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function recordAuditLog(
  entry: Omit<AuditLogEntry, 'id' | 'createdAt'>
): Promise<AuditLogEntry> {
  return createCollectionDoc<AuditLogEntry>(FIRESTORE_COLLECTIONS.auditLogs, {
    ...entry,
    createdAt: new Date().toISOString(),
  });
}
