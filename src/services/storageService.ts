import { DEFAULT_ACTIVE_ROTATION, type RotationId } from '@/config/rotations';
import type { AnonymizedCaseRecord, OralExamCard, UserPreferences } from '@/types/clinical';

const CASES_KEY = 'ntub_anonymized_cases_v1';
const CARDS_KEY = 'ntub_fsrs_cards_v1';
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

export function loadLocalCards(): OralExamCard[] | null {
  try {
    const raw = localStorage.getItem(CARDS_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? (parsed as OralExamCard[]) : null;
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
    map.set(item.id, item);
  }
  for (const cloudCard of cloudList) {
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
