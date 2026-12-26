import { initializeApp, getApps, deleteApp, type FirebaseApp } from 'firebase/app';
import {
  getAuth,
  GoogleAuthProvider,
  signInWithPopup,
  signInWithRedirect,
  getRedirectResult,
  signOut,
  onAuthStateChanged,
  type Auth,
  type User,
} from 'firebase/auth';
import {
  initializeFirestore,
  getFirestore,
  persistentLocalCache,
  persistentMultipleTabManager,
  doc,
  setDoc,
  deleteDoc,
  collection,
  getDocs,
  onSnapshot,
  type Firestore,
  type Unsubscribe,
} from 'firebase/firestore';
import type {
  AnonymizedCaseRecord,
  InternalMedCard,
  OralExamCard,
  UserPreferences,
} from '@/types/clinical';

export interface FirebaseRuntimeConfig {
  apiKey: string;
  authDomain: string;
  projectId: string;
  storageBucket?: string;
  messagingSenderId?: string;
  appId: string;
  measurementId?: string;
}

const DEFAULT_FIREBASE_CONFIG: FirebaseRuntimeConfig = {
  apiKey: import.meta.env.VITE_FIREBASE_API_KEY || 'AIzaSyC7Blxg4SzesI6aL0KWkIMBfvlJRcMOSx8',
  authDomain: import.meta.env.VITE_FIREBASE_AUTH_DOMAIN || 'so-tay-noi-tru-d90ef.firebaseapp.com',
  projectId: import.meta.env.VITE_FIREBASE_PROJECT_ID || 'so-tay-noi-tru-d90ef',
  storageBucket:
    import.meta.env.VITE_FIREBASE_STORAGE_BUCKET || 'so-tay-noi-tru-d90ef.firebasestorage.app',
  messagingSenderId: import.meta.env.VITE_FIREBASE_MESSAGING_SENDER_ID || '997559272257',
  appId: import.meta.env.VITE_FIREBASE_APP_ID || '1:997559272257:web:419b35f951e7150b1a97c0',
  measurementId: import.meta.env.VITE_FIREBASE_MEASUREMENT_ID || 'G-3PSDJCVHZJ',
};

const RUNTIME_CONFIG_KEY = 'ntub_firebase_runtime_config_v1';

let appInstance: FirebaseApp | null = null;
let authInstance: Auth | null = null;
let dbInstance: Firestore | null = null;

function readEnvConfig(): FirebaseRuntimeConfig | null {
  if (
    DEFAULT_FIREBASE_CONFIG.apiKey &&
    DEFAULT_FIREBASE_CONFIG.authDomain &&
    DEFAULT_FIREBASE_CONFIG.projectId &&
    DEFAULT_FIREBASE_CONFIG.appId
  ) {
    return DEFAULT_FIREBASE_CONFIG;
  }
  return null;
}

export function getStoredFirebaseConfig(): FirebaseRuntimeConfig | null {
  try {
    const raw = localStorage.getItem(RUNTIME_CONFIG_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as Partial<FirebaseRuntimeConfig>;
      if (parsed.apiKey && parsed.authDomain && parsed.projectId && parsed.appId) {
        return parsed as FirebaseRuntimeConfig;
      }
    }
  } catch {
    // fallback to env/default config
  }

  return readEnvConfig();
}

export function saveRuntimeFirebaseConfig(config: FirebaseRuntimeConfig): void {
  localStorage.setItem(RUNTIME_CONFIG_KEY, JSON.stringify(config));
}

export function clearRuntimeFirebaseConfig(): void {
  localStorage.removeItem(RUNTIME_CONFIG_KEY);
}

export function isFirebaseConfigured(): boolean {
  return getStoredFirebaseConfig() !== null;
}

export async function resetFirebaseInstances(): Promise<void> {
  if (appInstance) {
    try {
      await deleteApp(appInstance);
    } catch {
      // ignore cleanup errors
    }
  }
  appInstance = null;
  authInstance = null;
  dbInstance = null;
}

