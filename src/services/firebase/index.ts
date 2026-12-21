export {
  activeDataSource,
  FIRESTORE_COLLECTIONS,
  FIREBASE_REQUIRED_ENV_KEYS,
  FIREBASE_OPTIONAL_ENV_KEYS,
  getFirebaseClientConfig,
  getFirebaseStatusSummary,
  getMissingFirebaseEnvKeys,
  isFirebaseConfigured,
  requestedDataSource,
  STORAGE_PATHS,
  type DataSourceMode,
  type FirebaseClientConfig,
  type FirestoreCollectionKey,
} from '@/src/services/firebase/config';

export {
  getFirebaseServices,
  getFirebaseServicesOrNull,
  testFirestoreConnection,
  type FirebaseServices,
} from '@/src/services/firebase/app';

export {
  fetchUserProfile,
  mapFirebaseAuthError,
  parseUserDoc,
  resolveAccount,
  toAuthIdentity,
  type AccountResolution,
  type AuthIdentity,
  sendPasswordResetFirebase,
  signInWithEmailPasswordFirebase,
  signInWithGoogleFirebase,
  signOutFirebase,
  subscribeToFirebaseAuth,
} from '@/src/services/firebase/authService';

export {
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
  type FirestoreErrorInfo,
} from '@/src/services/firebase/firestoreService';

export {
  deleteMediaFile,
  uploadMediaFile,
  validateUploadFile,
  type StorageFolder,
  type UploadOptions,
  type UploadResult,
} from '@/src/services/firebase/storageService';
