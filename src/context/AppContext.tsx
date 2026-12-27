import React, { createContext, useCallback, useContext, useEffect, useRef, useState } from 'react';
import type { User } from 'firebase/auth';
import { DEFAULT_INTERNAL_MED_CARDS } from '@/config/internalMedCards';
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
  deleteMedCardFromFirestore,
  formatFirebaseError,
  isFirebaseConfigured,
  pullUserSnapshotFromFirestore,
  pushCardToFirestore,
  pushCaseToFirestore,
  pushMedCardToFirestore,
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
  buildSeedCases,
  getBundledSeedsSync,
  loadRotationSeedFiles,
} from '@/services/seedLoader';
import {
  isLegacyDefaultMedCard,
  isLegacySeedOralCard,
  loadLocalCards,
  loadLocalCases,
  loadLocalMedCards,
  loadLocalPreferences,
  mergeCardLists,
  mergeCaseLists,
  mergeMedCardLists,
  saveLocalCards,
  saveLocalCases,
  saveLocalMedCards,
  saveLocalPreferences,
} from '@/services/storageService';
import type {
  AnonymizedCaseRecord,
  InternalMedCard,
  OralExamCard,
  RotationSeedFile,
  UserPreferences,
} from '@/types/clinical';

export type SyncStatus = 'local' | 'syncing' | 'synced' | 'error';
export type AutoImportTarget = 'oral' | 'med';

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

export interface NewMedCardPayload {
  title: string;
  category: InternalMedCard['category'];
  summary: string;
  protocolSteps: string[];
  egfrNotes: string;
  contraindications: string[];
  tags: string[];
  pinned?: boolean;
}

interface AppContextValue {
  activeRotationId: RotationId;
  setActiveRotationId: (id: RotationId) => void;
  theme: 'dark' | 'light';
  toggleTheme: () => void;
  cases: AnonymizedCaseRecord[];
  cards: OralExamCard[];
  medCards: InternalMedCard[];
  rotationSeeds: RotationSeedFile[];
  addCase: (record: AnonymizedCaseRecord) => void;
  updateCaseLesson: (caseId: string, lesson: string) => void;
  deleteCase: (caseId: string) => void;
  addCard: (payload: NewCardPayload) => OralExamCard;
  addCardsBulk: (payloads: NewCardPayload[]) => Promise<number>;
  reviewCard: (cardId: string, rating: FsrsGrade) => void;
  deleteCard: (cardId: string) => void;
  addMedCard: (payload: NewMedCardPayload) => InternalMedCard;
  addMedCardsBulk: (cardsToAdd: InternalMedCard[]) => Promise<number>;
  updateMedCard: (updated: InternalMedCard) => void;
  deleteMedCard: (medCardId: string) => void;
  togglePinMedCard: (medCardId: string) => void;
  importBackupData: (payload: {
    cases: AnonymizedCaseRecord[];
    cards: OralExamCard[];
    activeRotationId?: RotationId;
  }) => void;
  user: User | null;
  firebaseReady: boolean;
  syncStatus: SyncStatus;
  syncError: string | null;
  lastSyncedAt: string | null;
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
  autoImportTarget: AutoImportTarget | null;
  openAutoImportModal: (target: AutoImportTarget) => void;
  closeAutoImportModal: () => void;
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
  // Kho câu hỏi vấn đáp khởi đầu trống hoàn toàn (không nạp 6 thẻ seed mặc định)
  const [cards, setCards] = useState<OralExamCard[]>(() => loadLocalCards() ?? []);
  const [medCards, setMedCards] = useState<InternalMedCard[]>(() => {
    const local = loadLocalMedCards();
    if (local === null) return DEFAULT_INTERNAL_MED_CARDS;
    // Upgrade legacy 9-card default set (`med-default-*`) to the 23 offline "NOTE TRỰC NỘI" cards
    // while keeping 100% of user-added / auto-imported cards intact.
    const hasLegacyDefaults = local.some((c) => isLegacyDefaultMedCard(c));
    const hasNoteTrucSet = local.some((c) => c.id.startsWith('note-truc-'));
    if (hasLegacyDefaults || !hasNoteTrucSet) {
      const userCustomOnly = local.filter((c) => !isLegacyDefaultMedCard(c));
      return mergeMedCardLists(DEFAULT_INTERNAL_MED_CARDS, userCustomOnly);
    }
    return local;
  });

