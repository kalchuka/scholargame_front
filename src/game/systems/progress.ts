import { dedupeQuestions, shuffle } from './questionPlan';
import type { Question } from './questionPlan';
import type { DifficultyLevel, SubjectId } from '../content/registry';

const STORAGE_KEY = 'sabelandia_progress_v1';

type LevelRecord = {
  seen: string[];
  missed: string[];
  bestAccuracy: number | null;
};

type ProgressStore = Record<string, LevelRecord>;

function readStore(): ProgressStore {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw);
    return parsed && typeof parsed === 'object' ? parsed : {};
  } catch {
    return {};
  }
}

function writeStore(store: ProgressStore) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(store));
  } catch {}
}

function keyOf(subjectId: SubjectId, level: DifficultyLevel): string {
  return `${subjectId}:${level}`;
}

export function getLevelProgress(subjectId: SubjectId, level: DifficultyLevel): { bestAccuracy: number | null; seenCount: number } {
  const rec = readStore()[keyOf(subjectId, level)];
  if (!rec) return { bestAccuracy: null, seenCount: 0 };
  return {
    bestAccuracy: typeof rec.bestAccuracy === 'number' ? rec.bestAccuracy : null,
    seenCount: Array.isArray(rec.seen) ? rec.seen.length : 0
  };
}

/**
 * Smart no-repeat sampling:
 * 1) Prioritize previously missed questions (spaced repetition)
 * 2) Fill with unseen questions so consecutive runs don't repeat
 * 3) If all 30 have been seen, fill remaining slots from shuffled seen pool
 */
export function pickQuestionsForRun(
  subjectId: SubjectId,
  level: DifficultyLevel,
  pool: readonly Question[],
  count: number
): Question[] {
  const uniquePool = dedupeQuestions(pool);
  const target = Math.min(count, uniquePool.length);
  const rec = readStore()[keyOf(subjectId, level)];
  const seenSet = new Set(rec?.seen ?? []);
  const missedSet = new Set(rec?.missed ?? []);

  const missed = shuffle(uniquePool.filter(q => missedSet.has(q.id)));
  const unseen = shuffle(uniquePool.filter(q => !seenSet.has(q.id) && !missedSet.has(q.id)));
  const seen = shuffle(uniquePool.filter(q => seenSet.has(q.id) && !missedSet.has(q.id)));

  // Cap missed review to at most 40% of the run so fresh questions always dominate,
  // and guarantee zero repeated questions within the sampled run.
  const missedCap = Math.max(1, Math.floor(target * 0.4));
  const picked = dedupeQuestions([
    ...missed.slice(0, missedCap),
    ...unseen,
    ...missed.slice(missedCap),
    ...seen
  ]);
  return shuffle(picked.slice(0, target));
}

export function recordRunProgress(
  subjectId: SubjectId,
  level: DifficultyLevel,
  answeredIds: Iterable<string>,
  missedIds: Iterable<string>,
  accuracy: number,
  poolSize = 30
) {
  const store = readStore();
  const key = keyOf(subjectId, level);
  const prev = store[key] ?? { seen: [], missed: [], bestAccuracy: null };

  // Normalize sorting item IDs ("q-id/item-id" -> "q-id") so question-level IDs match the bank.
  const baseId = (id: string) => id.split('/')[0];
  const seenSet = new Set(prev.seen);
  const missedSet = new Set(prev.missed);

  for (const raw of answeredIds) {
    const id = baseId(raw);
    seenSet.add(id);
    missedSet.delete(id);
  }
  for (const raw of missedIds) {
    const id = baseId(raw);
    seenSet.add(id);
    missedSet.add(id);
  }

  // Once the player has seen every question in the 30-question pool, reset seen for a fresh cycle while keeping bestAccuracy.
  const seen = seenSet.size >= poolSize ? [] : [...seenSet];
  const bestAccuracy = prev.bestAccuracy === null ? accuracy : Math.max(prev.bestAccuracy, accuracy);

  store[key] = {
    seen,
    missed: [...missedSet],
    bestAccuracy
  };
  writeStore(store);
}
