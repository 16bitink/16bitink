import { settingsOf } from '../audio/soundSettings';
import { SPECK } from '../design/species';
import { BODY_SIZE_KEY, BODY_SIZES, EYE_LOOKS, INKS, PART_KINDS, PATTERNS, TIERS, TRIMS, type BodySize, type CellDesign, type EyeLook, type InkName, type PartKind, type Pattern, type Tier, type Trim, type Unlocked } from '../design/types';
import { validate } from '../design/validate';
import { CH1_LEVELS } from '../level/index';
import { bossDrops, type LevelDef, type RewardDef } from '../level/types';
import { COLONY_PARTS, designKeys, EARNABLE_EYES, EARNABLE_TRIMS, grant, partKey, START_COLONY, START_EYES, START_INKS, START_PATTERNS, START_SEEN, START_TRIMS, START_UNLOCKED, unionColony, unionEyes, unionInks, unionPatterns, unionTrims, unionUnlocked, type Colony, type Owned } from './unlocks';

export { START_UNLOCKED };

/**
 * InkCell's save: the parts found (highest tier per kind), the DNA bank, the
 * cell design that carries across levels, the levels cleared and sound.
 * Versioned JSON in host.storage; the account copy merges with mergeSave:
 * the union of unlocks and cleared levels, and the bank and design of the
 * copy changed last, so no device ever loses a part or a level.
 */
export const SAVE_KEY = 'inkcell.save';
export const SAVE_VERSION = 1;

export interface SaveData {
  readonly v: number;
  readonly unlocked: Unlocked;
  /** Inks earned (teal to start) and patterns earned (plain to start): rewards of cleared levels. */
  readonly inks: readonly InkName[];
  readonly patterns: readonly Pattern[];
  /** Earned eye looks (beyond the four free ones) and membrane trims. */
  readonly eyes: readonly EyeLook[];
  readonly trims: readonly Trim[];
  /** Chapter 5's colony rewards (sisters that stay, copy your look, share your parts). */
  readonly colony: Colony;
  /** Largest body size unlocked (1; 2 from Captain Zoe, 3 from Mossy). Missing in older saves = 1, plus what cleared levels owe. */
  readonly bodySize: BodySize;
  /** Keys of owned things the player has looked at in the editor (the rest wear a "new" mark). */
  readonly seen: readonly string[];
  readonly dna: number;
  readonly design: CellDesign;
  /** When the bank or design last changed (ms since 1970): the newer copy's wins a merge. */
  readonly at: number;
  /** Level numbers cleared, sorted. */
  readonly done: readonly number[];
  /** The effects switch (before music had its own, the one switch for everything). */
  readonly sound: boolean;
  /** The music and ambient-bed switch. */
  readonly music: boolean;
}

/** The two switches of a stored save; an old save's one switch carries to both (see settingsOf). */
const settingsParts = (x: Obj): { sound: boolean; music: boolean } => {
  const s = settingsOf(x);
  return { sound: s.effects, music: s.music };
};

export const newSave = (): SaveData => ({ v: SAVE_VERSION, unlocked: START_UNLOCKED, inks: START_INKS, patterns: START_PATTERNS, eyes: START_EYES, trims: START_TRIMS, colony: START_COLONY, bodySize: 1, seen: START_SEEN, dna: 0, design: SPECK, at: 0, done: [], sound: true, music: true });

export interface Loaded {
  readonly save: SaveData;
  readonly problem: string | null;
}

type Obj = Readonly<Record<string, unknown>>;
const isObj = (x: unknown): x is Obj => typeof x === 'object' && x !== null && !Array.isArray(x);
const isTier = (x: unknown): x is Tier => (TIERS as readonly unknown[]).includes(x);

function parseUnlocked(x: unknown): Unlocked {
  const out: Partial<Record<PartKind, Tier>> = { ...START_UNLOCKED };
  if (!isObj(x)) return out;
  for (const kind of PART_KINDS) {
    const t = x[kind];
    if (isTier(t)) out[kind] = Math.max(out[kind] ?? 0, t) as Tier;
  }
  return out;
}

const parseDone = (x: unknown): number[] =>
  Array.isArray(x) ? [...new Set(x.filter((n): n is number => Number.isInteger(n) && n >= 1 && n <= 200))].sort((a, b) => a - b) : [];

const parseList = <T extends string>(x: unknown, all: readonly T[], start: readonly T[]): T[] =>
  all.filter((k) => start.includes(k) || (Array.isArray(x) && x.includes(k)));

/** The owned things of this save (what the editor and validate see). */
export const ownedOf = (s: Pick<SaveData, 'unlocked' | 'inks' | 'patterns' | 'eyes' | 'trims' | 'colony' | 'bodySize'>): Owned => ({ unlocked: s.unlocked, inks: s.inks, patterns: s.patterns, eyes: s.eyes, trims: s.trims, colony: s.colony, bodySize: s.bodySize });

const parseBodySize = (x: unknown): BodySize => ((BODY_SIZES as readonly unknown[]).includes(x) ? (x as BodySize) : 1);