  const [user, setUser] = useState<User | null>(null);
  const [firebaseReady, setFirebaseReady] = useState<boolean>(() => isFirebaseConfigured());
  const [syncStatus, setSyncStatus] = useState<SyncStatus>('local');
  const [syncError, setSyncError] = useState<string | null>(null);
  const [lastSyncedAt, setLastSyncedAt] = useState<string | null>(null);

  const [toast, setToast] = useState<ToastMessage | null>(null);
  const toastTimerRef = useRef<number | null>(null);

  const [cardModalOpen, setCardModalOpen] = useState(false);
  const [cardDraftSourceCase, setCardDraftSourceCase] = useState<AnonymizedCaseRecord | null>(null);
  const [autoImportTarget, setAutoImportTarget] = useState<AutoImportTarget | null>(null);

  const casesRef = useRef(cases);
  const cardsRef = useRef(cards);
  const medCardsRef = useRef(medCards);
  const prefsRef = useRef(prefs);
  casesRef.current = cases;
  cardsRef.current = cards;
  medCardsRef.current = medCards;
  prefsRef.current = prefs;

  const showToast = useCallback((text: string, tone: ToastMessage['tone'] = 'success') => {
    if (toastTimerRef.current) {
      window.clearTimeout(toastTimerRef.current);
    }
    setToast({ id: Date.now(), text, tone });
    toastTimerRef.current = window.setTimeout(() => {
      setToast(null);
    }, 3400);
  }, []);

