import { createRng, mixSeed, type Rng } from '../src/core/rng';
import { newProfile, type Profile } from '../src/core/save';
import type { Item, JobDef } from '../src/core/types';
import { YEAR3, jobsOf } from '../src/curricula/england-2014/year3';
import { rightGiven, wrongGiven } from '../src/engine/answer';
import { answer, startRun, watched, type AnswerLog } from '../src/engine/jobRun';
import { finishJob } from '../src/engine/progress';
import { canStartJob, newSkillsIn } from '../src/engine/scheduler';
import { DAY_MS } from '../src/engine/spacing';

/**
 * The learner bot: simulated Year 3 children play chapters 1-2 through the real
 * job runner, a session a day, two jobs a session. Each child answers right with
 * a chance from an item-response model:
 *
 *   p = guess + (1 - guess - slip) * sigmoid(K * (ability - difficulty))
 *   difficulty = item level - 0.7 when the picture model is shown
 *   ability = the child's base + a per-skill offset (±0.5) + 0.04 per item practised (max +1.2)
 *
 * so the engine, not the bot, has to find each child's level. `guess` is 1/options
 * for choices and 0.05 otherwise; slip 0.03.
 */
export const CHILDREN = ['weak', 'typical', 'strong'] as const;
export type Child = (typeof CHILDREN)[number];
const BASE: Record<Child, number> = { weak: 0.6, typical: 1.9, strong: 3.4 };
const K = 1.5;
const SLIP = 0.03;
const LEARN = 0.04;
const LEARN_MAX = 1.2;
/** Answers of a skill that count as warm-up (placement by playing): left out of accuracy. */
export const WARMUP = 5;
const JOBS_PER_SESSION = 2;

export interface BotReport {
  /** Mean accuracy after warm-up, per child, per job (over all seeds). */
  readonly accuracy: Record<Child, Record<string, number>>;
  readonly overall: Record<Child, number>;
  readonly items: Record<Child, number>;
  readonly levels: Record<Child, Record<string, number>>;
  readonly unfinished: Record<Child, string[]>;
  readonly outOfLimits: string[];
  readonly sessions: Record<Child, number>;
}

const sigmoid = (x: number): number => 1 / (1 + Math.exp(-x));

function pRight(item: Item, ability: number): number {
  const difficulty = item.level - (item.model.show ? 0.7 : 0);
  const guess = item.answer.kind === 'choice' ? 1 / item.answer.options.length : 0.05;
  return guess + (1 - guess - SLIP) * sigmoid(K * (ability - difficulty));
}

function checkLimits(item: Item, job: JobDef, out: string[]): void {
  for (const n of item.numbers) {
    if (n < job.limits.min || n > job.limits.max || !Number.isInteger(n)) out.push(`${job.id}: ${item.skill} L${item.level} shows ${n}`);
  }
}

interface ChildRun {
  readonly logs: { job: string; log: AnswerLog; warm: boolean }[];
  readonly unfinished: string[];
  readonly sessions: number;
}

function playChild(child: Child, seed: number, outOfLimits: string[]): ChildRun {
  const rng: Rng = createRng(mixSeed(seed, CHILDREN.indexOf(child)));
  const offsets = new Map<string, number>();
  const practised = new Map<string, number>();
  const ability = (skill: string): number => {
    if (!offsets.has(skill)) offsets.set(skill, (rng() - 0.5));
    return BASE[child] + offsets.get(skill)! + Math.min(LEARN_MAX, (practised.get(skill) ?? 0) * LEARN);
  };
  let now = Date.UTC(2026, 11, 7, 16);
  let profile: Profile = newProfile({ id: 'bot', nickname: '', animal: 'pearl', year: 3, now, seed });
  const todo = jobsOf(YEAR3);
  const logs: ChildRun['logs'] = [];
  const seenCount = new Map<string, number>();
  let sessions = 0;
  for (; sessions < 60 && todo.some(({ job }) => !profile.jobs[job.id]?.done); sessions++) {
    const newToday: string[] = [];
    let played = 0;
    for (const { chapter, job } of todo) {
      if (played >= JOBS_PER_SESSION) break;
      if (profile.jobs[job.id]?.done) continue;
      if (!canStartJob(job, profile.skills, newToday)) break;
      newToday.push(...newSkillsIn(job, profile.skills));
      let run = startRun({ job, chapter, profile, now, seed: mixSeed(seed, sessions, played) });
      if (run.item) checkLimits(run.item, job, outOfLimits);
      run = watched(run);
      for (let guard = 0; run.phase !== 'done' && guard < 200; guard++) {
        const item = run.item!;
        checkLimits(item, job, outOfLimits);
        const ok = rng() < pRight(item, ability(item.skill));
        const res = answer(run, ok ? rightGiven(item.answer) : wrongGiven(item.answer, rng), now);
        const count = (seenCount.get(item.skill) ?? 0) + 1;
        seenCount.set(item.skill, count);
        practised.set(item.skill, (practised.get(item.skill) ?? 0) + 1);
        logs.push({ job: job.id, log: res.run.log.at(-1)!, warm: count <= WARMUP || res.run.log.at(-1)!.phase === 'try' });
        run = res.run;
        now += 20_000;
      }
      profile = finishJob(profile, run, now);
      played++;
    }
    now += (sessions % 4 === 3 ? 3 : 1) * DAY_MS;
  }
  return { logs, unfinished: todo.filter(({ job }) => !profile.jobs[job.id]?.done).map(({ job }) => job.id), sessions };
}

