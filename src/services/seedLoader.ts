import ngoai2 from '../../data/rotations/ngoai-2.json';
import ngoai3 from '../../data/rotations/ngoai-3.json';
import ngoai4 from '../../data/rotations/ngoai-4.json';
import ngoai5 from '../../data/rotations/ngoai-5.json';
import ngoai6 from '../../data/rotations/ngoai-6.json';
import ngoaiGanLongNguc from '../../data/rotations/ngoai-gan-long-nguc.json';
import noi1 from '../../data/rotations/noi-1.json';
import noi2 from '../../data/rotations/noi-2.json';
import noi4 from '../../data/rotations/noi-4.json';
import xa1 from '../../data/rotations/xa-1.json';
import xa2 from '../../data/rotations/xa-2.json';
import xa3 from '../../data/rotations/xa-3.json';

import { ROTATIONS } from '@/config/rotations';
import { createInitialSerializedCard } from '@/services/fsrsService';
import type { AnonymizedCaseRecord, OralExamCard, RotationSeedFile } from '@/types/clinical';

const BUNDLED_SEEDS: RotationSeedFile[] = [
  ngoai2 as RotationSeedFile,
  ngoai3 as RotationSeedFile,
  ngoai4 as RotationSeedFile,
  ngoai5 as RotationSeedFile,
  ngoai6 as RotationSeedFile,
  ngoaiGanLongNguc as RotationSeedFile,
  noi1 as RotationSeedFile,
  noi2 as RotationSeedFile,
  noi4 as RotationSeedFile,
  xa1 as RotationSeedFile,
  xa2 as RotationSeedFile,
  xa3 as RotationSeedFile,
];

/**
 * Loads the 12 rotation JSON files from `/data/rotations/*.json` with instant offline fallback
 * to the bundled JSON copies so PWA first-load works even in hospital basements with no signal.
 */
export async function loadRotationSeedFiles(): Promise<RotationSeedFile[]> {
  try {
    const results = await Promise.all(
      ROTATIONS.map(async (rot, idx) => {
        try {
          const base = import.meta.env.BASE_URL.replace(/\/+$/, '');
          const dataUrl = `${base}${rot.dataFile}`;
          const response = await fetch(dataUrl, { cache: 'no-cache' });
          if (!response.ok) return BUNDLED_SEEDS[idx];
          return (await response.json()) as RotationSeedFile;
        } catch {
          return BUNDLED_SEEDS[idx];
        }
      })
    );
    return results;
  } catch {
    return BUNDLED_SEEDS;
  }
}

export function buildSeedCards(seedFiles: RotationSeedFile[]): OralExamCard[] {
  const now = new Date();
  const nowIso = now.toISOString();
  const cards: OralExamCard[] = [];

  for (const file of seedFiles) {
    for (const q of file.sample_questions ?? []) {
      cards.push({
        id: q.id,
        rotation_id: q.rotation_id,
        disease_group: q.disease_group,
        guideline_ref: q.guideline_ref,
        case_vignette: q.case_vignette,
        question: q.question,
        rubric_must_have: q.rubric_must_have,
        red_flags: q.red_flags,
        isSeed: true,
        createdAt: nowIso,
        updatedAt: nowIso,
        fsrs: createInitialSerializedCard(now),
      });
    }
  }

  return cards;
}

export function buildSeedCases(seedFiles: RotationSeedFile[]): AnonymizedCaseRecord[] {
  const cases: AnonymizedCaseRecord[] = [];
  for (const file of seedFiles) {
    if (Array.isArray(file.sample_cases)) {
      cases.push(...file.sample_cases);
    }
  }
  return cases;
}

export function getBundledSeedsSync(): RotationSeedFile[] {
  return BUNDLED_SEEDS;
}