  // Load latest /data/rotations/*.json metadata (pearls & procedures) without seeding oral questions
  useEffect(() => {
    let active = true;
    loadRotationSeedFiles().then((loaded) => {
      if (!active) return;
      setRotationSeeds(loaded);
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

  useEffect(() => {
    saveLocalCases(cases);
  }, [cases]);

  useEffect(() => {
    saveLocalCards(cards);
  }, [cards]);

  useEffect(() => {
    saveLocalMedCards(medCards);
  }, [medCards]);

  // Sync user data with Firebase Firestore when authenticated
  const performInitialCloudMerge = useCallback(async (uid: string) => {
    setSyncStatus('syncing');
    setSyncError(null);
    try {
      const snapshot = await pullUserSnapshotFromFirestore(uid);

      // Remove any old seed oral-exam cards from Firestore if they were synced in an earlier version
      const legacyCloudSeeds = snapshot.cards.filter((c) => isLegacySeedOralCard(c));
      if (legacyCloudSeeds.length > 0) {
        await Promise.all(
          legacyCloudSeeds.map((c) => deleteCardFromFirestore(uid, c.id).catch(() => undefined))
        );
      }

      // Remove old 9-card `med-default-*` docs from Firestore if synced previously
      const legacyCloudMedDefaults = snapshot.medCards.filter((c) => isLegacyDefaultMedCard(c));
      if (legacyCloudMedDefaults.length > 0) {
        await Promise.all(
          legacyCloudMedDefaults.map((c) =>
            deleteMedCardFromFirestore(uid, c.id).catch(() => undefined)
          )
        );
      }

      const cleanedCloudMedCards = snapshot.medCards.filter((c) => !isLegacyDefaultMedCard(c));
      const mergedCases = mergeCaseLists(casesRef.current, snapshot.cases);
      const mergedCards = mergeCardLists(cardsRef.current, snapshot.cards);
      const mergedMedCards = mergeMedCardLists(medCardsRef.current, cleanedCloudMedCards);

      setCases(mergedCases);
      setCards(mergedCards);
      setMedCards(mergedMedCards);

      if (snapshot.prefs) {
        const cloudTime = new Date(snapshot.prefs.updatedAt || 0).getTime();
        const localTime = new Date(prefsRef.current.updatedAt || 0).getTime();
        if (cloudTime > localTime) {
          setPrefs(snapshot.prefs);
        }
      }

      const cloudCaseIds = new Set(snapshot.cases.map((c) => c.id));
      const cloudCardIds = new Set(snapshot.cards.map((c) => c.id));
      const cloudMedIds = new Set(snapshot.medCards.map((c) => c.id));

      await Promise.all([
        ...mergedCases
          .filter((c) => !cloudCaseIds.has(c.id))
          .map((c) => pushCaseToFirestore(uid, c)),
        ...mergedCards
          .filter((c) => !cloudCardIds.has(c.id))
          .map((c) => pushCardToFirestore(uid, c)),
        ...mergedMedCards
          .filter((c) => !cloudMedIds.has(c.id))
          .map((c) => pushMedCardToFirestore(uid, c)),
        pushPreferencesToFirestore(uid, prefsRef.current),
      ]);

      setSyncStatus('synced');
      setLastSyncedAt(new Date().toISOString());
    } catch (err) {
      const msg = formatFirebaseError(err);
      setSyncError(msg);
      setSyncStatus('error');
      showToast(msg, 'error');
    }
  }, [showToast]);

  // Auth listener + real-time Firestore subscription
  useEffect(() => {
    if (!firebaseReady) {
      setUser(null);
      setSyncStatus('local');
      return;
    }

    completeRedirectSignIn().then((res) => {
      if (res.error) {
        setSyncError(res.error);
        setSyncStatus('error');
        showToast(res.error, 'error');
      }
    });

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
            onCases: (cloudCases, fromServer) => {
              const sorted = [...cloudCases].sort(
                (a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
              );
              setCases((prev) => (fromServer ? sorted : mergeCaseLists(prev, sorted)));
              if (fromServer) {
                setSyncStatus('synced');
                setLastSyncedAt(new Date().toISOString());
              }
            },
            onCards: (cloudCards, fromServer) => {
              const filtered = cloudCards.filter((c) => !isLegacySeedOralCard(c));
              setCards((prev) => (fromServer ? filtered : mergeCardLists(prev, filtered)));
              if (fromServer) {
                setSyncStatus('synced');
                setLastSyncedAt(new Date().toISOString());
              }
            },
            onMedCards: (cloudMedCards, fromServer) => {
              const filtered = cloudMedCards.filter((c) => !isLegacyDefaultMedCard(c));
              const sorted = mergeMedCardLists([], filtered);
              setMedCards((prev) => (fromServer ? sorted : mergeMedCardLists(prev, sorted)));
              if (fromServer) {
                setSyncStatus('synced');
                setLastSyncedAt(new Date().toISOString());
              }
            },
            onPrefs: (cloudPrefs) => {
              setPrefs((prev) => {
                const cloudTs = new Date(cloudPrefs.updatedAt || 0).getTime();
                const prevTs = new Date(prev.updatedAt || 0).getTime();
                return cloudTs > prevTs ? cloudPrefs : prev;
              });
            },
            onError: (err) => {
              const msg = formatFirebaseError(err);
              setSyncError(msg);
              setSyncStatus('error');
            },
          });
        });
      } else {
        setSyncStatus('local');
        setLastSyncedAt(null);
      }
    });

