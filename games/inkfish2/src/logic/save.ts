import { mergeIdentity, readIdentity, writeIdentity, type Identity } from '../party/me';
import { mergeSea, readSea, type SeaSave } from '../sea/seaSave';

/** Progress: which levels are finished, and which pearls were found in each. It only ever grows. */
export interface SaveData {
  readonly version: 1;
  readonly levels: Readonly<Record<string, { readonly pearls: readonly number[] }>>;
  /** The fish of the open sea. It travels with the account; on the device it has its own place. */
  readonly sea?: SeaSave;
  /** Your name, fish and colour with friends. The same. */
  readonly who?: Identity;
}
export interface Store {
  getItem(key: string): string | null;
  setItem(key: string, value: string): void;
}

export const SAVE_KEY = 'inkfish2:save';
export const EMPTY: SaveData = { version: 1, levels: {} };
/** Sanity cap on untrusted storage. */
const MAX_PEARLS = 12;

const isPearl = (n: unknown): n is number => typeof n === 'number' && Number.isInteger(n) && n >= 0 && n < MAX_PEARLS;

/** Reads untrusted storage; anything malformed is dropped. */
export function parseSave(raw: string | null): SaveData {
  if (!raw) return EMPTY;
  try {
    return readSave(JSON.parse(raw));
  } catch {
    return EMPTY;
  }
}
/** The same for a save that came from the player's account. */
export function readSave(from: unknown): SaveData {
  try {
    const data = from as { levels?: unknown; sea?: unknown; who?: unknown } | null | undefined;
    if (typeof data?.levels !== 'object' || data.levels === null) return EMPTY;
    const levels = Object.entries(data.levels as Record<string, unknown>).flatMap(([id, rec]) => {
      const pearls = (rec as { pearls?: unknown } | null)?.pearls;
      return Array.isArray(pearls) ? [[id, { pearls: [...new Set(pearls.filter(isPearl))].sort() }] as const] : [];
    });
    return { version: 1, levels: Object.fromEntries(levels), ...(data.sea ? { sea: readSea(JSON.stringify(data.sea)) } : {}), ...(data.who ? { who: readIdentity(data.who) } : {}) };
  } catch {
    return EMPTY;
  }
}

export const isDone = (save: SaveData, id: string): boolean => Object.hasOwn(save.levels, id);
export const pearlsOf = (save: SaveData, id: string): readonly number[] => (isDone(save, id) ? save.levels[id]!.pearls : []);

/** A finished level, with its pearls added to the ones found before. */
export function finish(save: SaveData, id: string, pearls: readonly number[]): SaveData {
  const all = [...new Set([...pearlsOf(save, id), ...pearls])].sort();
  return { ...save, levels: { ...save.levels, [id]: { pearls: all } } };
}

/** The save as the account keeps it. */
export const writeSave = ({ who, ...rest }: SaveData): unknown => ({ ...rest, ...(who ? { who: writeIdentity(who) } : {}) });

/** Two saves of one player: every level and pearl of both, and the last name and look. `b` is the account's. */
export function mergeSaves(a: SaveData, b: SaveData): SaveData {
  const both = Object.entries(b.levels).reduce((all, [id, { pearls }]) => finish(all, id, pearls), a);
  const sea = a.sea && b.sea ? mergeSea(a.sea, b.sea) : (a.sea ?? b.sea);
  const who = a.who && b.who ? mergeIdentity(a.who, b.who) : (a.who ?? b.who);
  return { ...both, ...(sea ? { sea } : {}), ...(who ? { who } : {}) };
}

/** Levels open one after another. */
export function isOpen(save: SaveData, ids: readonly string[], id: string): boolean {
  const i = ids.indexOf(id);
  return i === 0 || (i > 0 && isDone(save, ids[i - 1]!));
}
/** The first level not finished yet, or the last one. */
export const nextLevel = (save: SaveData, ids: readonly string[]): string => ids.find((id) => !isDone(save, id)) ?? ids[ids.length - 1]!;

let given: Store | undefined;
/** The site keeps each player's things apart and hands over the right storage. */
export const useStore = (store: Store | undefined): void => void (given = store);
/** Where this player's things are kept, or undefined where the browser does not allow it. */
export function browserStore(): Store | undefined {
  if (given) return given;
  try {
    return window.localStorage;
  } catch {
    return undefined;
  }
}
export function loadSave(store: Store | undefined): SaveData {
  try {
    return parseSave(store?.getItem(SAVE_KEY) ?? null);
  } catch {
    return EMPTY;
  }
}
export function storeSave(store: Store | undefined, save: SaveData): void {
  try {
    const { sea: _, who: _who, ...levels } = save;
    store?.setItem(SAVE_KEY, JSON.stringify(levels));
  } catch (err) {
    console.warn('[inkfish2] could not save progress', err);
  }
}