export function runBot(opts: { seeds: number }): BotReport {
  const outOfLimits: string[] = [];
  const accuracy = {} as Record<Child, Record<string, number>>;
  const overall = {} as Record<Child, number>;
  const items = {} as Record<Child, number>;
  const levels = {} as Record<Child, Record<string, number>>;
  const unfinished = {} as Record<Child, string[]>;
  const sessions = {} as Record<Child, number>;
  for (const child of CHILDREN) {
    const right = new Map<string, number>();
    const total = new Map<string, number>();
    const lvl = new Map<string, number[]>();
    let all = 0;
    let allRight = 0;
    let count = 0;
    const missing = new Set<string>();
    let sess = 0;
    for (let s = 1; s <= opts.seeds; s++) {
      const r = playChild(child, s * 101, outOfLimits);
      r.unfinished.forEach((j) => missing.add(j));
      sess += r.sessions;
      for (const { job, log, warm } of r.logs) {
        count++;
        if (warm) continue;
        total.set(job, (total.get(job) ?? 0) + 1);
        right.set(job, (right.get(job) ?? 0) + (log.correct ? 1 : 0));
        all++;
        allRight += log.correct ? 1 : 0;
        if (!log.review) lvl.set(job, [...(lvl.get(job) ?? []), log.level]);
      }
    }
    accuracy[child] = Object.fromEntries([...total.keys()].map((j) => [j, right.get(j)! / total.get(j)!]));
    levels[child] = Object.fromEntries([...lvl.entries()].map(([j, ls]) => [j, ls.reduce((a, b) => a + b, 0) / ls.length]));
    overall[child] = all ? allRight / all : 0;
    items[child] = count / opts.seeds;
    unfinished[child] = [...missing];
    sessions[child] = sess / opts.seeds;
  }
  return { accuracy, overall, items, levels, unfinished, outOfLimits: [...new Set(outOfLimits)].slice(0, 20), sessions };
}

const pct = (x: number): string => `${Math.round(x * 100)}%`.padStart(4);

export function main(args: readonly string[]): string {
  const i = args.indexOf('--seeds');
  const seeds = i >= 0 ? Number(args[i + 1]) : 30;
  const r = runBot({ seeds });
  const jobs = jobsOf(YEAR3).map(({ job }) => job.id);
  const lines = [`Learner bot: ${seeds} simulated children of each kind, chapters 1-2, accuracy after warm-up (first ${WARMUP} answers of each skill and the tries left out)`, ''];
  lines.push(`${'job'.padEnd(16)}${CHILDREN.map((c) => `${c.padStart(9)} (lvl)`).join('')}`);
  for (const j of jobs) lines.push(`${j.padEnd(16)}${CHILDREN.map((c) => `${pct(r.accuracy[c][j] ?? 0).padStart(9)} (${(r.levels[c][j] ?? 0).toFixed(1)})`).join('')}`);
  lines.push('');
  for (const c of CHILDREN) lines.push(`${c}: overall ${pct(r.overall[c])}, ${r.items[c].toFixed(0)} answers, ${r.sessions[c].toFixed(1)} sessions, unfinished: ${r.unfinished[c].join(', ') || 'none'}`);
  lines.push(`items outside limits: ${r.outOfLimits.length ? r.outOfLimits.join('; ') : 'none'}`);
  return lines.join('\n');
}