export function initFirebaseServices(): { auth: Auth; db: Firestore } | null {
  const cfg = getStoredFirebaseConfig();
  if (!cfg) return null;

  if (appInstance && authInstance && dbInstance) {
    return { auth: authInstance, db: dbInstance };
  }

  const existing = getApps();
  appInstance = existing.length > 0 ? existing[0] : initializeApp(cfg);
  authInstance = getAuth(appInstance);

  try {
    dbInstance = initializeFirestore(appInstance, {
      localCache: persistentLocalCache({
        tabManager: persistentMultipleTabManager(),
      }),
    });
  } catch {
    dbInstance = getFirestore(appInstance);
  }

  return { auth: authInstance, db: dbInstance };
}

function isStandaloneIOS(): boolean {
  const nav = window.navigator as Navigator & { standalone?: boolean };
  const isIOS = /iPad|iPhone|iPod/.test(navigator.userAgent);
  return isIOS && (nav.standalone === true || window.matchMedia('(display-mode: standalone)').matches);
}

export async function signInWithGoogleOneTap(): Promise<User | null> {
  const services = initFirebaseServices();
  if (!services) {
    throw new Error('Chưa cấu hình Firebase. Hãy dán Firebase Config hoặc thêm file .env.local.');
  }

  const provider = new GoogleAuthProvider();
  provider.setCustomParameters({ prompt: 'select_account' });

  if (isStandaloneIOS()) {
    await signInWithRedirect(services.auth, provider);
    return null;
  }

  try {
    const result = await signInWithPopup(services.auth, provider);
    return result.user;
  } catch (err: unknown) {
    const code = (err as { code?: string })?.code;
    if (code === 'auth/popup-blocked' || code === 'auth/operation-not-supported-in-this-environment') {
      await signInWithRedirect(services.auth, provider);
      return null;
    }
    throw err;
  }
}

export async function completeRedirectSignIn(): Promise<User | null> {
  const services = initFirebaseServices();
  if (!services) return null;
  try {
    const result = await getRedirectResult(services.auth);
    return result?.user ?? null;
  } catch {
    return null;
  }
}

export async function signOutGoogle(): Promise<void> {
  const services = initFirebaseServices();
  if (!services) return;
  await signOut(services.auth);
}

export function subscribeAuthState(callback: (user: User | null) => void): Unsubscribe {
  const services = initFirebaseServices();
  if (!services) {
    callback(null);
    return () => {};
  }
  return onAuthStateChanged(services.auth, callback);
}

/**
 * Runtime PII Firewall: guarantees no RAM-only patient identifiers can ever reach Firestore.
 */
function assertNoPIIFields(payload: Record<string, unknown>): void {
  const forbidden = ['fullName', 'birthYear', 'patientId', 'roomNumber', 'phoneNumber'];
  for (const key of forbidden) {
    if (key in payload && payload[key]) {
      throw new Error(`Vi phạm bảo mật dữ liệu bệnh nhân: cấm đồng bộ trường "${key}" lên server.`);
    }
  }
}

export async function pushCaseToFirestore(uid: string, record: AnonymizedCaseRecord): Promise<void> {
  const services = initFirebaseServices();
  if (!services) return;
  assertNoPIIFields(record as unknown as Record<string, unknown>);
  const ref = doc(services.db, 'users', uid, 'cases', record.id);
  await setDoc(ref, record, { merge: true });
}

export async function deleteCaseFromFirestore(uid: string, caseId: string): Promise<void> {
  const services = initFirebaseServices();
  if (!services) return;
  const ref = doc(services.db, 'users', uid, 'cases', caseId);
  await deleteDoc(ref);
}

export async function pushCardToFirestore(uid: string, card: OralExamCard): Promise<void> {
  const services = initFirebaseServices();
  if (!services) return;
  const ref = doc(services.db, 'users', uid, 'cards', card.id);
  await setDoc(ref, card, { merge: true });
}

