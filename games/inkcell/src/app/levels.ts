/**
 * Chapter 1's levels as the screens need them (number, name, intro, goal),
 * read from src/level's CH1_LEVELS (texts fall back to the design doc's
 * table for levels not built yet, which can't be started). Paid chapters
 * come later through host.loadContent (see installPaidChapters).
 */

export interface LevelMeta {
  readonly id: string;
  /** Running level number: chapter 2's first is 11. */
  readonly n: number;
  readonly chapter: number;
  readonly name: string;
  readonly intro: string;
  readonly goal: string;
  /** Gene ring this level hides, if any (part kind). */
  readonly ring?: string;
  readonly boss?: boolean;
  /** Twists the play scene shows (raindrops, weeds). */
  readonly rain?: boolean;
  /** The level has a Divide button. */
  readonly divide?: boolean;
}

export interface LevelEntry {
  readonly meta: LevelMeta;
  /** The LevelDef handed to createSim (opaque here), or null while the level is not built. */
  readonly def: unknown;
}

export const LEVELS_PER_CHAPTER = 10;
export const CHAPTER_NAMES = ['Puddle', 'Tide Pool', 'Hot Spring', 'Winter Pond', 'The Old Lake'] as const;
export const CHAPTER_BLURBS = [
  'A rain puddle on a garden path.',
  'A rock pool by the sea. The tide pulls in and out.',
  'A warm mineral spring with bubbling vents.',
  'Under the ice, where the cold slows everyone.',
  'The deep lake, where your colony becomes something new.',
] as const;

const m = (n: number, name: string, goal: string, intro: string, extra: Partial<LevelMeta> = {}): LevelMeta =>
  ({ id: `ch1-${n}`, n, chapter: 1, name, intro, goal, divide: n >= 4, ...extra });

/** The design doc's chapter 1, used when src/level has not landed (or lacks a field). */
export const CH1_FALLBACK: readonly LevelMeta[] = [
  m(1, 'First Bites', 'Eat 12 green beads and grow one step', 'A drop of puddle water, and you: a speck. Swim towards the green beads and eat.'),
  m(2, 'Company', 'Grow two steps', 'Nippers hunt in this drop. Keep your hearts: dodge their jaws and keep eating.'),
  m(3, 'The Mutation', 'Pop a Puffball and collect its mutation', 'Some cells carry a mutation. Pop one and swim through the strand to unlock a new part.', { ring: 'jaws' }),
  m(4, 'Divide', 'Divide once, add jaws, grow two steps', 'Eat until the Divide button glows. Your daughter cell can wear the jaws you found.'),
  m(5, 'Raindrops', 'Eat 5 pollen grains the rain brings and grow two steps', 'Rain on the puddle! Each drop is bigger than your whole world. Its wave brings golden pollen and knocks Nippers silly.', { rain: true }),
  m(6, 'Spiky Business', 'Collect the spike mutation and pop 3 Nippers', 'Puffballs keep their spikes to themselves. Take one mutation and turn the tables.', { ring: 'spike' }),
  m(7, 'Keep Up', 'Escape the Blob and collect the whip tail mutation', 'A Blob is drifting through the drop, swallowing anything smaller. Stay ahead of it.', { ring: 'whip' }),
  m(8, 'Crowded', 'Grow four steps in a busy drop', 'Everyone is here today. Use everything you have.'),
  m(9, 'Through the Weeds', 'Collect the eyespot mutation', 'Algae strands fill the water. Find the eyespot mutation somewhere in the weeds.', { ring: 'eyespot' }),
  m(10, 'Whirly', 'Survive Whirly, then bite its tail when it tires', 'Whirly the rotifer spins its crown and pulls the whole drop in. Wait for it to tire.', { boss: true }),
];

import { CH1_LEVELS, validateLevel } from '../level/index';

const isObj = (x: unknown): x is Record<string, unknown> => typeof x === 'object' && x !== null && !Array.isArray(x);
const str = (x: unknown): string | undefined => (typeof x === 'string' && x.trim() ? x : undefined);