const parseColony = (x: unknown): Colony => {
  if (!isObj(x)) return START_COLONY;
  const size = typeof x.size === 'number' && Number.isFinite(x.size) ? Math.max(0, Math.min(3, Math.floor(x.size))) : 0;
  const parts = (COLONY_PARTS as readonly unknown[]).includes(x.parts) ? (x.parts as Colony['parts']) : 'none';
  return { size, look: x.look === true, parts };
};

/**
 * The saved design if it is valid with what is owned, else the same design
 * in the starting ink and pattern when only those were locked, else Speck.
 */
function parseDesign(x: unknown, o: Owned): CellDesign {
  const cos = { inks: o.inks, patterns: o.patterns, eyes: o.eyes, trims: o.trims, bodySize: o.bodySize };
  const r = validate(x, o.unlocked, cos);
  if (r.ok) return r.design;
  if (isObj(x)) {
    const ink = o.inks.includes(x.ink as InkName) ? x.ink : START_INKS[0];
    const pattern = o.patterns.includes(x.pattern as Pattern) ? x.pattern : START_PATTERNS[0];
    const eyeOk = (EYE_LOOKS as readonly unknown[]).includes(x.eyes) && (!EARNABLE_EYES.includes(x.eyes as EyeLook) || o.eyes.includes(x.eyes as EyeLook));
    const eyes = eyeOk ? x.eyes : undefined;
    const trim = (TRIMS as readonly unknown[]).includes(x.trim) && (x.trim === 'none' || o.trims.includes(x.trim as Trim)) ? x.trim : undefined;
    const size = parseBodySize(x.size) <= o.bodySize ? x.size : undefined;
    const again = validate({ ...x, ink, pattern, eyes, trim, size }, o.unlocked, cos);
    if (again.ok) return again.design;
  }
  return SPECK;
}

/** What a cleared level gave: its win-card reward plus the mutations that drop in it (parts come only from drops, owner 2026-11-30). */
export function clearedGives(level: Pick<LevelDef, 'reward' | 'steps' | 'bossDrop'> | undefined): RewardDef | undefined {
  if (!level) return undefined;
  const all = [...level.steps.flatMap((st) => st.rings ?? []), ...bossDrops(level)];
  const drops = all.flatMap((r) => (r.part === BODY_SIZE_KEY ? [] : [{ kind: r.part as PartKind, tier: r.tier }]));
  const size = Math.max(level.reward?.bodySize ?? 1, ...all.filter((r) => r.part === BODY_SIZE_KEY).map((r) => r.tier)) as BodySize;
  return { ...level.reward, parts: [...(level.reward?.parts ?? []), ...drops], ...(size > 1 ? { bodySize: size } : {}) };
}

/** Rewards and drops of the cleared levels in the bundled chapter: what an older save is owed. */
function earnedBy(done: readonly number[]): Owned {
  return done.reduce<Owned>((o, n) => grant(o, clearedGives(CH1_LEVELS[n - 1] as LevelDef | undefined)), { unlocked: START_UNLOCKED, inks: START_INKS, patterns: START_PATTERNS, eyes: START_EYES, trims: START_TRIMS, colony: START_COLONY, bodySize: 1 });
}

/** Keys already looked at; an older save has seen what its cell wears, everything else is new to it. */
function parseSeen(x: unknown, design: CellDesign, o: Owned, migrated: boolean): string[] {
  const keys = new Set<string>(START_SEEN);
  if (Array.isArray(x)) for (const k of x) if (typeof k === 'string' && k.length < 40) keys.add(k);
  if (migrated) for (const p of design.parts) if (p.tier === o.unlocked[p.kind]) keys.add(partKey(p.kind, p.tier));
  if (migrated) designKeys(design).filter((k) => !k.startsWith('part:')).forEach((k) => keys.add(k));
  return [...keys].slice(0, 100);
}

/** Reads a save object (already JSON-parsed, untrusted). */
export function parseSaveObject(x: unknown): Loaded {
  if (!isObj(x) || x.v !== SAVE_VERSION) return { save: newSave(), problem: 'save has another version' };
  const done = parseDone(x.done);
  const owed = Array.isArray(x.inks) && Array.isArray(x.patterns) ? null : earnedBy(done); // an older save: give it what its cleared levels pay
  const unlocked = owed ? unionUnlocked(parseUnlocked(x.unlocked), owed.unlocked) : parseUnlocked(x.unlocked);
  const inks = parseList(x.inks, INKS, owed ? [...START_INKS, ...owed.inks] : START_INKS);
  const patterns = parseList(x.patterns, PATTERNS, owed ? [...START_PATTERNS, ...owed.patterns] : START_PATTERNS);
  const eyes = parseList(x.eyes, EARNABLE_EYES, START_EYES);
  const trims = parseList(x.trims, EARNABLE_TRIMS, START_TRIMS);
  const colony = parseColony(x.colony);
  const bodySize = Math.max(parseBodySize(x.bodySize), owed?.bodySize ?? 1) as BodySize;
  const owned: Owned = { unlocked, inks, patterns, eyes, trims, colony, bodySize };
  const design = parseDesign(x.design, owned);
  const dna = typeof x.dna === 'number' && Number.isFinite(x.dna) && x.dna >= 0 ? Math.floor(x.dna) : 0;
  const at = typeof x.at === 'number' && Number.isFinite(x.at) && x.at >= 0 ? x.at : 0;
  return {
    save: { v: SAVE_VERSION, unlocked, inks, patterns, eyes, trims, colony, bodySize, seen: parseSeen(x.seen, design, owned, owed !== null), dna, design, at, done, ...settingsParts(x) },
    problem: null,
  };
}

