import { WINDOW, type CoralStage, type SkillState } from '../engine/mastery';
import { yearDef } from '../curricula/england-2014/curriculum';
import { BANDS, type Band, type CurriculumId, type LocaleId, type ResidentId, type SkillId, type ToolId } from './types';

/**
 * The device save: several child profiles, each with its own settings and
 * progress per skill (so changing language or curriculum never touches it).
 * Versioned; older versions migrate forward; anything untrusted is checked
 * field by field and falls back to defaults rather than breaking the game.
 * No real names, emails or photos: a nickname (optional) and an animal.
 */
export const SAVE_VERSION = 2;
export const SAVE_KEY = 'inkmath.save';

export interface JobProgress {
  readonly done: number;
  readonly watched: boolean;
}

export interface Placed {
  readonly item: string;
  readonly plot: string;
}

export interface TownState {
  readonly shells: number;
  /** Job rewards built (art names). */
  readonly built: readonly string[];
  /** Build-menu items placed on plots. */
  readonly placed: readonly Placed[];
  readonly freeBuilds: number;
  /** Surprise bottles opened. */
  readonly gifts: number;
}

export interface Profile {
  readonly id: string;
  readonly nickname: string;
  readonly animal: ResidentId;
  readonly curriculum: CurriculumId;
  readonly locale: LocaleId;
  readonly year: number;
  readonly band: Band;
  readonly readToMe: boolean;
  readonly fixedPath: boolean;
  readonly timing: boolean;
  readonly created: number;
  readonly updated: number;
  readonly lastPlayed: number | null;
  /** Seeds this child's items, so a replay never repeats the last one exactly. */
  readonly seed: number;
  readonly skills: Readonly<Record<SkillId, SkillState>>;
  readonly jobs: Readonly<Record<string, JobProgress>>;
  readonly town: TownState;
  readonly residents: readonly ResidentId[];
  readonly tools: readonly ToolId[];
}

export interface SaveData {
  readonly v: number;
  readonly profiles: readonly Profile[];
  readonly active: string | null;
}

export const RESIDENTS: readonly ResidentId[] = ['pearl', 'mo', 'ziggy', 'bubbles', 'shelly', 'sandy'];
/** Who lives in the reef at the start (they ask for help); the others move in later. */
export const FIRST_RESIDENTS: readonly ResidentId[] = ['pearl', 'mo', 'ziggy', 'bubbles'];
const TOOLS: readonly ToolId[] = ['pearl-tape', 'crane'];

export function newSave(): SaveData {
  return { v: SAVE_VERSION, profiles: [], active: null };
}

export function newProfile(o: { id: string; nickname: string; animal: ResidentId; year: number; now: number; seed?: number }): Profile {
  const band = yearDef(o.year)?.band ?? 'r3';
  return {
    id: o.id,
    nickname: o.nickname.slice(0, 16),
    animal: o.animal,
    curriculum: 'england-2014',
    locale: 'en-GB',
    year: o.year,
    band,
    // Narration: on by default up to r3 (Years 1-4), off for r4 (one tap to hear).
    readToMe: band !== 'r4',
    fixedPath: false,
    timing: false,
    created: o.now,
    updated: o.now,
    lastPlayed: null,
    seed: o.seed ?? (o.now % 2147483647),
    skills: {},
    jobs: {},
    town: { shells: 0, built: [], placed: [], freeBuilds: 0, gifts: 0 },
    residents: [...FIRST_RESIDENTS],
    tools: [],
  };
}

export const serializeSave = (s: SaveData): string => JSON.stringify(s);

// ---- validation -----------------------------------------------------------

type Obj = Record<string, unknown>;
const isObj = (x: unknown): x is Obj => typeof x === 'object' && x !== null && !Array.isArray(x);
const num = (x: unknown, def: number, min = 0, max = Number.MAX_SAFE_INTEGER): number =>
  typeof x === 'number' && Number.isFinite(x) && x >= min && x <= max ? x : def;
const int = (x: unknown, def: number, min = 0, max = Number.MAX_SAFE_INTEGER): number => Math.floor(num(x, def, min, max));
const bool = (x: unknown, def: boolean): boolean => (typeof x === 'boolean' ? x : def);
const str = (x: unknown, def: string, maxLen = 64): string => (typeof x === 'string' ? x.slice(0, maxLen) : def);
const oneOf = <T extends string>(x: unknown, all: readonly T[], def: T): T => (all.includes(x as T) ? (x as T) : def);
const listOf = <T extends string>(x: unknown, all: readonly T[]): T[] => (Array.isArray(x) ? [...new Set(x.filter((v): v is T => all.includes(v as T)))] : []);
const strings = (x: unknown, max = 200): string[] => (Array.isArray(x) ? [...new Set(x.filter((v): v is string => typeof v === 'string' && v.length <= 64))].slice(0, max) : []);

export function parseSkillState(x: unknown): SkillState | null {
  if (!isObj(x)) return null;
  const recent = Array.isArray(x.recent) ? x.recent.filter((v): v is boolean => typeof v === 'boolean').slice(-WINDOW) : [];
  const atLevel = Array.isArray(x.atLevel) ? x.atLevel.filter((v): v is boolean => typeof v === 'boolean').slice(-WINDOW) : [];
  const due = x.due === null || x.due === undefined ? null : num(x.due, 0);
  const last = x.last === null || x.last === undefined ? null : num(x.last, 0);
  return {
    level: int(x.level, 0, 0, 20),
    recent,
    atLevel,
    seen: int(x.seen, 0),
    right: int(x.right, 0),
    stage: int(x.stage, 0, 0, 3) as CoralStage,
    due,
    interval: int(x.interval, 0, 0, 10),
    reviews: int(x.reviews, 0),
    last,
  };
}

