/** Progress: which levels are finished, and which pearls were found in each. It only ever grows. */
export interface SaveData {
  readonly version: 1;
  readonly levels: Readonly<Record<string, { readonly pearls: readonly number[] }>>;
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
    const data = JSON.parse(raw) as { levels?: unknown } | null;
    if (typeof data?.levels !== 'object' || data.levels === null) return EMPTY;
    const levels = Object.entries(data.levels as Record<string, unknown>).flatMap(([id, rec]) => {
      const pearls = (rec as { pearls?: unknown } | null)?.pearls;
      return Array.isArray(pearls) ? [[id, { pearls: [...new Set(pearls.filter(isPearl))].sort() }] as const] : [];
    });
    return { version: 1, levels: Object.fromEntries(levels) };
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

/** Levels open one after another. */
export function isOpen(save: SaveData, ids: readonly string[], id: string): boolean {
  const i = ids.indexOf(id);
  return i === 0 || (i > 0 && isDone(save, ids[i - 1]!));
}
/** The first level not finished yet, or the last one. */
export const nextLevel = (save: SaveData, ids: readonly string[]): string => ids.find((id) => !isDone(save, id)) ?? ids[ids.length - 1]!;

/** The browser's storage, or undefined where it is not allowed. */
export function browserStore(): Store | undefined {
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
    store?.setItem(SAVE_KEY, JSON.stringify(save));
  } catch (err) {
    console.warn('[inkfish2] could not save progress', err);
  }
}
