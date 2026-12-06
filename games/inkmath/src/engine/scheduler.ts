import { int, shuffled, type Rng } from '../core/rng';
import type { JobDef, SkillId } from '../core/types';
import { isSecure, type SkillState } from './mastery';
import { isDue } from './spacing';

/** Items in a job's play phase (design: 6-10), and in a finale. */
export const PLAY_ITEMS = 8;
export const FINALE_ITEMS = 10;
/** Share of review items from older, secure skills (design: 20-30%). */
export const REVIEW_SHARE = 0.25;
/** New skills a child meets in one session (design: 2-4 new item types). */
export const NEW_PER_SESSION = 4;

export interface PlanStep {
  readonly skill: SkillId;
  readonly review: boolean;
}

export interface PlanInput {
  readonly job: JobDef;
  readonly skills: Readonly<Record<SkillId, SkillState>>;
  readonly now: number;
  readonly rng: Rng;
  readonly finale: boolean;
}

/** Secure skills outside the job, due ones first (oldest due first), then the longest unseen. */
export function reviewPool(job: JobDef, skills: Readonly<Record<SkillId, SkillState>>, now: number): SkillId[] {
  const pool = Object.entries(skills).filter(([id, s]) => !job.skills.includes(id) && isSecure(s));
  const due = pool.filter(([, s]) => isDue(s, now)).sort(([, a], [, b]) => (a.due ?? 0) - (b.due ?? 0));
  const rest = pool.filter(([, s]) => !isDue(s, now)).sort(([, a], [, b]) => (a.last ?? 0) - (b.last ?? 0));
  return [...due, ...rest].map(([id]) => id);
}

/** What the play phase asks, in order: the job's skills, with review mixed in (never first). */
export function planPlay(input: PlanInput): PlanStep[] {
  const { job, skills, now, rng, finale } = input;
  const n = finale ? FINALE_ITEMS : PLAY_ITEMS;
  const pool = finale ? [] : reviewPool(job, skills, now);
  const reviews = pool.length ? Math.round(n * REVIEW_SHARE) : 0;
  const slots = new Set<number>();
  while (slots.size < reviews) slots.add(int(rng, 2, n - 1));
  const order = shuffled(rng, job.skills);
  const plan: PlanStep[] = [];
  let r = 0;
  let k = 0;
  for (let i = 0; i < n; i++) {
    if (slots.has(i)) plan.push({ skill: pool[r++ % pool.length]!, review: true });
    else plan.push({ skill: order[k++ % order.length]!, review: false });
  }
  return plan;
}

/** The job's skills this child has never practised. */
export function newSkillsIn(job: JobDef, skills: Readonly<Record<SkillId, SkillState>>): SkillId[] {
  return job.skills.filter((s) => !skills[s] || skills[s].seen === 0);
}

/** Whether a job fits today's new-skill budget; jobs with nothing new always do. */
export function canStartJob(job: JobDef, skills: Readonly<Record<SkillId, SkillState>>, newToday: readonly SkillId[]): boolean {
  const fresh = newSkillsIn(job, skills).filter((s) => !newToday.includes(s));
  return fresh.length === 0 || newToday.length + fresh.length <= NEW_PER_SESSION;
}