function parseSkills(x: unknown): Record<SkillId, SkillState> {
  if (!isObj(x)) return {};
  const out: Record<SkillId, SkillState> = {};
  for (const [id, v] of Object.entries(x).slice(0, 500)) {
    const s = parseSkillState(v);
    if (s && id.length <= 64) out[id] = s;
  }
  return out;
}

function parseJobs(x: unknown): Record<string, JobProgress> {
  if (!isObj(x)) return {};
  const out: Record<string, JobProgress> = {};
  for (const [id, v] of Object.entries(x).slice(0, 500)) {
    if (isObj(v) && id.length <= 64) out[id] = { done: int(v.done, 0), watched: bool(v.watched, false) };
  }
  return out;
}

function parseTown(x: unknown): TownState {
  const o = isObj(x) ? x : {};
  const placed = Array.isArray(o.placed)
    ? o.placed.filter((p): p is Obj => isObj(p) && typeof p.item === 'string' && typeof p.plot === 'string').map((p) => ({ item: str(p.item, ''), plot: str(p.plot, '') }))
    : [];
  return { shells: int(o.shells, 0), built: strings(o.built), placed: placed.slice(0, 100), freeBuilds: int(o.freeBuilds, 0, 0, 10), gifts: int(o.gifts, 0) };
}

export function parseProfile(x: unknown): Profile | null {
  if (!isObj(x) || typeof x.id !== 'string' || x.id.length === 0) return null;
  const year = int(x.year, 3, 1, 6);
  const now = num(x.created, 0);
  const base = newProfile({ id: x.id.slice(0, 32), nickname: str(x.nickname, '', 16), animal: oneOf(x.animal, RESIDENTS, 'pearl'), year, now });
  return {
    ...base,
    band: oneOf(x.band, BANDS, base.band),
    readToMe: bool(x.readToMe, base.readToMe),
    fixedPath: bool(x.fixedPath, false),
    timing: bool(x.timing, false),
    updated: num(x.updated, now),
    lastPlayed: x.lastPlayed === null || x.lastPlayed === undefined ? null : num(x.lastPlayed, 0),
    seed: int(x.seed, base.seed),
    skills: parseSkills(x.skills),
    jobs: parseJobs(x.jobs),
    town: parseTown(x.town),
    residents: Array.isArray(x.residents) ? listOf(x.residents, RESIDENTS) : base.residents,
    tools: listOf(x.tools, TOOLS),
  };
}

/** Version 1 (before profiles): one child at the top level. */
function migrateV1(o: Obj): SaveData {
  const child = isObj(o.child) ? o.child : {};
  const p = parseProfile({
    id: 'p1',
    nickname: child.name,
    year: child.year,
    skills: child.skills,
    town: { shells: child.shells },
    jobs: Object.fromEntries(strings(child.done).map((id) => [id, { done: 1, watched: true }])),
  })!;
  return { v: SAVE_VERSION, profiles: [p], active: p.id };
}

export function parseSaveObject(o: unknown): { save: SaveData; problem?: string } {
  if (!isObj(o)) return { save: newSave(), problem: 'not an object' };
  if (o.v === 1) return { save: migrateV1(o) };
  if (o.v !== SAVE_VERSION) return { save: newSave(), problem: `unknown version ${String(o.v)}` };
  if (!Array.isArray(o.profiles)) return { save: newSave(), problem: 'profiles is not a list' };
  const profiles = o.profiles.map(parseProfile).filter((p): p is Profile => p !== null).slice(0, 12);
  const active = typeof o.active === 'string' && profiles.some((p) => p.id === o.active) ? o.active : null;
  return { save: { v: SAVE_VERSION, profiles, active } };
}

export function parseSave(text: string | null): { save: SaveData; problem?: string } {
  if (!text) return { save: newSave(), problem: 'empty' };
  try {
    return parseSaveObject(JSON.parse(text) as unknown);
  } catch (e) {
    return { save: newSave(), problem: e instanceof Error ? e.message : 'unreadable' };
  }
}

// ---- merging two devices --------------------------------------------------

function mergeProfile(a: Profile, b: Profile): Profile {
  const [newer, older] = a.updated >= b.updated ? [a, b] : [b, a];
  const jobs: Record<string, JobProgress> = { ...older.jobs };
  for (const [id, j] of Object.entries(newer.jobs)) {
    const o = jobs[id];
    jobs[id] = o ? { done: Math.max(o.done, j.done), watched: o.watched || j.watched } : j;
  }
  const skills: Record<SkillId, SkillState> = { ...older.skills };
  for (const [id, s] of Object.entries(newer.skills)) {
    const o = skills[id];
    skills[id] = !o || s.seen >= o.seen ? s : o;
  }
  const union = <T>(x: readonly T[], y: readonly T[]): T[] => [...new Set([...x, ...y])];
  return {
    ...newer,
    jobs,
    skills,
    residents: union(newer.residents, older.residents),
    tools: union(newer.tools, older.tools),
    town: { ...newer.town, built: union(newer.town.built, older.town.built) },
  };
}

/** Both devices' profiles; a profile on both keeps the newer settings and the most progress. */
export function mergeSave(a: SaveData, b: SaveData): SaveData {
  const byId = new Map(a.profiles.map((p) => [p.id, p]));
  for (const p of b.profiles) {
    const mine = byId.get(p.id);
    byId.set(p.id, mine ? mergeProfile(mine, p) : p);
  }
  return { v: SAVE_VERSION, profiles: [...byId.values()], active: a.active ?? b.active };
}

/** A new profile id that isn't taken. */
export function nextProfileId(save: SaveData): string {
  for (let i = 1; ; i++) if (!save.profiles.some((p) => p.id === `p${i}`)) return `p${i}`;
}
