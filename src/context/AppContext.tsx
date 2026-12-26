import React, { createContext, useCallback, useContext, useEffect, useRef, useState } from 'react';
import type { User } from 'firebase/auth';
import type { RotationId } from '@/config/rotations';
import {
  applyFsrsReview,
  createInitialSerializedCard,
  type FsrsGrade,
} from '@/services/fsrsService';
import {
  clearRuntimeFirebaseConfig,
  completeRedirectSignIn,
  deleteCardFromFirestore,
  deleteCaseFromFirestore,
  isFirebaseConfigured,
  pullUserSnapshotFromFirestore,
  pushCardToFirestore,
  pushCaseToFirestore,
  pushPreferencesToFirestore,
  resetFirebaseInstances,
  saveRuntimeFirebaseConfig,
  signInWithGoogleOneTap,
  signOutGoogle,
  subscribeAuthState,
  subscribeCloudCollections,
  type FirebaseRuntimeConfig,
} from '@/services/firebase';
import {
  buildSeedCards,
  buildSeedCases,
  getBundledSeedsSync,
  loadRotationSeedFiles,
} from '@/services/seedLoader';
import {
  loadLocalCards,
  loadLocalCases,
  loadLocalPreferences,
  mergeCardLists,
  mergeCaseLists,
  saveLocalCards,
  saveLocalCases,
  saveLocalPreferences,
} from '@/services/storageService';
import type {
  AnonymizedCaseRecord,
  OralExamCard,
  RotationSeedFile,
  UserPreferences,
} from '@/types/clinical';

export type SyncStatus = 'local' | 'syncing' | 'synced' | 'error';

export interface ToastMessage {
  id: number;
  text: string;
  tone: 'success' | 'info' | 'warning' | 'error';
}

export interface NewCardPayload {
  rotation_id: RotationId;
  disease_group: OralExamCard['disease_group'];
  guideline_ref: string;
  case_vignette: string;
  question: string;
  rubric_must_have: string[];
  red_flags: string[];
  source_case_id?: string;
}

interface AppContextValue {
  activeRotationId: RotationId;
  setActiveRotationId: (id: RotationId) => void;
  theme: 'dark' | 'light';
  toggleTheme: () => void;
  cases: AnonymizedCaseRecord[];
  cards: OralExamCard[];
  rotationSeeds: RotationSeedFile[];
  addCase: (record: AnonymizedCaseRecord) => void;
  updateCaseLesson: (caseId: string, lesson: string) => void;
  deleteCase: (caseId: string) => void;
  addCard: (payload: NewCardPayload) => OralExamCard;
  reviewCard: (cardId: string, rating: FsrsGrade) => void;
  deleteCard: (cardId: string) => void;
  importBackupData: (payload: {
    cases: AnonymizedCaseRecord[];
    cards: OralExamCard[];
    activeRotationId?: RotationId;
  }) => void;
  user: User | null;
  firebaseReady: boolean;
  syncStatus: SyncStatus;
  syncError: string | null;
  signInGoogle: () => Promise<void>;
  signOutUser: () => Promise<void>;
  configureFirebase: (config: FirebaseRuntimeConfig) => Promise<void>;
  disconnectFirebaseConfig: () => Promise<void>;
  forceSyncNow: () => Promise<void>;
  toast: ToastMessage | null;
  showToast: (text: string, tone?: ToastMessage['tone']) => void;
  cardModalOpen: boolean;
  cardDraftSourceCase: AnonymizedCaseRecord | null;
  openCreateCardModal: (sourceCase?: AnonymizedCaseRecord | null) => void;
  closeCreateCardModal: () => void;
}

const AppContext = createContext<AppContextValue | null>(null);

