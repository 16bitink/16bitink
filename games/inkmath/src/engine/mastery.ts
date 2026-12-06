import { afterReview, firstDue } from './spacing';

/**
 * Per child, per skill: a level (difficulty step) that moves to keep the child
 * near 85% right, and a coral stage for the map that only ever grows.
 * All of it runs on the device; `fixedPath` turns the adapting off.
 */
export const WINDOW = 10;
/** Right answers in a row at one level before stepping up (about 84% at balance). */
export const UP_STREAK = 4;
/** Misses among the last few answers at one level that step down. */
export const DOWN_MISSES = 2;
const DOWN_LOOK = 4;
/** On a new level, a miss in its first few items steps straight back (it didn't click yet). */
export const PROBATION = 3;
/** Step up only while the recent window is on target. */
const UP_ACC = 0.75;
/** The first answers move a level each way: placement by playing, not a test. */
export const FAST_START = 3;
/** Fixed path: one level up every this many items. */
export const FIXED_STEP = 4;
/** Secure: this many answers in the window, this share right, at the skill's secure level. */
const SECURE_MIN = 8;
const SECURE_ACC = 0.8;
const GOLD_REVIEWS = 3;

/** 0 seed, 1 growing, 2 secure, 3 gold. */
export type CoralStage = 0 | 1 | 2 | 3;

export interface SkillState {
  readonly level: number;
  readonly recent: readonly boolean[];
  /** Answers since arriving at this level (last few). */
  readonly atLevel: readonly boolean[];
  readonly seen: number;
  readonly right: number;
  readonly stage: CoralStage;
  readonly due: number | null;
  readonly interval: number;
  readonly reviews: number;
  readonly last: number | null;
}

export interface SkillShape {
  readonly levels: number;
  readonly secureLevel: number;
}

export function newSkillState(level = 0): SkillState {
  return { level, recent: [], atLevel: [], seen: 0, right: 0, stage: 0, due: null, interval: 0, reviews: 0, last: null };
}

export function accuracy(s: SkillState): number {
  return s.recent.length === 0 ? 0 : s.recent.filter(Boolean).length / s.recent.length;
}

function nextLevel(s: SkillState, skill: SkillShape, correct: boolean, fixedPath: boolean, atLevel: readonly boolean[]): number {
  const top = skill.levels - 1;
  if (fixedPath) return atLevel.length >= FIXED_STEP ? Math.min(s.level + 1, top) : s.level;
  if (s.seen < FAST_START) return correct ? Math.min(s.level + 1, top) : Math.max(s.level - 1, 0);
  const tail = atLevel.slice(-UP_STREAK);
  const window = [...s.recent, correct].slice(-WINDOW);
  const onTarget = window.filter(Boolean).length / window.length >= UP_ACC;
  if (correct && tail.length >= UP_STREAK && tail.every(Boolean) && onTarget) return Math.min(s.level + 1, top);
  if (correct) return s.level;
  const probation = atLevel.length <= PROBATION && s.level > 0;
  if (probation || atLevel.slice(-DOWN_LOOK).filter((x) => !x).length >= DOWN_MISSES) return Math.max(s.level - 1, 0);
  return s.level;
}

function computedStage(s: SkillState, skill: SkillShape): CoralStage {
  const secure = s.recent.length >= SECURE_MIN && accuracy(s) >= SECURE_ACC && s.level >= skill.secureLevel;
  if (s.stage >= 2 && s.reviews >= GOLD_REVIEWS) return 3;
  if (secure) return 2;
  return s.seen > 0 ? 1 : 0;
}

/** One answer: new level, window, coral stage and review date. Returns a new state. */
export function recordAnswer(
  s: SkillState,
  skill: SkillShape,
  correct: boolean,
  now: number,
  opts: { readonly fixedPath: boolean; readonly review: boolean },
): SkillState {
  const recent = [...s.recent, correct].slice(-WINDOW);
  const grown = [...s.atLevel, correct];
  const level = opts.review ? s.level : nextLevel(s, skill, correct, opts.fixedPath, grown);
  const atLevel = level === s.level ? grown.slice(-WINDOW) : [];
  const spaced = opts.review && s.stage >= 2 ? afterReview(s, correct, now) : { interval: s.interval, due: s.due };
  const reviews = s.reviews + (opts.review && correct && s.stage >= 2 ? 1 : 0);
  const next: SkillState = { ...s, level, recent, atLevel, seen: s.seen + 1, right: s.right + (correct ? 1 : 0), last: now, reviews, ...spaced };
  const stage = Math.max(s.stage, computedStage(next, skill)) as CoralStage;
  const due = stage >= 2 && s.stage < 2 ? firstDue(now) : next.due;
  return { ...next, stage, due };
}

export function coralStage(s: SkillState | undefined): CoralStage {
  return s ? s.stage : 0;
}

/** Secure skills may be mixed and reviewed. */
export function isSecure(s: SkillState | undefined): boolean {
  return coralStage(s) >= 2;
}
