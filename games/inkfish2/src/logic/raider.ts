/** Hunters of the air. One circles, picks a spot, warns, and strikes along a path that is fixed before it starts. */
import type { Point } from '../levels/types';
import { sizeOf } from './growth';

/** plunge: straight down into the water. swoop: a wide arc that takes leapers. skim: along the surface, jaw in the water. slash: down through the water at a slant, and up again. */
export type RaiderKind = 'plunge' | 'swoop' | 'skim' | 'slash';
export type RaiderMood = 'cruise' | 'warn' | 'strike';
export interface Raider {
  readonly mood: RaiderMood;
  /** Seconds left of this mood. While cruising: until it may strike again. */
  readonly left: number;
  readonly x: number;
  readonly y: number;
  readonly dir: 1 | -1;
  /** Where it strikes. Set while it warns and strikes. */
  readonly spot?: Point;
}
export interface RaiderSense {
  /** What it could strike at now. */
  readonly prey: Point | undefined;
  readonly surface: number;
  /** It stays between these two while it cruises. */
  readonly from: number;
  readonly to: number;
  /** Room for its whole body here. */
  readonly open: (x: number, y: number) => boolean;
}

/** How high it circles over the water. */
export const CRUISE = 4;
const SPEED = 2.6;
export const WARN = 1.15;
/** In the last part of the warning the spot no longer follows you: the time to get away. */
export const LOCKED = 0.5;
export const REST = 5;
const LASTS: Readonly<Record<RaiderKind, number>> = { plunge: 1.5, swoop: 1.5, skim: 2, slash: 1.5 };
const NOTICE = 9;
/** How far below and above the surface each kind takes prey. Deeper is always safe. */
export const TAKES: Readonly<Record<RaiderKind, { readonly deep: number; readonly high: number }>> = { plunge: { deep: 3, high: 0 }, swoop: { deep: 1.2, high: 3.5 }, skim: { deep: 0.9, high: 0.9 }, slash: { deep: 2.4, high: 1.5 } };
/** Half the way it covers from side to side in a strike. */
const SWOOP_HALF = 6.5;
const SKIM_HALF = 8;
const SLASH_HALF = 7;
/** The jaw runs this far under or over the surface at most. */
const JAW = 0.5;
const PLUNGE_DOWN = 0.38;

/** Just too big to eat until you are fully grown in its level. Then it is a meal, like any hunter. */
export const raiderSize = (full: number): number => 0.98 * sizeOf(full);

/** Whether prey at `up` over the surface (below 0 in the water) and `side` away can be struck. */
export const inReach = (kind: RaiderKind, side: number, up: number): boolean => Math.abs(side) < NOTICE && up >= -TAKES[kind].deep && up <= TAKES[kind].high;

/** Where it is after the share `u` of its strike, from 0 to 1. It starts and ends at the height where it circles. */
export function strikeAt(kind: RaiderKind, [x, y]: Point, dir: 1 | -1, surface: number, u: number): Point {
  const top = surface + CRUISE;
  const swing = 2 * u - 1;
  if (kind === 'swoop') return [x + dir * swing * SWOOP_HALF, y + (top - y) * swing * swing];
  if (kind === 'skim') {
    const low = Math.max(surface - JAW, Math.min(surface + JAW, y));
    return [x + dir * swing * SKIM_HALF, low + (top - low) * swing ** 6];
  }
  if (kind === 'slash') return [x + dir * swing * SLASH_HALF, y + (top - y) * Math.abs(swing) ** 1.25];
  const down = u < PLUNGE_DOWN ? (u / PLUNGE_DOWN) ** 2 : 1 - Math.sin((((u - PLUNGE_DOWN) / (1 - PLUNGE_DOWN)) * Math.PI) / 2) ** 2;
  return [x, top + (y - top) * down];
}

const CHECKS = 24;
/** No rock anywhere on the way. */
export const isOpen = (kind: RaiderKind, spot: Point, dir: 1 | -1, s: Pick<RaiderSense, 'surface' | 'open'>): boolean =>
  Array.from({ length: CHECKS + 1 }, (_, i) => strikeAt(kind, spot, dir, s.surface, i / CHECKS)).every(([x, y]) => s.open(x, y));

export const raiderAt = (x: number, surface: number, dir: 1 | -1 = 1): Raider => ({ mood: 'cruise', left: 2, x, y: surface + CRUISE, dir });
export const rested = (r: Raider, seconds = REST): Raider => ({ mood: 'cruise', left: seconds, x: r.x, y: r.y, dir: r.dir });

const towards = (from: number, to: number, share: number): number => from + (to - from) * Math.min(1, share);

function cruise(r: Raider, dt: number, s: RaiderSense, kind: RaiderKind): Raider {
  if (r.left <= 0 && s.prey) {
    const dir = s.prey[0] === r.x ? r.dir : s.prey[0] > r.x ? 1 : -1;
    // From the other side if rock is in the way on this one.
    const way = ([dir, -dir] as const).find((d) => isOpen(kind, s.prey!, d as 1 | -1, s)) as 1 | -1 | undefined;
    if (way) return { ...r, mood: 'warn', left: WARN, dir: way, spot: s.prey };
  }
  const y = towards(r.y, s.surface + CRUISE, dt * 2);
  const ahead = r.x + r.dir * 2;
  const back = r.x > s.to ? -1 : r.x < s.from ? 1 : !s.open(ahead, s.surface + CRUISE) ? (-r.dir as 1 | -1) : r.dir;
  return { ...r, y, dir: back, x: r.x + back * SPEED * dt };
}

export function stepRaider(r: Raider, dt: number, s: RaiderSense, kind: RaiderKind): Raider {
  const now = { ...r, left: Math.max(0, r.left - dt) };
  if (now.mood === 'cruise' || !now.spot) return cruise(now, dt, s, kind);
  if (now.mood === 'warn') {
    const spot = now.left > LOCKED && s.prey && isOpen(kind, s.prey, now.dir, s) ? s.prey : now.spot;
    if (now.left <= 0) return { ...now, spot, mood: 'strike', left: LASTS[kind] };
    const [x, y] = strikeAt(kind, spot, now.dir, s.surface, 0);
    return { ...now, spot, x: towards(now.x, x, dt * 7), y: towards(now.y, y, dt * 7) };
  }
  const [x, y] = strikeAt(kind, now.spot, now.dir, s.surface, 1 - now.left / LASTS[kind]);
  return now.left <= 0 ? rested({ ...now, x, y }) : { ...now, x, y };
}
