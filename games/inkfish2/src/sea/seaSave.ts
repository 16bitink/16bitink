/** Your one fish of the open sea. It is kept for good: nothing in here is ever lost by being bitten. */
import { ABILITIES, fresh, type AbilityId, type Owned } from '../logic/evolve';
import type { Point } from '../levels/types';
import type { Store } from '../logic/save';
import { DAY } from '../logic/day';
import { pageOf } from './book';
import { LAIRS, type BossId } from './lairs';
import { HOMES, OPEN_SEA, STORIES } from './openSea';
import { GATES, RUNES } from './sights';
import { MARKS } from './tale';
import { ONCE } from './warmTale';
import { put } from './wide';

export const SEA_KEY = 'inkfish2:sea';
export interface SeaSave {
  readonly version: 4;
  readonly points: number;
  readonly step: number;
  /** Growth picks not made yet. */
  readonly pending: number;
  readonly own: Owned;
  /** The coral you wake up at. */
  readonly home: number;
  readonly doors: readonly number[];
  readonly secrets: readonly number[];
  readonly pearls: readonly number[];
  readonly stories: readonly string[];
  /** The parts of the map you have swum through, see `cellOf`. */
  readonly been: readonly number[];
  /** Pages of the sea book, see `PAGES`. */
  readonly met: readonly string[];
  /** Giants beaten. What they gave you stays. */
  readonly bosses: readonly BossId[];
  /** Rune stones of the ancient gates, see `RUNES`. */
  readonly runes: readonly number[];
  /** What is done of the story, see `MARKS`. */
  readonly tale: readonly string[];
  /** The time of day, in seconds. */
  readonly clock: number;
  /** When this fish began, in milliseconds. 0 for the first one. A later fish takes the place of an earlier one. */
  readonly born: number;
}
export const NEW_FISH: SeaSave = { version: 4, points: 0, step: 1, pending: 0, own: fresh(), home: 0, doors: [], secrets: [], pearls: [], stories: [], been: [], met: [], bosses: [], runes: [], tale: [], clock: 0, born: 0 };

/** The map is remembered in cells of this size, less than you see around you. */
const CELL_X = 6;
const CELL_Y = 5;
const { world, sky } = OPEN_SEA;
const ACROSS = Math.ceil((world.right - world.left) / CELL_X);
const CELLS = ACROSS * Math.ceil((sky! - world.bottom) / CELL_Y);
export const cellOf = ([x, y]: Point): number => Math.floor((y - world.bottom) / CELL_Y) * ACROSS + Math.floor((x - world.left) / CELL_X);
export const spotOf = (cell: number): Point => [world.left + ((cell % ACROSS) + 0.5) * CELL_X, world.bottom + (Math.floor(cell / ACROSS) + 0.5) * CELL_Y];

const whole = (v: unknown, least: number, most: number): number => (typeof v === 'number' && Number.isFinite(v) ? Math.max(least, Math.min(most, Math.floor(v))) : least);
const indexes = (v: unknown, count: number): number[] =>
  Array.isArray(v) ? [...new Set(v.filter((n): n is number => Number.isInteger(n) && n >= 0 && n < count))].sort((a, b) => a - b) : [];
/** The seas before this one: how wide their maps were in cells, how deep, and the points of their sizes. A fish from there is never made smaller, and keeps its map. */
interface Older { readonly version: number; readonly across: number; readonly bottom: number; readonly points: readonly number[] }
const EIGHT = [0, 80, 300, 750, 1600, 3000, 5200, 8600] as const;
const OLDER: readonly Older[] = [
  { version: 1, across: Math.ceil(640 / CELL_X), bottom: -56, points: [0, 40, 130, 300, 600, 1050, 1700, 2600] },
  { version: 2, across: Math.ceil(1408 / CELL_X), bottom: -56, points: EIGHT },
  { version: 3, across: Math.ceil(1408 / CELL_X), bottom: -66, points: EIGHT },
];
/** They had eight sizes. For each, the size now that is at least as big. */
const NOW_AT = [1, 2, 3, 4, 6, 7, 9, 11] as const;
function pointsFrom(old: Older, earned: number): number {
  const step = old.points.filter((p) => earned >= p).length;
  const [a, b] = [old.points[step - 1]!, old.points[step]];
  const now = OPEN_SEA.points!;
  const [from, to] = [now[NOW_AT[step - 1]! - 1]!, now[NOW_AT[step - 1]!]!];
  return b === undefined ? from : Math.floor(from + ((earned - a) / (b - a)) * (to - from));
}
/** Every cell of the old map becomes the cells that cover the same water now. */
function mapFrom(old: Older, seen: readonly number[]): number[] {
  const cells = seen.flatMap((c) => {
    const [x, y] = [(c % old.across) * CELL_X, old.bottom + Math.floor(c / old.across) * CELL_Y];
    const [[left, low], [right, high]] = [put([x, y]), put([x + CELL_X, y + CELL_Y])];
    const out = new Set<number>();
    for (let i = left + 1; i < right; i += CELL_X / 2) for (let j = low + 1; j < high; j += CELL_Y / 2) if (i < world.right && j > world.bottom) out.add(cellOf([i, j]));
    return [...out];
  });
  return [...new Set(cells)].filter((c) => c >= 0 && c < CELLS).sort((a, b) => a - b);
}
/** The size these points have reached. Size and points can then never disagree. */
const stepFor = (points: number): number => OPEN_SEA.points!.filter((p) => points >= p).length;

