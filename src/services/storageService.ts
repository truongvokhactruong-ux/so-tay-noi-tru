import { DEFAULT_ACTIVE_ROTATION, type RotationId } from '@/config/rotations';
import type {
  AnonymizedCaseRecord,
  InternalMedCard,
  OralExamCard,
  UserPreferences,
} from '@/types/clinical';

const CASES_KEY = 'ntub_anonymized_cases_v1';
const CARDS_KEY = 'ntub_fsrs_cards_v1';
const MED_CARDS_KEY = 'ntub_internal_med_cards_v1';
const PREFS_KEY = 'ntub_user_prefs_v1';

export function loadLocalCases(): AnonymizedCaseRecord[] | null {
  try {
    const raw = localStorage.getItem(CASES_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? (parsed as AnonymizedCaseRecord[]) : null;
  } catch {
    return null;
  }
}

export function saveLocalCases(cases: AnonymizedCaseRecord[]): void {
  try {
    localStorage.setItem(CASES_KEY, JSON.stringify(cases));
  } catch {
    // quota error fallback
  }
}

export function isLegacySeedOralCard(card: OralExamCard): boolean {
  return Boolean(card.isSeed || card.id.startsWith('seed-q'));
}

export function loadLocalCards(): OralExamCard[] | null {
  try {
    const raw = localStorage.getItem(CARDS_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return null;
    // Strip any previously cached default seed questions so only user-added/imported cards remain
    return (parsed as OralExamCard[]).filter((c) => !isLegacySeedOralCard(c));
  } catch {
    return null;
  }
}

export function saveLocalCards(cards: OralExamCard[]): void {
  try {
    localStorage.setItem(CARDS_KEY, JSON.stringify(cards));
  } catch {
    // quota error fallback
  }
}

export function isLegacyDefaultMedCard(card: InternalMedCard): boolean {
  return card.id.startsWith('med-default-');
}

export function loadLocalMedCards(): InternalMedCard[] | null {
  try {
    const raw = localStorage.getItem(MED_CARDS_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return null;
    return parsed as InternalMedCard[];
  } catch {
    return null;
  }
}

export function saveLocalMedCards(cards: InternalMedCard[]): void {
  try {
    localStorage.setItem(MED_CARDS_KEY, JSON.stringify(cards));
  } catch {
    // quota error fallback
  }
}

export function loadLocalPreferences(): UserPreferences {
  try {
    const raw = localStorage.getItem(PREFS_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as Partial<UserPreferences>;
      return {
        activeRotationId: (parsed.activeRotationId as RotationId) || DEFAULT_ACTIVE_ROTATION,
        theme: parsed.theme === 'light' ? 'light' : 'dark',
        updatedAt: parsed.updatedAt || new Date().toISOString(),
      };
    }
  } catch {
    // ignore
  }
  return {
    activeRotationId: DEFAULT_ACTIVE_ROTATION,
    theme: 'dark',
    updatedAt: new Date().toISOString(),
  };
}

export function saveLocalPreferences(prefs: UserPreferences): void {
  try {
    localStorage.setItem(PREFS_KEY, JSON.stringify(prefs));
  } catch {
    // ignore
  }
}

export function mergeCaseLists(
  localList: AnonymizedCaseRecord[],
  cloudList: AnonymizedCaseRecord[]
): AnonymizedCaseRecord[] {
  const map = new Map<string, AnonymizedCaseRecord>();
  for (const item of localList) {
    map.set(item.id, item);
  }
  for (const item of cloudList) {
    map.set(item.id, item);
  }
  return Array.from(map.values()).sort(
    (a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
  );
}

export function mergeCardLists(localList: OralExamCard[], cloudList: OralExamCard[]): OralExamCard[] {
  const map = new Map<string, OralExamCard>();
  for (const item of localList) {
    if (!isLegacySeedOralCard(item)) {
      map.set(item.id, item);
    }
  }
  for (const cloudCard of cloudList) {
    if (isLegacySeedOralCard(cloudCard)) continue;
    const existing = map.get(cloudCard.id);
    if (!existing) {
      map.set(cloudCard.id, cloudCard);
      continue;
    }
    const existingTime = new Date(existing.updatedAt || 0).getTime();
    const cloudTime = new Date(cloudCard.updatedAt || 0).getTime();
    if (cloudTime >= existingTime || cloudCard.fsrs.reps > existing.fsrs.reps) {
      map.set(cloudCard.id, cloudCard);
    }
  }
  return Array.from(map.values());
}

export function mergeMedCardLists(
  localList: InternalMedCard[],
  cloudList: InternalMedCard[]
): InternalMedCard[] {
  const map = new Map<string, InternalMedCard>();
  for (const item of localList) {
    map.set(item.id, item);
  }
  for (const cloudItem of cloudList) {
    const existing = map.get(cloudItem.id);
    if (!existing) {
      map.set(cloudItem.id, cloudItem);
      continue;
    }
    const existingTime = new Date(existing.updatedAt || 0).getTime();
    const cloudTime = new Date(cloudItem.updatedAt || 0).getTime();
    if (cloudTime >= existingTime) {
      map.set(cloudItem.id, cloudItem);
    }
  }
  return Array.from(map.values()).sort((a, b) => {
    if (a.pinned !== b.pinned) return a.pinned ? -1 : 1;
    return new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime();
  });
}
