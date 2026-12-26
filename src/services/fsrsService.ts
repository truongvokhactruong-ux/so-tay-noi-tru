import {
  createEmptyCard,
  fsrs,
  generatorParameters,
  Rating,
  State,
  type Card,
} from 'ts-fsrs';
import type { OralExamCard, SerializedFsrsCard } from '@/types/clinical';

export type FsrsGrade = Rating.Again | Rating.Hard | Rating.Good | Rating.Easy;

/**
 * 3-year residency FSRS scheduler (2026–2029):
 * - Target retention: 90%
 * - Maximum interval: 1095 days (3 years)
 * - Fuzz enabled to distribute review workload evenly across shifts
 */
const params = generatorParameters({
  request_retention: 0.9,
  maximum_interval: 1095,
  enable_fuzz: true,
});

const scheduler = fsrs(params);

export interface RatingPreviewOption {
  rating: FsrsGrade;
  label: string;
  shortHint: string;
  intervalLabel: string;
  colorClass: string;
}

export function fromFsrsCard(card: Card): SerializedFsrsCard {
  const withSteps = card as Card & { learning_steps?: number };
  return {
    due: card.due instanceof Date ? card.due.toISOString() : new Date(card.due).toISOString(),
    stability: card.stability,
    difficulty: card.difficulty,
    elapsed_days: card.elapsed_days,
    scheduled_days: card.scheduled_days,
    reps: card.reps,
    lapses: card.lapses,
    state: card.state,
    learning_steps: typeof withSteps.learning_steps === 'number' ? withSteps.learning_steps : 0,
    last_review: card.last_review
      ? card.last_review instanceof Date
        ? card.last_review.toISOString()
        : new Date(card.last_review).toISOString()
      : undefined,
  };
}

export function toFsrsCard(serialized: SerializedFsrsCard): Card {
  const base = createEmptyCard(new Date(serialized.due));
  return {
    ...base,
    due: new Date(serialized.due),
    stability: serialized.stability,
    difficulty: serialized.difficulty,
    elapsed_days: serialized.elapsed_days,
    scheduled_days: serialized.scheduled_days,
    reps: serialized.reps,
    lapses: serialized.lapses,
    state: serialized.state as State,
    last_review: serialized.last_review ? new Date(serialized.last_review) : undefined,
  };
}

export function createInitialSerializedCard(now = new Date()): SerializedFsrsCard {
  const empty = createEmptyCard(now);
  return fromFsrsCard(empty);
}

export function formatIntervalVietnamese(nextDue: Date, now: Date): string {
  const diffMs = Math.max(0, nextDue.getTime() - now.getTime());
  const minutes = Math.round(diffMs / 60000);
  if (minutes < 60) {
    return `${Math.max(1, minutes)} phút`;
  }
  const hours = Math.round(diffMs / 3600000);
  if (hours < 24) {
    return `${hours} giờ`;
  }
  const days = Math.round(diffMs / 86400000);
  if (days < 30) {
    return `${days} ngày`;
  }
  if (days < 365) {
    const months = Math.round((days / 30) * 10) / 10;
    return `${months} tháng`;
  }
  const years = Math.round((days / 365) * 10) / 10;
  return `${years} năm`;
}

export function previewFsrsRatings(
  serialized: SerializedFsrsCard,
  now = new Date()
): RatingPreviewOption[] {
  const card = toFsrsCard(serialized);
  const outcomes = scheduler.repeat(card, now);

  return [
    {
      rating: Rating.Again,
      label: 'Quên',
      shortHint: 'Ôn lại ngay',
      intervalLabel: formatIntervalVietnamese(outcomes[Rating.Again].card.due, now),
      colorClass:
        'bg-rose-500/15 text-rose-600 dark:text-rose-300 border-rose-500/40 active:bg-rose-500/25',
    },
    {
      rating: Rating.Hard,
      label: 'Khó',
      shortHint: 'Nhớ mơ hồ',
      intervalLabel: formatIntervalVietnamese(outcomes[Rating.Hard].card.due, now),
      colorClass:
        'bg-amber-500/15 text-amber-700 dark:text-amber-300 border-amber-500/40 active:bg-amber-500/25',
    },
    {
      rating: Rating.Good,
      label: 'Đạt',
      shortHint: 'Đủ ý chính',
      intervalLabel: formatIntervalVietnamese(outcomes[Rating.Good].card.due, now),
      colorClass:
        'bg-teal-500/15 text-teal-700 dark:text-teal-300 border-teal-500/40 active:bg-teal-500/25',
    },
    {
      rating: Rating.Easy,
      label: 'Thành thạo',
      shortHint: 'Phản xạ nhanh',
      intervalLabel: formatIntervalVietnamese(outcomes[Rating.Easy].card.due, now),
      colorClass:
        'bg-sky-500/15 text-sky-700 dark:text-sky-300 border-sky-500/40 active:bg-sky-500/25',
    },
  ];
}

export function applyFsrsReview(
  serialized: SerializedFsrsCard,
  rating: FsrsGrade,
  now = new Date()
): SerializedFsrsCard {
  const card = toFsrsCard(serialized);
  const result = scheduler.repeat(card, now)[rating];
  return fromFsrsCard(result.card);
}

export function isCardDue(card: OralExamCard, now = new Date()): boolean {
  return new Date(card.fsrs.due).getTime() <= now.getTime();
}

export function getCardStateLabel(state: number): string {
  switch (state) {
    case State.New:
      return 'Thẻ mới';
    case State.Learning:
      return 'Đang học';
    case State.Review:
      return 'Ôn tập';
    case State.Relearning:
      return 'Học lại';
    default:
      return 'Thẻ mới';
  }
}

export function formatDueSummary(dueIso: string, now = new Date()): string {
  const dueDate = new Date(dueIso);
  if (dueDate.getTime() <= now.getTime()) {
    return 'Đến hạn hôm nay';
  }
  return `Ôn lại sau ${formatIntervalVietnamese(dueDate, now)}`;
}

export { Rating };
