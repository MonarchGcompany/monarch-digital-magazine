import { initializeApp, getApps, getApp, type FirebaseApp } from 'firebase/app';
import { getAuth, type Auth } from 'firebase/auth';
import {
  doc,
  getDocFromServer,
  getFirestore,
  type Firestore,
} from 'firebase/firestore';
import { getStorage, type FirebaseStorage } from 'firebase/storage';
import appletConfig from '../../firebase-applet-config.json';

const rawAppletConfig = appletConfig as {
  projectId?: string;
  appId?: string;
  apiKey?: string;
  authDomain?: string;
  firestoreDatabaseId?: string;
  storageBucket?: string;
  messagingSenderId?: string;
};

// Prefer explicit VITE_FIREBASE_* env overrides; otherwise use the provisioned firebase-applet-config.json
const resolvedDatabaseId =
  import.meta.env.VITE_FIREBASE_DATABASE_ID?.trim() ||
  rawAppletConfig.firestoreDatabaseId?.trim() ||
  '';

const firebaseConfig = {
  apiKey:
    import.meta.env.VITE_FIREBASE_API_KEY?.trim() ||
    rawAppletConfig.apiKey?.trim() ||
    '',
  authDomain:
    import.meta.env.VITE_FIREBASE_AUTH_DOMAIN?.trim() ||
    rawAppletConfig.authDomain?.trim() ||
    '',
  projectId:
    import.meta.env.VITE_FIREBASE_PROJECT_ID?.trim() ||
    rawAppletConfig.projectId?.trim() ||
    '',
  storageBucket:
    import.meta.env.VITE_FIREBASE_STORAGE_BUCKET?.trim() ||
    rawAppletConfig.storageBucket?.trim() ||
    '',
  messagingSenderId:
    import.meta.env.VITE_FIREBASE_MESSAGING_SENDER_ID?.trim() ||
    rawAppletConfig.messagingSenderId?.trim() ||
    '',
  appId:
    import.meta.env.VITE_FIREBASE_APP_ID?.trim() ||
    rawAppletConfig.appId?.trim() ||
    '',
};

const isRemixPlaceholder =
  firebaseConfig.projectId === 'remixed-project-id' ||
  firebaseConfig.apiKey === 'MY_API_KEY';

/**
 * Checks whether all required public Firebase client keys are present.
 * Never throws when keys are absent, keeping public pages 100% functional.
 */
export const isFirebaseConfigured = Boolean(
  !isRemixPlaceholder &&
    firebaseConfig.apiKey &&
    firebaseConfig.authDomain &&
    firebaseConfig.projectId &&
    firebaseConfig.appId
);

export const firebaseProjectId = firebaseConfig.projectId;
export const firestoreDatabaseId = resolvedDatabaseId || '(default)';

// Keep Storage disabled by default on the free plan unless explicitly opted in
export const isFirebaseStorageEnabled =
  isFirebaseConfigured &&
  import.meta.env.VITE_FIREBASE_STORAGE_ENABLED?.trim().toLowerCase() === 'true' &&
  Boolean(firebaseConfig.storageBucket);

export const missingFirebaseKeys = Object.entries({
  VITE_FIREBASE_API_KEY: firebaseConfig.apiKey,
  VITE_FIREBASE_AUTH_DOMAIN: firebaseConfig.authDomain,
  VITE_FIREBASE_PROJECT_ID: firebaseConfig.projectId,
  VITE_FIREBASE_APP_ID: firebaseConfig.appId,
})
  .filter(([, value]) => !value)
  .map(([key]) => key);

let appInstance: FirebaseApp | null = null;
let authInstance: Auth | null = null;
let dbInstance: Firestore | null = null;
let storageInstance: FirebaseStorage | null = null;
let initError: string | null = null;

if (isFirebaseConfigured) {
  try {
    appInstance = getApps().length > 0 ? getApp() : initializeApp(firebaseConfig);
    authInstance = getAuth(appInstance);
    // CRITICAL: Always pass the provisioned named firestoreDatabaseId explicitly
    dbInstance = resolvedDatabaseId
      ? getFirestore(appInstance, resolvedDatabaseId)
      : getFirestore(appInstance);
    if (isFirebaseStorageEnabled) {
      storageInstance = getStorage(appInstance);
    }
  } catch (err) {
    initError =
      err instanceof Error
        ? err.message
        : 'Não foi possível inicializar os serviços do Firebase.';
  }
}

export const firebaseApp = appInstance;
export const auth = authInstance;
export const db = dbInstance;
export const storage = storageInstance;
export const firebaseInitError = initError;

// Startup connectivity verification
async function testConnection() {
  if (!dbInstance) return;
  try {
    await getDocFromServer(doc(dbInstance, 'test', 'connection'));
  } catch (error) {
    if (
      error instanceof Error &&
      error.message.includes('the client is offline')
    ) {
      console.error('Please check your Firebase configuration.');
    }
  }
}
void testConnection();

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

export function handleFirestoreError(
  error: unknown,
  operationType: OperationType,
  path: string | null
): never {
  const errInfo: FirestoreErrorInfo = {
    error: error instanceof Error ? error.message : String(error),
    authInfo: {
      userId: authInstance?.currentUser?.uid,
      email: authInstance?.currentUser?.email,
      emailVerified: authInstance?.currentUser?.emailVerified,
      isAnonymous: authInstance?.currentUser?.isAnonymous,
      tenantId: authInstance?.currentUser?.tenantId,
      providerInfo:
        authInstance?.currentUser?.providerData?.map((provider) => ({
          providerId: provider.providerId,
          email: provider.email,
        })) || [],
    },
    operationType,
    path,
  };
  console.error('Firestore Error: ', JSON.stringify(errInfo));
  throw new Error(JSON.stringify(errInfo));
}

export function getFirebaseAuthErrorMessage(code?: string): string {
  switch (code) {
    case 'auth/invalid-credential':
    case 'auth/wrong-password':
    case 'auth/user-not-found':
      return 'Credenciais inválidas. Verifique seu e-mail e senha autorizados.';
    case 'auth/invalid-email':
      return 'O formato do e-mail informado não é válido.';
    case 'auth/too-many-requests':
      return 'Muitas tentativas consecutivas. Aguarde alguns instantes e tente novamente.';
    case 'auth/user-disabled':
      return 'Esta conta editorial está desativada.';
    case 'auth/network-request-failed':
      return 'Falha de conexão. Verifique sua internet e tente novamente.';
    case 'auth/operation-not-allowed':
      return 'O provedor E-mail/Senha precisa estar ativado no Console do Firebase (Authentication → Sign-in method → E-mail/senha).';
    default:
      return 'Não foi possível autenticar agora. Confira suas credenciais ou a configuração do Firebase.';
  }
}
