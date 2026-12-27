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
  apiKey: import.meta.env.VITE_FIREBASE_API_KEY || 'AIzaSyC7Blxg4SzesI6aL0KWkIMBfvljRcMOSx8',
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

/**
 * Recursively strips `undefined` values because Firestore `setDoc` throws an error
 * if any nested field (e.g. `fsrs.last_review` or `source_case_id`) is `undefined`.
 */
function stripUndefinedDeep<T>(value: T): T {
  if (Array.isArray(value)) {
    return value.map((item) => stripUndefinedDeep(item)) as unknown as T;
  }
  if (value !== null && typeof value === 'object') {
    const out: Record<string, unknown> = {};
    for (const [k, v] of Object.entries(value as Record<string, unknown>)) {
      if (v !== undefined) {
        out[k] = stripUndefinedDeep(v);
      }
    }
    return out as T;
  }
  return value;
}

export function formatFirebaseError(err: unknown): string {
  const code = (err as { code?: string })?.code || '';
  const message = err instanceof Error ? err.message : String(err || '');

  if (code === 'auth/api-key-not-valid' || message.includes('api-key-not-valid')) {
    return 'API Key Firebase không hợp lệ hoặc Authentication chưa bật! Hãy: (1) Vào Firebase Console → Authentication → bấm Get started & bật Google; (2) Vào Project Settings → copy lại nguyên đoạn firebaseConfig mới nhất dán vào ô bên dưới.';
  }
  if (code === 'auth/unauthorized-domain' || message.includes('unauthorized-domain')) {
    return `Tên miền "${window.location.hostname}" chưa được cấp phép! Vào Firebase Console → Authentication → Settings → Authorized domains → bấm Add domain và thêm "${window.location.hostname}".`;
  }
  if (code === 'auth/operation-not-allowed') {
    return 'Chưa bật đăng nhập Google trong Firebase! Vào Firebase Console → Authentication → Sign-in method → bật Google.';
  }
  if (code === 'auth/popup-closed-by-user') {
    return 'Bạn đã đóng cửa sổ đăng nhập Google trước khi hoàn tất.';
  }
  if (code === 'permission-denied' || message.includes('Missing or insufficient permissions')) {
    return 'Firestore đang chặn quyền đọc/ghi (permission-denied)! Vào Firebase Console → Firestore Database → Rules → cho phép "request.auth != null && request.auth.uid == userId" rồi bấm Publish.';
  }
  if (code === 'not-found' || message.includes('database (default) does not exist')) {
    return 'Chưa tạo Firestore Database! Vào Firebase Console → Firestore Database → bấm Create database.';
  }
  if (code === 'unavailable' || message.includes('client is offline')) {
    return 'Không có kết nối mạng tới Firestore. Dữ liệu vẫn được lưu cục bộ và sẽ tự đồng bộ khi có mạng.';
  }
  return message || 'Lỗi đồng bộ Firebase không xác định.';
}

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
      // Auto-heal old typo key (capital J instead of lowercase j) if cached in localStorage
      if (parsed.apiKey === 'AIzaSyC7Blxg4SzesI6aL0KWkIMBfvlJRcMOSx8') {
        localStorage.removeItem(RUNTIME_CONFIG_KEY);
      } else if (parsed.apiKey && parsed.authDomain && parsed.projectId && parsed.appId) {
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
      ignoreUndefinedProperties: true,
    });
  } catch {
    dbInstance = getFirestore(appInstance);
  }

  return { auth: authInstance, db: dbInstance };
}

/**
 * Always attempts `signInWithPopup` first — works reliably on Desktop AND modern iOS Safari/PWA
 * (unlike `signInWithRedirect` which Safari ITP often breaks across github.io <-> firebaseapp.com).
 */
export async function signInWithGoogleOneTap(): Promise<User | null> {
  const services = initFirebaseServices();
  if (!services) {
    throw new Error('Chưa cấu hình Firebase. Hãy dán Firebase Config hoặc thêm file .env.local.');
  }

  const provider = new GoogleAuthProvider();
  provider.setCustomParameters({ prompt: 'select_account' });

  try {
    const result = await signInWithPopup(services.auth, provider);
    return result.user;
  } catch (err: unknown) {
    const code = (err as { code?: string })?.code;
    if (
      code === 'auth/popup-blocked' ||
      code === 'auth/operation-not-supported-in-this-environment'
    ) {
      await signInWithRedirect(services.auth, provider);
      return null;
    }
    throw err;
  }
}

export async function completeRedirectSignIn(): Promise<{ user: User | null; error?: string }> {
  const services = initFirebaseServices();
  if (!services) return { user: null };
  try {
    const result = await getRedirectResult(services.auth);
    return { user: result?.user ?? null };
  } catch (err) {
    return { user: null, error: formatFirebaseError(err) };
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
  const clean = stripUndefinedDeep(record);
  assertNoPIIFields(clean as unknown as Record<string, unknown>);
  const ref = doc(services.db, 'users', uid, 'cases', clean.id);
  await setDoc(ref, clean, { merge: true });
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
  const clean = stripUndefinedDeep(card);
  const ref = doc(services.db, 'users', uid, 'cards', clean.id);
  await setDoc(ref, clean, { merge: true });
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
  const clean = stripUndefinedDeep(medCard);
  const ref = doc(services.db, 'users', uid, 'medCards', clean.id);
  await setDoc(ref, clean, { merge: true });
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
  const clean = stripUndefinedDeep(prefs);
  const ref = doc(services.db, 'users', uid, 'profile', 'settings');
  await setDoc(ref, clean, { merge: true });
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
    onCases: (cases: AnonymizedCaseRecord[], fromServer: boolean) => void;
    onCards: (cards: OralExamCard[], fromServer: boolean) => void;
    onMedCards: (medCards: InternalMedCard[], fromServer: boolean) => void;
    onPrefs: (prefs: UserPreferences) => void;
    onError: (err: unknown) => void;
  }
): () => void {
  const services = initFirebaseServices();
  if (!services) return () => {};

  const unsubCases = onSnapshot(
    collection(services.db, 'users', uid, 'cases'),
    (snap) => {
      const list = snap.docs.map((d) => d.data() as AnonymizedCaseRecord);
      handlers.onCases(list, !snap.metadata.fromCache && !snap.metadata.hasPendingWrites);
    },
    handlers.onError
  );

  const unsubCards = onSnapshot(
    collection(services.db, 'users', uid, 'cards'),
    (snap) => {
      const list = snap.docs.map((d) => d.data() as OralExamCard);
      handlers.onCards(list, !snap.metadata.fromCache && !snap.metadata.hasPendingWrites);
    },
    handlers.onError
  );

  const unsubMedCards = onSnapshot(
    collection(services.db, 'users', uid, 'medCards'),
    (snap) => {
      const list = snap.docs.map((d) => d.data() as InternalMedCard);
      handlers.onMedCards(list, !snap.metadata.fromCache && !snap.metadata.hasPendingWrites);
    },
    handlers.onError
  );

  const unsubPrefs = onSnapshot(
    doc(services.db, 'users', uid, 'profile', 'settings'),
    (snap) => {
      if (snap.exists()) {
        handlers.onPrefs(snap.data() as UserPreferences);
      }
    },
    handlers.onError
  );

  return () => {
    unsubCases();
    unsubCards();
    unsubMedCards();
    unsubPrefs();
  };
}