    return () => {
      unsubAuth();
      if (unsubCloud) unsubCloud();
    };
  }, [firebaseReady, performInitialCloudMerge, showToast]);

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
          .then(() => {
            setSyncStatus('synced');
            setSyncError(null);
            setLastSyncedAt(new Date().toISOString());
          })
          .catch((err) => {
            const msg = formatFirebaseError(err);
            setSyncError(msg);
            setSyncStatus('error');
            showToast(`Lỗi đẩy lên Firestore: ${msg}`, 'error');
          });
      }
    },
    [user, showToast]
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
          .then(() => {
            setSyncStatus('synced');
            setSyncError(null);
            setLastSyncedAt(new Date().toISOString());
          })
          .catch((err) => {
            const msg = formatFirebaseError(err);
            setSyncError(msg);
            setSyncStatus('error');
            showToast(`Lỗi đồng bộ thẻ: ${msg}`, 'error');
          });
      }

      showToast('Đã tạo thẻ vấn đáp FSRS mới!');
      return newCard;
    },
    [user, showToast]
  );

  const addCardsBulk = useCallback(
    async (payloads: NewCardPayload[]): Promise<number> => {
      if (payloads.length === 0) return 0;
      const now = new Date();
      const nowIso = now.toISOString();

      const created: OralExamCard[] = payloads.map((payload, idx) => ({
        id: `card-${Date.now()}-${idx}-${Math.random().toString(36).slice(2, 6)}`,
        rotation_id: payload.rotation_id,
        disease_group: payload.disease_group,
        guideline_ref: payload.guideline_ref.trim() || 'Nạp tự động',
        case_vignette: payload.case_vignette.trim() || 'Tình huống lâm sàng nạp tự động.',
        question: payload.question.trim(),
        rubric_must_have: payload.rubric_must_have.map((s) => s.trim()).filter(Boolean),
        red_flags: payload.red_flags.map((s) => s.trim()).filter(Boolean),
        source_case_id: payload.source_case_id,
        createdAt: nowIso,
        updatedAt: nowIso,
        fsrs: createInitialSerializedCard(now),
      }));

      setCards((prev) => [...created, ...prev]);

      if (user) {
        setSyncStatus('syncing');
        try {
          await Promise.all(created.map((c) => pushCardToFirestore(user.uid, c)));
          setSyncStatus('synced');
          setSyncError(null);
          setLastSyncedAt(new Date().toISOString());
        } catch (err) {
          const msg = formatFirebaseError(err);
          setSyncError(msg);
          setSyncStatus('error');
          showToast(`Lỗi đẩy hàng loạt lên Firestore: ${msg}`, 'error');
          return created.length;
        }
      }

      showToast(
        user
          ? `Đã nạp ${created.length} thẻ vấn đáp & đồng bộ lên Firestore!`
          : `Đã nạp ${created.length} thẻ vấn đáp vào kho cục bộ (đăng nhập Google để đồng bộ Firestore).`
      );
      return created.length;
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
          .then(() => {
            setSyncStatus('synced');
            setSyncError(null);
            setLastSyncedAt(new Date().toISOString());
          })
          .catch((err) => {
            const msg = formatFirebaseError(err);
            setSyncError(msg);
            setSyncStatus('error');
          });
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

  const addMedCard = useCallback(
    (payload: NewMedCardPayload): InternalMedCard => {
      const nowIso = new Date().toISOString();
      const created: InternalMedCard = {
        id: `med-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
        title: payload.title.trim(),
        category: payload.category,
        summary: payload.summary.trim(),
        protocolSteps: payload.protocolSteps.map((s) => s.trim()).filter(Boolean),
        egfrNotes: payload.egfrNotes.trim(),
        contraindications: payload.contraindications.map((s) => s.trim()).filter(Boolean),
        tags: payload.tags.map((t) => t.trim()).filter(Boolean),
        pinned: Boolean(payload.pinned),
        createdAt: nowIso,
        updatedAt: nowIso,
      };

      setMedCards((prev) => mergeMedCardLists([created, ...prev], []));
      if (user) {
        setSyncStatus('syncing');
        pushMedCardToFirestore(user.uid, created)
          .then(() => {
            setSyncStatus('synced');
            setSyncError(null);
            setLastSyncedAt(new Date().toISOString());
          })
          .catch((err) => {
            const msg = formatFirebaseError(err);
            setSyncError(msg);
            setSyncStatus('error');
            showToast(`Lỗi đồng bộ thẻ thuốc: ${msg}`, 'error');
          });
      }
      showToast('Đã lưu thẻ thuốc / xử trí trực Nội!');
      return created;
    },
    [user, showToast]
  );

  const addMedCardsBulk = useCallback(
    async (cardsToAdd: InternalMedCard[]): Promise<number> => {
      if (cardsToAdd.length === 0) return 0;
      setMedCards((prev) => mergeMedCardLists([...cardsToAdd, ...prev], []));

      if (user) {
        setSyncStatus('syncing');
        try {
          await Promise.all(cardsToAdd.map((c) => pushMedCardToFirestore(user.uid, c)));
          setSyncStatus('synced');
          setSyncError(null);
          setLastSyncedAt(new Date().toISOString());
        } catch (err) {
          const msg = formatFirebaseError(err);
          setSyncError(msg);
          setSyncStatus('error');
          showToast(`Lỗi đồng bộ thẻ thuốc: ${msg}`, 'error');
          return cardsToAdd.length;
        }
      }

      showToast(
        user
          ? `Đã nạp ${cardsToAdd.length} thẻ thuốc & đồng bộ lên Firestore!`
          : `Đã nạp ${cardsToAdd.length} thẻ thuốc vào máy (đăng nhập Google để đồng bộ Firestore).`
      );
      return cardsToAdd.length;
    },
    [user, showToast]
  );

  const updateMedCard = useCallback(
    (updated: InternalMedCard) => {
      const next: InternalMedCard = {
        ...updated,
        updatedAt: new Date().toISOString(),
      };
      setMedCards((prev) =>
        mergeMedCardLists(
          prev.map((c) => (c.id === next.id ? next : c)),
          []
        )
      );
      if (user) {
        setSyncStatus('syncing');
        pushMedCardToFirestore(user.uid, next)
          .then(() => setSyncStatus('synced'))
          .catch(() => setSyncStatus('error'));
      }
      showToast('Đã cập nhật thẻ thuốc trực Nội!');
    },
    [user, showToast]
  );

  const deleteMedCard = useCallback(
    (medCardId: string) => {
      setMedCards((prev) => prev.filter((c) => c.id !== medCardId));
      if (user) {
        deleteMedCardFromFirestore(user.uid, medCardId).catch(() => undefined);
      }
      showToast('Đã xóa thẻ thuốc.', 'info');
    },
    [user, showToast]
  );

  const togglePinMedCard = useCallback(
    (medCardId: string) => {
      let updatedCard: InternalMedCard | null = null;
      setMedCards((prev) => {
        const mapped = prev.map((c) => {
          if (c.id !== medCardId) return c;
          updatedCard = { ...c, pinned: !c.pinned, updatedAt: new Date().toISOString() };
          return updatedCard;
        });
        return mergeMedCardLists(mapped, []);
      });
      if (user && updatedCard) {
        pushMedCardToFirestore(user.uid, updatedCard).catch(() => undefined);
      }
    },
    [user]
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
      const msg = formatFirebaseError(err);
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

  const openAutoImportModal = useCallback((target: AutoImportTarget) => {
    setAutoImportTarget(target);
  }, []);

  const closeAutoImportModal = useCallback(() => {
    setAutoImportTarget(null);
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
        medCards,
        rotationSeeds,
        addCase,
        updateCaseLesson,
        deleteCase,
        addCard,
        addCardsBulk,
        reviewCard,
        deleteCard,
        addMedCard,
        addMedCardsBulk,
        updateMedCard,
        deleteMedCard,
        togglePinMedCard,
        importBackupData,
        user,
        firebaseReady,
        syncStatus,
        syncError,
        lastSyncedAt,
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
        autoImportTarget,
        openAutoImportModal,
        closeAutoImportModal,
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