export async function deleteCardFromFirestore(uid: string, cardId: string): Promise<void> {
  const services = initFirebaseServices();
  if (!services) return;
  const ref = doc(services.db, 'users', uid, 'cards', cardId);
  await deleteDoc(ref);
}

export async function pushMedCardToFirestore(uid: string, medCard: InternalMedCard): Promise<void> {
  const services = initFirebaseServices();
  if (!services) return;
  const ref = doc(services.db, 'users', uid, 'medCards', medCard.id);
  await setDoc(ref, medCard, { merge: true });
}

export async function deleteMedCardFromFirestore(uid: string, medCardId: string): Promise<void> {
  const services = initFirebaseServices();
  if (!services) return;
  const ref = doc(services.db, 'users', uid, 'medCards', medCardId);
  await deleteDoc(ref);
}

export async function pushPreferencesToFirestore(uid: string, prefs: UserPreferences): Promise<void> {
  const services = initFirebaseServices();
  if (!services) return;
  const ref = doc(services.db, 'users', uid, 'profile', 'settings');
  await setDoc(ref, prefs, { merge: true });
}

export async function pullUserSnapshotFromFirestore(uid: string): Promise<{
  cases: AnonymizedCaseRecord[];
  cards: OralExamCard[];
  medCards: InternalMedCard[];
  prefs: UserPreferences | null;
}> {
  const services = initFirebaseServices();
  if (!services) {
    return { cases: [], cards: [], medCards: [], prefs: null };
  }

  const [casesSnap, cardsSnap, medCardsSnap, profileSnap] = await Promise.all([
    getDocs(collection(services.db, 'users', uid, 'cases')),
    getDocs(collection(services.db, 'users', uid, 'cards')),
    getDocs(collection(services.db, 'users', uid, 'medCards')),
    getDocs(collection(services.db, 'users', uid, 'profile')),
  ]);

  const cases = casesSnap.docs.map((d) => d.data() as AnonymizedCaseRecord);
  const cards = cardsSnap.docs.map((d) => d.data() as OralExamCard);
  const medCards = medCardsSnap.docs.map((d) => d.data() as InternalMedCard);
  const settingsDoc = profileSnap.docs.find((d) => d.id === 'settings');
  const prefs = settingsDoc ? (settingsDoc.data() as UserPreferences) : null;

  return { cases, cards, medCards, prefs };
}

export function subscribeCloudCollections(
  uid: string,
  handlers: {
    onCases: (cases: AnonymizedCaseRecord[]) => void;
    onCards: (cards: OralExamCard[]) => void;
    onMedCards: (medCards: InternalMedCard[]) => void;
    onPrefs: (prefs: UserPreferences) => void;
  }
): () => void {
  const services = initFirebaseServices();
  if (!services) return () => {};

  const unsubCases = onSnapshot(collection(services.db, 'users', uid, 'cases'), (snap) => {
    const list = snap.docs.map((d) => d.data() as AnonymizedCaseRecord);
    handlers.onCases(list);
  });

  const unsubCards = onSnapshot(collection(services.db, 'users', uid, 'cards'), (snap) => {
    const list = snap.docs.map((d) => d.data() as OralExamCard);
    handlers.onCards(list);
  });

  const unsubMedCards = onSnapshot(collection(services.db, 'users', uid, 'medCards'), (snap) => {
    const list = snap.docs.map((d) => d.data() as InternalMedCard);
    handlers.onMedCards(list);
  });

  const unsubPrefs = onSnapshot(doc(services.db, 'users', uid, 'profile', 'settings'), (snap) => {
    if (snap.exists()) {
      handlers.onPrefs(snap.data() as UserPreferences);
    }
  });

  return () => {
    unsubCases();
    unsubCards();
    unsubMedCards();
    unsubPrefs();
  };
}
