import type { KeyValueStore } from '@16bitink/game-sdk';

export type { KeyValueStore };

export interface LevelRecord {
  readonly bestScore: number;
  readonly blots: number;
}

export interface SaveData {
  readonly version: 1;
  readonly levels: Readonly<Record<string, LevelRecord>>;
  /** Creatures met so far (ids), which unlocks their page in the fish guide. */
  readonly seen: readonly string[];
}

export const SAVE_KEY = 'inkfish:save';
/** Daily dives' ids (levels/daily.ts): they never count as campaign progress. */
const DAILY_PREFIX = 'daily-';
const EMPTY: SaveData = { version: 1, levels: {}, seen: [] };
/** Sanity caps on untrusted storage: more creatures than exist, longer ids than any. */
const MAX_SEEN = 400;
const MAX_ID = 40;


function isRecord(value: unknown): value is LevelRecord {
  if (typeof value !== 'object' || value === null) return false;
  const v = value as Record<string, unknown>;
  return typeof v.bestScore === 'number' && typeof v.blots === 'number';
}

/** Parses untrusted storage content; anything malformed is dropped. */
export function parseSave(raw: string | null): SaveData {
  if (!raw) return EMPTY;
  try {
    return parseSaveValue(JSON.parse(raw));
  } catch {
    return EMPTY;
  }
}

/** Validates an untrusted, already-parsed save (local storage or the player's account). */
export function parseSaveValue(data: unknown): SaveData {
  if (typeof data !== 'object' || data === null) return EMPTY;
  const levels = (data as { levels?: unknown }).levels;
  if (typeof levels !== 'object' || levels === null) return EMPTY;
  const valid = Object.entries(levels).filter(([id, rec]) => isRecord(rec) && !id.startsWith(DAILY_PREFIX));
  const seen = (data as { seen?: unknown }).seen;
  const ids = Array.isArray(seen) ? seen.filter((id): id is string => typeof id === 'string' && id.length <= MAX_ID).slice(0, MAX_SEEN) : [];
  return { version: 1, levels: Object.fromEntries(valid) as Record<string, LevelRecord>, seen: [...new Set(ids)] };
}

/**
 * Two copies of progress combined (this device and another): every level
 * either finished, with the better score and blots, and every creature
 * either met. Progress only grows, so merging never loses any.
 */
export function mergeSaves(a: SaveData, b: SaveData): SaveData {
  const levels: Record<string, LevelRecord> = { ...a.levels };
  for (const [id, rec] of Object.entries(b.levels)) {
    const prev = levels[id];
    levels[id] = prev ? { bestScore: Math.max(prev.bestScore, rec.bestScore), blots: Math.max(prev.blots, rec.blots) } : rec;
  }
  return { version: 1, levels, seen: [...new Set([...a.seen, ...b.seen])].slice(0, MAX_SEEN) };
}

/** Whether `a` already holds everything in `b` (so saving `b` over `a` would add nothing). */
export function covers(a: SaveData, b: SaveData): boolean {
  const seen = new Set(a.seen);
  return b.seen.every((id) => seen.has(id)) && Object.entries(b.levels).every(([id, rec]) => {
    const mine = a.levels[id];
    return mine !== undefined && mine.bestScore >= rec.bestScore && mine.blots >= rec.blots;
  });
}

/** A campaign win saved (best score and blots kept). A daily dive never writes campaign progress: the save comes back as it was. */
export function recordResult(save: SaveData, levelId: string, score: number, blots: number): SaveData {
  if (levelId.startsWith(DAILY_PREFIX)) return save;
  const prev = save.levels[levelId];
  const next: LevelRecord = {
    bestScore: Math.max(prev?.bestScore ?? 0, score),
    blots: Math.max(prev?.blots ?? 0, blots),
  };
  return { ...save, levels: { ...save.levels, [levelId]: next } };
}

/** Adds newly met creatures; returns the same save when nothing is new. */
export function markSeen(save: SaveData, ids: Iterable<string>): SaveData {
  const known = new Set(save.seen);
  const fresh = [...new Set(ids)].filter((id) => !known.has(id));
  return fresh.length ? { ...save, seen: [...save.seen, ...fresh] } : save;
}

/** Levels open in order; `allOpen` (local dev flag) skips the progress requirement, not the level list. */
export function isLevelOpen(save: SaveData, orderedIds: readonly string[], levelId: string, allOpen = false): boolean {
  const index = orderedIds.indexOf(levelId);
  if (index <= 0) return index === 0;
  if (allOpen) return true;
  return save.levels[orderedIds[index - 1]!] !== undefined;
}

/** Where the game opens: a new player goes straight into level 1, everyone else to the map. */
export type FirstScreen = { readonly scene: 'Game'; readonly data: { readonly levelIndex: 0 } } | { readonly scene: 'Menu' };

/**
 * A player who hasn't finished a level yet has nothing to choose on the map
 * but level 1, and first-time players who met the map instead often left
 * there, so they start in the level.
 */
export function firstScreen(save: SaveData): FirstScreen {
  return Object.keys(save.levels).length === 0 ? { scene: 'Game', data: { levelIndex: 0 } } : { scene: 'Menu' };
}

export function loadSave(store: KeyValueStore | undefined): SaveData {
  try {
    return parseSave(store?.getItem(SAVE_KEY) ?? null);
  } catch {
    return EMPTY;
  }
}

export function persistSave(store: KeyValueStore | undefined, save: SaveData): void {
  try {
    store?.setItem(SAVE_KEY, JSON.stringify(save));
  } catch (err) {
    // Private mode / quota: progress just won't persist this session.
    console.warn('[inkfish] could not persist save', err);
  }
}