export const AppProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const initialSeeds = getBundledSeedsSync();
  const [rotationSeeds, setRotationSeeds] = useState<RotationSeedFile[]>(initialSeeds);

  const [prefs, setPrefs] = useState<UserPreferences>(() => loadLocalPreferences());
  const [cases, setCases] = useState<AnonymizedCaseRecord[]>(() => {
    const local = loadLocalCases();
    return local !== null ? local : buildSeedCases(initialSeeds);
  });
  const [cards, setCards] = useState<OralExamCard[]>(() => {
    const local = loadLocalCards();
    if (local !== null && local.length > 0) return local;
    return buildSeedCards(initialSeeds);
  });

  const [user, setUser] = useState<User | null>(null);
  const [firebaseReady, setFirebaseReady] = useState<boolean>(() => isFirebaseConfigured());
  const [syncStatus, setSyncStatus] = useState<SyncStatus>('local');
  const [syncError, setSyncError] = useState<string | null>(null);

  const [toast, setToast] = useState<ToastMessage | null>(null);
  const toastTimerRef = useRef<number | null>(null);

  const [cardModalOpen, setCardModalOpen] = useState(false);
  const [cardDraftSourceCase, setCardDraftSourceCase] = useState<AnonymizedCaseRecord | null>(null);

  const casesRef = useRef(cases);
  const cardsRef = useRef(cards);
  const prefsRef = useRef(prefs);
  casesRef.current = cases;
  cardsRef.current = cards;
  prefsRef.current = prefs;

  const showToast = useCallback((text: string, tone: ToastMessage['tone'] = 'success') => {
    if (toastTimerRef.current) {
      window.clearTimeout(toastTimerRef.current);
    }
    setToast({ id: Date.now(), text, tone });
    toastTimerRef.current = window.setTimeout(() => {
      setToast(null);
    }, 3200);
  }, []);

  // Load latest /data/rotations/*.json on mount and ensure any missing seed cards are present
  useEffect(() => {
    let active = true;
    loadRotationSeedFiles().then((loaded) => {
      if (!active) return;
      setRotationSeeds(loaded);
      const seedCards = buildSeedCards(loaded);
      setCards((prev) => {
        if (prev.length === 0) {
          saveLocalCards(seedCards);
          return seedCards;
        }
        return prev;
      });
    });
    return () => {
      active = false;
    };
  }, []);

  // Apply Dark/Light theme to root element and Safari theme-color meta
  useEffect(() => {
    const root = document.documentElement;
    if (prefs.theme === 'dark') {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
    const metaTheme = document.querySelector('meta[name="theme-color"]');
    if (metaTheme) {
      metaTheme.setAttribute('content', prefs.theme === 'dark' ? '#070B14' : '#F8FAFC');
    }
    saveLocalPreferences(prefs);
  }, [prefs]);

  // Persist local copies whenever cases/cards change
  useEffect(() => {
    saveLocalCases(cases);
  }, [cases]);

  useEffect(() => {
    saveLocalCards(cards);
  }, [cards]);

  // Sync user data with Firebase Firestore when authenticated
  const performInitialCloudMerge = useCallback(async (uid: string) => {
    setSyncStatus('syncing');
    setSyncError(null);
    try {
      const snapshot = await pullUserSnapshotFromFirestore(uid);

      const mergedCases = mergeCaseLists(casesRef.current, snapshot.cases);
      const mergedCards = mergeCardLists(cardsRef.current, snapshot.cards);

      setCases(mergedCases);
      setCards(mergedCards);
      if (snapshot.prefs) {
        const cloudTime = new Date(snapshot.prefs.updatedAt || 0).getTime();
        const localTime = new Date(prefsRef.current.updatedAt || 0).getTime();
        if (cloudTime > localTime) {
          setPrefs(snapshot.prefs);
        }
      }

      // Push any local-only items up to Firestore
      const cloudCaseIds = new Set(snapshot.cases.map((c) => c.id));
      const cloudCardIds = new Set(snapshot.cards.map((c) => c.id));

      await Promise.all([
        ...mergedCases
          .filter((c) => !cloudCaseIds.has(c.id))
          .map((c) => pushCaseToFirestore(uid, c)),
        ...mergedCards
          .filter((c) => !cloudCardIds.has(c.id))
          .map((c) => pushCardToFirestore(uid, c)),
        pushPreferencesToFirestore(uid, prefsRef.current),
      ]);

      setSyncStatus('synced');
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Không thể đồng bộ Firestore.';
      setSyncError(msg);
      setSyncStatus('error');
    }
  }, []);

  // Auth listener + real-time Firestore subscription
  useEffect(() => {
    if (!firebaseReady) {
      setUser(null);
      setSyncStatus('local');
      return;
    }

    completeRedirectSignIn().catch(() => undefined);

    let unsubCloud: (() => void) | null = null;
    const unsubAuth = subscribeAuthState((authUser) => {
      setUser(authUser);
      if (unsubCloud) {
        unsubCloud();
        unsubCloud = null;
      }

      if (authUser) {
        performInitialCloudMerge(authUser.uid).then(() => {
          unsubCloud = subscribeCloudCollections(authUser.uid, {
            onCases: (cloudCases) => {
              if (cloudCases.length > 0) {
                setCases((prev) => mergeCaseLists(prev, cloudCases));
              }
            },
            onCards: (cloudCards) => {
              if (cloudCards.length > 0) {
                setCards((prev) => mergeCardLists(prev, cloudCards));
              }
            },
            onPrefs: (cloudPrefs) => {
              setPrefs((prev) => {
                const cloudTs = new Date(cloudPrefs.updatedAt || 0).getTime();
                const prevTs = new Date(prev.updatedAt || 0).getTime();
                return cloudTs > prevTs ? cloudPrefs : prev;
              });
            },
          });
        });
      } else {
        setSyncStatus('local');
      }
    });

    return () => {
      unsubAuth();
      if (unsubCloud) unsubCloud();
    };
  }, [firebaseReady, performInitialCloudMerge]);

  const setActiveRotationId = useCallback(
    (id: RotationId) => {
      const next: UserPreferences = {
        ...prefsRef.current,
        activeRotationId: id,
        updatedAt: new Date().toISOString(),
      };
      setPrefs(next);
      if (user) {
        pushPreferencesToFirestore(user.uid, next).catch(() => undefined);
      }
    },
    [user]
  );

  const toggleTheme = useCallback(() => {
    const next: UserPreferences = {
      ...prefsRef.current,
      theme: prefsRef.current.theme === 'dark' ? 'light' : 'dark',
      updatedAt: new Date().toISOString(),
    };
    setPrefs(next);
    if (user) {
      pushPreferencesToFirestore(user.uid, next).catch(() => undefined);
    }
  }, [user]);

  const addCase = useCallback(
    (record: AnonymizedCaseRecord) => {
      setCases((prev) => [record, ...prev]);
      if (user) {
        setSyncStatus('syncing');
        pushCaseToFirestore(user.uid, record)
          .then(() => setSyncStatus('synced'))
          .catch(() => setSyncStatus('error'));
      }
    },
    [user]
  );

  const updateCaseLesson = useCallback(
    (caseId: string, lesson: string) => {
      let updatedRecord: AnonymizedCaseRecord | null = null;
      setCases((prev) =>
        prev.map((item) => {
          if (item.id === caseId) {
            updatedRecord = { ...item, personalLesson: lesson };
            return updatedRecord;
          }
          return item;
        })
      );
      if (user && updatedRecord) {
        pushCaseToFirestore(user.uid, updatedRecord).catch(() => undefined);
      }
      showToast('Đã cập nhật bài học lâm sàng.');
    },
    [user, showToast]
  );

  const deleteCase = useCallback(
    (caseId: string) => {
      setCases((prev) => prev.filter((c) => c.id !== caseId));
      if (user) {
        deleteCaseFromFirestore(user.uid, caseId).catch(() => undefined);
      }
      showToast('Đã xóa ca khỏi nhật ký.', 'info');
    },
    [user, showToast]
  );

  const addCard = useCallback(
    (payload: NewCardPayload): OralExamCard => {
      const now = new Date();
      const nowIso = now.toISOString();
      const newCard: OralExamCard = {
        id: `card-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
        rotation_id: payload.rotation_id,
        disease_group: payload.disease_group,
        guideline_ref: payload.guideline_ref.trim() || 'Kinh nghiệm trực',
        case_vignette: payload.case_vignette.trim(),
        question: payload.question.trim(),
        rubric_must_have: payload.rubric_must_have.map((s) => s.trim()).filter(Boolean),
        red_flags: payload.red_flags.map((s) => s.trim()).filter(Boolean),
        source_case_id: payload.source_case_id,
        createdAt: nowIso,
        updatedAt: nowIso,
        fsrs: createInitialSerializedCard(now),
      };

      setCards((prev) => [newCard, ...prev]);

      if (payload.source_case_id) {
        setCases((prev) =>
          prev.map((c) =>
            c.id === payload.source_case_id ? { ...c, linkedCardId: newCard.id } : c
          )
        );
      }

      if (user) {
        setSyncStatus('syncing');
        pushCardToFirestore(user.uid, newCard)
          .then(() => setSyncStatus('synced'))
          .catch(() => setSyncStatus('error'));
      }

      showToast('Đã tạo thẻ vấn đáp FSRS mới!');
      return newCard;
    },
    [user, showToast]
  );

  const reviewCard = useCallback(
    (cardId: string, rating: FsrsGrade) => {
      let updatedCard: OralExamCard | null = null;
      const now = new Date();
      setCards((prev) =>
        prev.map((card) => {
          if (card.id !== cardId) return card;
          updatedCard = {
            ...card,
            fsrs: applyFsrsReview(card.fsrs, rating, now),
            updatedAt: now.toISOString(),
          };
          return updatedCard;
        })
      );

      if (user && updatedCard) {
        setSyncStatus('syncing');
        pushCardToFirestore(user.uid, updatedCard)
          .then(() => setSyncStatus('synced'))
          .catch(() => setSyncStatus('error'));
      }
    },
    [user]
  );

  const deleteCard = useCallback(
    (cardId: string) => {
      setCards((prev) => prev.filter((c) => c.id !== cardId));
      if (user) {
        deleteCardFromFirestore(user.uid, cardId).catch(() => undefined);
      }
      showToast('Đã xóa thẻ vấn đáp.', 'info');
    },
    [user, showToast]
  );

  const importBackupData = useCallback(
    (payload: {
      cases: AnonymizedCaseRecord[];
      cards: OralExamCard[];
      activeRotationId?: RotationId;
    }) => {
      const mergedCases = mergeCaseLists(casesRef.current, payload.cases);
      const mergedCards = mergeCardLists(cardsRef.current, payload.cards);
      setCases(mergedCases);
      setCards(mergedCards);
      if (payload.activeRotationId) {
        setActiveRotationId(payload.activeRotationId);
      }
      if (user) {
        Promise.all([
          ...mergedCases.map((c) => pushCaseToFirestore(user.uid, c)),
          ...mergedCards.map((c) => pushCardToFirestore(user.uid, c)),
        ]).catch(() => undefined);
      }
      showToast(`Đã khôi phục ${payload.cases.length} ca và ${payload.cards.length} thẻ FSRS!`);
    },
    [user, setActiveRotationId, showToast]
  );

  const signInGoogle = useCallback(async () => {
    setSyncError(null);
    setSyncStatus('syncing');
    try {
      await signInWithGoogleOneTap();
      showToast('Đã đăng nhập Google & bật đồng bộ Firestore!');
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Đăng nhập Google thất bại.';
      setSyncError(msg);
      setSyncStatus('error');
      showToast(msg, 'error');
    }
  }, [showToast]);

  const signOutUser = useCallback(async () => {
    await signOutGoogle();
    setUser(null);
    setSyncStatus('local');
    showToast('Đã đăng xuất (dữ liệu vẫn lưu cục bộ trên máy).', 'info');
  }, [showToast]);

  const configureFirebase = useCallback(
    async (config: FirebaseRuntimeConfig) => {
      await resetFirebaseInstances();
      saveRuntimeFirebaseConfig(config);
      setFirebaseReady(true);
      setSyncError(null);
      showToast('Đã lưu cấu hình Firebase! Bạn có thể đăng nhập Google ngay.');
    },
    [showToast]
  );

  const disconnectFirebaseConfig = useCallback(async () => {
    await signOutGoogle().catch(() => undefined);
    await resetFirebaseInstances();
    clearRuntimeFirebaseConfig();
    setUser(null);
    setFirebaseReady(isFirebaseConfigured());
    setSyncStatus('local');
    showToast('Đã ngắt cấu hình Firebase cục bộ.', 'info');
  }, [showToast]);

  const forceSyncNow = useCallback(async () => {
    if (!user) return;
    await performInitialCloudMerge(user.uid);
    showToast('Đồng bộ Firestore hoàn tất!');
  }, [user, performInitialCloudMerge, showToast]);

  const openCreateCardModal = useCallback((sourceCase: AnonymizedCaseRecord | null = null) => {
    setCardDraftSourceCase(sourceCase);
    setCardModalOpen(true);
  }, []);

  const closeCreateCardModal = useCallback(() => {
    setCardModalOpen(false);
    setCardDraftSourceCase(null);
  }, []);

  return (
    <AppContext.Provider
      value={{
        activeRotationId: prefs.activeRotationId,
        setActiveRotationId,
        theme: prefs.theme,
        toggleTheme,
        cases,
        cards,
        rotationSeeds,
        addCase,
        updateCaseLesson,
        deleteCase,
        addCard,
        reviewCard,
        deleteCard,
        importBackupData,
        user,
        firebaseReady,
        syncStatus,
        syncError,
        signInGoogle,
        signOutUser,
        configureFirebase,
        disconnectFirebaseConfig,
        forceSyncNow,
        toast,
        showToast,
        cardModalOpen,
        cardDraftSourceCase,
        openCreateCardModal,
        closeCreateCardModal,
      }}
    >
      {children}
    </AppContext.Provider>
  );
};

export function useApp(): AppContextValue {
  const ctx = useContext(AppContext);
  if (!ctx) {
    throw new Error('useApp must be used inside AppProvider');
  }
  return ctx;
}