function goalText(def: Record<string, unknown>): string | undefined {
  const g = def.goal;
  if (typeof g === 'string') return g;
  if (isObj(g)) return str(g.text);
  return undefined;
}

/** Chapter 1: the real level files merged over the fallback texts. */
export function chapterOne(): readonly LevelEntry[] {
  const defs: readonly unknown[] = CH1_LEVELS;
  return CH1_FALLBACK.map((fb, i) => {
    const def = defs?.[i];
    if (!isObj(def)) return { meta: fb, def: null };
    const goal = isObj(def.goal) ? def.goal : {};
    const ring = goal.kind === 'ring' && typeof goal.part === 'string' ? goal.part : fb.ring;
    const meta: LevelMeta = {
      ...fb,
      id: str(def.id) ?? fb.id,
      n: typeof def.number === 'number' ? def.number : fb.n,
      name: str(def.name) ?? fb.name,
      intro: str(def.intro) ?? fb.intro,
      goal: goalText(def) ?? fb.goal,
      ...(ring ? { ring } : {}),
      boss: isObj(def.boss) || fb.boss === true,
      divide: isObj(def.divide),
      rain: Array.isArray(def.twists) && def.twists.some((t) => isObj(t) && t.kind === 'rain'),
    };
    return { meta, def };
  });
}

/** Screen texts of a validated level (shared by chapter 1 and the paid chapters). */
function metaOf(def: Record<string, unknown>, fb: LevelMeta): LevelMeta {
  const goal = isObj(def.goal) ? def.goal : {};
  const subs = goal.kind === 'all' && Array.isArray(goal.goals) ? goal.goals.filter(isObj) : [goal];
  const ringGoal = subs.find((g) => g.kind === 'ring' && typeof g.part === 'string');
  const ring = ringGoal ? (ringGoal.part as string) : fb.ring;
  return {
    ...fb,
    id: str(def.id) ?? fb.id,
    n: typeof def.number === 'number' ? def.number : fb.n,
    chapter: typeof def.chapter === 'number' ? def.chapter : fb.chapter,
    name: str(def.name) ?? fb.name,
    intro: str(def.intro) ?? fb.intro,
    goal: goalText(def) ?? fb.goal,
    ...(ring ? { ring } : {}),
    boss: isObj(def.boss) || fb.boss === true,
    divide: isObj(def.divide),
    rain: Array.isArray(def.twists) && def.twists.some((t) => isObj(t) && t.kind === 'rain'),
  };
}

/**
 * Chapters 2-5 (paid): host.loadContent returns the list of LevelDefs
 * (games/inkcell/content/paid.ts, served to owners only). Every level goes
 * through validateLevel; a bad one is skipped and logged, the rest still
 * play. Levels not in the payload stay "coming soon".
 */
export function installPaidChapters(payload: unknown): readonly LevelEntry[] {
  if (!Array.isArray(payload)) {
    if (payload !== undefined && payload !== null) console.warn('[inkcell] paid content is not a list; ignored');
    return [];
  }
  const out: LevelEntry[] = [];
  for (const raw of payload) {
    const r = validateLevel(raw);
    if (!r.ok) {
      const id = isObj(raw) ? String(raw.id ?? raw.number ?? '?') : '?';
      console.warn(`[inkcell] skipped paid level ${id}: ${r.errors.slice(0, 3).join('; ')}`);
      continue;
    }
    const def = r.level as unknown as Record<string, unknown>;
    if (r.level.chapter < 2 || out.some((e) => e.meta.n === r.level.number)) continue; // chapter 1 is bundled; no duplicates
    const fb: LevelMeta = { id: r.level.id, n: r.level.number, chapter: r.level.chapter, name: r.level.name, intro: r.level.intro, goal: '' };
    out.push({ meta: metaOf(def, fb), def: r.level });
  }
  return out.sort((a, b) => a.meta.n - b.meta.n);
}