const marksOf = (v: unknown): string[] => {
  const has = new Set(Array.isArray(v) ? v.map((m: unknown) => (typeof m === 'string' ? ONCE[m] ?? m : '')) : []);
  return MARKS.filter((m) => has.has(m));
};

/** Reads untrusted storage; anything malformed falls back to a new fish's. */
export function readSea(raw: string | null): SeaSave {
  if (!raw) return NEW_FISH;
  try {
    const d = JSON.parse(raw) as Partial<Record<keyof SeaSave, unknown>> | null;
    if (typeof d !== 'object' || d === null) return NEW_FISH;
    const old = d.version === 4 ? undefined : OLDER.find((o) => o.version === d.version);
    if (d.version !== 4 && !old) return NEW_FISH;
    const [earned, seen] = [whole(d.points, 0, 1e6), indexes(d.been, old ? 1e5 : CELLS)];
    const points = old ? pointsFrom(old, earned) : earned;
    const been = old ? mapFrom(old, seen) : seen;
    const step = stepFor(points);
    // A size that is new in between brings its own card.
    const more = old ? step - old.points.filter((p) => earned >= p).length : 0;
    const cards = (typeof d.own === 'object' && d.own !== null ? d.own : {}) as Record<string, unknown>;
    const own = Object.fromEntries((Object.keys(ABILITIES) as AbilityId[]).map((k) => [k, whole(cards[k], 0, ABILITIES[k].max)])) as Record<AbilityId, number>;
    return {
      version: 4, points, step, pending: Math.min(step - 1, whole(d.pending, 0, step - 1) + more), own, home: whole(d.home, 0, HOMES.length - 1),
      doors: indexes(d.doors, OPEN_SEA.crystals.length), secrets: indexes(d.secrets, OPEN_SEA.secrets!.length), pearls: indexes(d.pearls, OPEN_SEA.pearls.length),
      stories: STORIES.map((s) => s.id).filter((id) => Array.isArray(d.stories) && d.stories.includes(id)), been,
      met: Array.isArray(d.met) ? [...new Set(d.met.filter((p): p is string => typeof p === 'string' && pageOf(p) !== undefined))] : [],
      bosses: LAIRS.map((l) => l.id).filter((id) => Array.isArray(d.bosses) && d.bosses.includes(id)),
      runes: indexes(d.runes, GATES.length * RUNES), tale: marksOf(d.tale), clock: whole(d.clock, 0, DAY), born: whole(d.born, 0, 1e15),
    };
  } catch {
    return NEW_FISH;
  }
}
/** Null for text that is no fish of any version. */
function versionOf(raw: string): number | null {
  try {
    const d = JSON.parse(raw) as { version?: unknown } | null;
    return typeof d?.version === 'number' ? d.version : null;
  } catch {
    return null;
  }
}
export function loadSea(store: Store | undefined): SeaSave {
  try {
    const raw = store?.getItem(SEA_KEY) ?? null;
    // A fish that cannot be read is put aside before a new one takes its place.
    if (raw && versionOf(raw) === null) store!.setItem(`${SEA_KEY}:unreadable`, raw);
    return readSea(raw);
  } catch {
    return NEW_FISH;
  }
}
/** The same fish on two devices: the bigger one, with all that either of them found. When a new fish was begun on one of them, that one counts. */
export function mergeSea(a: SeaSave, b: SeaSave): SeaSave {
  if (a.born !== b.born) return a.born > b.born ? a : b;
  const more = b.points > a.points ? b : a;
  const all = (key: 'doors' | 'secrets' | 'pearls' | 'stories' | 'been' | 'met' | 'bosses' | 'runes' | 'tale'): readonly unknown[] => [...a[key], ...b[key]];
  // Read again, so doubles go and everything is in its usual order.
  return readSea(JSON.stringify({ ...more, doors: all('doors'), secrets: all('secrets'), pearls: all('pearls'), stories: all('stories'), been: all('been'), met: all('met'), bosses: all('bosses'), runes: all('runes'), tale: all('tale') }));
}
/** The fish kept here, or undefined when nobody has been in the open sea yet. */
export function keptSea(store: Store | undefined): SeaSave | undefined {
  try {
    return store?.getItem(SEA_KEY) ? loadSea(store) : undefined;
  } catch {
    return undefined;
  }
}

/** A new fish takes over. The old one is put aside, not thrown away: the last one can still be brought back by hand. */
export function renewSea(store: Store | undefined, now = Date.now()): SeaSave {
  const next: SeaSave = { ...NEW_FISH, born: now };
  try {
    const old = store?.getItem(SEA_KEY);
    if (old) store!.setItem(`${SEA_KEY}:before`, old);
    store?.setItem(SEA_KEY, JSON.stringify(next));
  } catch (err) {
    console.warn('[inkfish2] could not put the old fish aside', err);
  }
  return next;
}
export function storeSea(store: Store | undefined, save: SeaSave): void {
  try {
    // A tab left open with an old game must not write over the fish of a newer one.
    const there = store?.getItem(SEA_KEY);
    if (there && (versionOf(there) ?? 0) > save.version) return;
    store?.setItem(SEA_KEY, JSON.stringify(save));
  } catch (err) {
    console.warn('[inkfish2] could not save the open sea', err);
  }
}