/** Reads a stored save; anything unreadable gives a fresh save and says why. Never throws. */
export function parseSave(raw: string | null): Loaded {
  if (!raw) return { save: newSave(), problem: null };
  try {
    return parseSaveObject(JSON.parse(raw));
  } catch {
    return { save: newSave(), problem: 'save is not JSON' };
  }
}

export const serializeSave = (s: SaveData): string => JSON.stringify(s);

/** Union of unlocks (highest tier) and cleared levels; bank and design from the newer copy; sound stays `mine`. */
export function mergeSave(mine: SaveData, theirs: SaveData): SaveData {
  const unlocked = unionUnlocked(mine.unlocked, theirs.unlocked);
  const inks = unionInks(mine.inks, theirs.inks);
  const patterns = unionPatterns(mine.patterns, theirs.patterns);
  const eyes = unionEyes(mine.eyes, theirs.eyes);
  const trims = unionTrims(mine.trims, theirs.trims);
  const colony = unionColony(mine.colony, theirs.colony);
  const bodySize = Math.max(mine.bodySize, theirs.bodySize) as BodySize;
  const newer = theirs.at > mine.at ? theirs : mine;
  return {
    ...mine,
    unlocked,
    inks,
    patterns,
    eyes,
    trims,
    colony,
    bodySize,
    seen: [...new Set([...mine.seen, ...theirs.seen])],
    dna: newer.dna,
    design: parseDesign(newer.design, { unlocked, inks, patterns, eyes, trims, colony, bodySize }),
    at: newer.at,
    done: parseDone([...mine.done, ...theirs.done]),
  };
}

/** A gene ring collected: the part's tier (or the body size, kind 'body') only ever rises. */
export function recordRing(s: SaveData, kind: string, tier: number): SaveData {
  if (kind === BODY_SIZE_KEY) return (BODY_SIZES as readonly number[]).includes(tier) && tier > s.bodySize ? { ...s, bodySize: tier as BodySize } : s;
  if (!(PART_KINDS as readonly string[]).includes(kind) || !isTier(tier)) return s;
  const k = kind as PartKind;
  if ((s.unlocked[k] ?? 0) >= tier) return s;
  return { ...s, unlocked: { ...s.unlocked, [k]: tier } };
}

/** A level won: its reward goes to the editor (idempotent). */
export function recordReward(s: SaveData, reward: RewardDef | undefined): SaveData {
  const o = grant(ownedOf(s), reward);
  return JSON.stringify(o) === JSON.stringify(ownedOf(s)) ? s : { ...s, unlocked: o.unlocked, inks: [...o.inks], patterns: [...o.patterns], eyes: [...o.eyes], trims: [...o.trims], colony: o.colony, bodySize: o.bodySize };
}

/** A level that carries a reward (the paid chapters' LevelDefs fit). */
export interface RewardLevel {
  readonly number: number;
  readonly reward?: RewardDef;
}

/**
 * Pays again the rewards of every cleared level in `levels` (idempotent): the paid chapters load after the
 * save, and an account copy from another device may have cleared levels this one never paid.
 */
export function replayRewards(s: SaveData, levels: readonly RewardLevel[]): SaveData {
  return levels.reduce((acc, l) => (acc.done.includes(l.number) ? recordReward(acc, l.reward) : acc), s);
}

/** The player has looked at these (the editor opened with them in its tray or look tab). */
export function recordSeen(s: SaveData, keys: readonly string[]): SaveData {
  const fresh = keys.filter((k) => !s.seen.includes(k));
  return fresh.length ? { ...s, seen: [...s.seen, ...fresh] } : s;
}

/** DNA earned in a level goes into the bank (won or not: meals were eaten). */
export function recordDna(s: SaveData, earned: number, now: number): SaveData {
  const add = Math.max(0, Math.floor(earned));
  return add ? { ...s, dna: s.dna + add, at: now } : s;
}

export function recordClear(s: SaveData, n: number): SaveData {
  return s.done.includes(n) ? s : { ...s, done: parseDone([...s.done, n]) };
}

/** The editor's result: the new design and the bank after paying (or refunding) the difference. */
export function recordDesign(s: SaveData, design: CellDesign, dna: number, now: number, viewed: readonly string[] = []): SaveData {
  return recordSeen({ ...s, design, dna: Math.max(0, Math.floor(dna)), at: now }, viewed);
}

export const cleared = (s: SaveData, n: number): boolean => s.done.includes(n);

/** Whether level `n` (1-based, running) can be played: the first, or the one after a cleared one. */
export const levelOpen = (s: SaveData, n: number, allOpen = false): boolean => allOpen || n === 1 || cleared(s, n - 1) || cleared(s, n);
