import { CONVENTIONS } from '../curricula/england-2014/curriculum';
import { createRng, mixSeed } from '../core/rng';
import type { Profile } from '../core/save';
import type { ChapterDef, Given, Item, JobDef, ModelSpec, SkillId, TextRef } from '../core/types';
import { getSkill } from '../skills';
import { isRight, rightGiven } from './answer';
import { newSkillState, recordAnswer, type SkillState } from './mastery';
import { planPlay, type PlanStep } from './scheduler';

/**
 * One job, start to end: watch (first time only) → try (2-3 guided items, the
 * model always on) → play (adaptive, with review mixed in) → done. Pure: every
 * step returns a new run. The UI draws `run.item`; the learner bot plays it too.
 */
export type Phase = 'watch' | 'try' | 'play' | 'done';
export const TRY_ITEMS = 2;
const TRY_MAX = 3;
/** Similar items brought back after misses, at most, per job. */
const RETRIES = 2;
const PRAISE = 6;

export interface AnswerLog {
  readonly skill: SkillId;
  readonly level: number;
  readonly correct: boolean;
  readonly review: boolean;
  readonly phase: Phase;
  readonly item: Item;
}

export interface JobRun {
  readonly job: JobDef;
  readonly chapter: ChapterDef;
  readonly finale: boolean;
  readonly phase: Phase;
  readonly plan: readonly PlanStep[];
  /** Index in the try items or the play plan. */
  readonly step: number;
  readonly tries: number;
  readonly missedTry: boolean;
  readonly retries: number;
  readonly item: Item | null;
  readonly skills: Readonly<Record<SkillId, SkillState>>;
  readonly log: readonly AnswerLog[];
  readonly seed: number;
  readonly fixedPath: boolean;
  readonly locale: Profile['locale'];
}

export interface Feedback {
  readonly correct: boolean;
  readonly right: Given;
  readonly explain: TextRef;
  readonly praise: TextRef;
  /** The picture model, always shown after an answer. */
  readonly model: ModelSpec;
  readonly item: Item;
}

export interface RunSetup {
  readonly job: JobDef;
  readonly chapter: ChapterDef;
  readonly profile: Profile;
  readonly now: number;
  readonly seed: number;
}

function stateOf(run: Pick<JobRun, 'skills'>, id: SkillId): SkillState {
  return run.skills[id] ?? newSkillState();
}

function makeItem(run: Omit<JobRun, 'item'>, skillId: SkillId, salt: number, forceModel: boolean, level?: number): Item {
  const skill = getSkill(skillId);
  const lvl = Math.min(level ?? stateOf(run, skillId).level, skill.levels - 1);
  const rng = createRng(mixSeed(run.seed, salt, run.log.length));
  const item = skill.generate(lvl, rng, { limits: run.job.limits, conventions: CONVENTIONS, locale: run.locale });
  // After a miss the picture model comes back for the next item of that skill (design: "Learning engine").
  const missedLast = stateOf(run, skillId).recent.at(-1) === false;
  return forceModel || missedLast ? { ...item, model: { ...item.model, show: true } } : item;
}

function withItem(run: Omit<JobRun, 'item'>): JobRun {
  if (run.phase === 'done') return { ...run, item: null };
  if (run.phase === 'watch') return { ...run, item: makeItem(run, run.job.skills[0]!, 1, true, 0) };
  if (run.phase === 'try') return { ...run, item: makeItem(run, run.job.skills[run.step % run.job.skills.length]!, 2 + run.step, true) };
  const step = run.plan[run.step]!;
  return { ...run, item: makeItem(run, step.skill, 100 + run.step, false) };
}

export function startRun(s: RunSetup): JobRun {
  const finale = s.chapter.finale.id === s.job.id;
  const progress = s.profile.jobs[s.job.id];
  const firstTime = !progress || progress.done === 0;
  const phase: Phase = firstTime ? (progress?.watched ? 'try' : 'watch') : 'play';
  const skills: Record<SkillId, SkillState> = {};
  for (const id of new Set([...s.job.skills, ...Object.keys(s.profile.skills)])) skills[id] = s.profile.skills[id] ?? newSkillState();
  const plan = planPlay({ job: s.job, skills, now: s.now, rng: createRng(mixSeed(s.seed, 7)), finale });
  return withItem({
    job: s.job,
    chapter: s.chapter,
    finale,
    phase,
    plan,
    step: 0,
    tries: 0,
    missedTry: false,
    retries: 0,
    skills,
    log: [],
    seed: s.seed,
    fixedPath: s.profile.fixedPath,
    locale: s.profile.locale,
  });
}

/** After the worked example: on to the guided tries. */
export function watched(run: JobRun): JobRun {
  if (run.phase !== 'watch') return run;
  return withItem({ ...run, phase: 'try', step: 0 });
}

export function answer(run: JobRun, given: Given, now: number): { run: JobRun; feedback: Feedback } {
  const item = run.item;
  if (!item || run.phase === 'done' || run.phase === 'watch') throw new Error(`answer: nothing to answer in phase ${run.phase}`);
  const correct = isRight(item.answer, given);
  const review = run.phase === 'play' && (run.plan[run.step]?.review ?? false);
  const skill = getSkill(item.skill);
  const skills = { ...run.skills, [item.skill]: recordAnswer(stateOf(run, item.skill), skill, correct, now, { fixedPath: run.fixedPath, review }) };
  const log = [...run.log, { skill: item.skill, level: item.level, correct, review, phase: run.phase, item }];
  const feedback: Feedback = {
    correct,
    right: rightGiven(item.answer),
    explain: item.explain,
    praise: { key: `run.right.${(run.seed + log.length) % PRAISE}` },
    model: { ...item.model, show: true },
    item,
  };
  if (run.phase === 'try') {
    const missedTry = run.missedTry || !correct;
    const tries = run.tries + 1;
    const goal = Math.min(TRY_MAX, TRY_ITEMS + (missedTry ? 1 : 0));
    const next = tries >= goal ? { phase: 'play' as const, step: 0 } : { phase: 'try' as const, step: run.step + 1 };
    return { run: withItem({ ...run, ...next, tries, missedTry, skills, log }), feedback };
  }
  let plan = run.plan;
  let retries = run.retries;
  if (!correct && retries < RETRIES) {
    const at = Math.min(run.step + 2, plan.length);
    plan = [...plan.slice(0, at), { skill: item.skill, review: false }, ...plan.slice(at)];
    retries++;
  }
  const step = run.step + 1;
  const phase = step >= plan.length ? 'done' : 'play';
  return { run: withItem({ ...run, phase, step, plan, retries, skills, log }), feedback };
}

/** Progress through the job for the pearl dots: [done, total]. */
export function runProgress(run: JobRun): [number, number] {
  if (run.phase === 'watch' || run.phase === 'try') return [0, run.plan.length];
  return [run.step, run.plan.length];
}
