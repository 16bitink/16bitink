import { FOOD_CHAIN, NPC } from './constants';
import type { Cell, World } from './state';
import type { NpcSpecies } from '../level/types';
import type { CellDesign } from '../design';
import { areasOf } from './body';
import { darkSight } from './world';

/**
 * Who a hunter goes for. The colony: the player, and with allies or lost Euglenas (w.friends > 0) the nearest
 * colony member it sees. The food chain (owner, 2026-11-30): a hunter with a biting mouth (jaws or sucker) also
 * takes other species it sees that are clearly smaller (FOOD_CHAIN.ratio), never its own kind, a friend, a
 * first-level killer or a cell not 'in' (fading cells are out of reach: contacts only pair 'in' cells). The colony's distance counts × FOOD_CHAIN.player, so with you and a
 * grazer equally near it comes for you.
 */

export const isFriend = (c: Cell): boolean => c.ally || c.escortHome !== null;
const sight = (w: World, c: Cell): number => NPC[c.species as NpcSpecies].sight * c.r * darkSight(w);

export function sees(w: World, c: Cell, q: Cell): boolean {
  return q.focus === 'in' && !q.dead && w.status === 'playing' && Math.hypot(c.x - q.x, c.y - q.y) < sight(w, c);
}

/** Behaviours that hunt (chase, aim, lurk, leap or circle at prey). */
const HUNTERS: ReadonlySet<string> = new Set(['hunt', 'charge', 'pack', 'lurk', 'jump', 'circle']);
interface Arms {
  readonly bites: boolean;
  readonly spiky: boolean;
  readonly plated: boolean;
  /** Body angles (rad, 0 = front) the plates' arcs centre on. */
  readonly plates: readonly number[];
}
const armsCache = new WeakMap<CellDesign, Arms>();

/** Does this design bite (jaws or a sucker), sting (spikes), wear a shell (plates)? Cached per design. */
export function armsOf(design: CellDesign): Arms {
  let a = armsCache.get(design);
  if (!a) {
    const areas = areasOf(design);
    a = {
      bites: areas.some((h) => h.role === 'mouth' && (h.part.kind === 'jaws' || h.part.kind === 'sucker')),
      spiky: areas.some((h) => h.role === 'spike'),
      plated: areas.some((h) => h.role === 'plate'),
      plates: areas.flatMap((h) => (h.role === 'plate' && h.shape.kind === 'arc' ? [h.shape.center] : [])),
    };
    armsCache.set(design, a);
  }
  return a;
}

/** A hunter with a biting mouth: it takes part in the food chain. */
export const isHunter = (c: Cell): boolean => HUNTERS.has(c.behaviour);
export const huntsCells = (c: Cell): boolean => HUNTERS.has(c.behaviour) && armsOf(c.design).bites;

/** The food-chain rule without the hunter check: may c (a hunter) take the NPC q? */
export function isFoodFor(c: Cell, q: Cell): boolean {
  return q !== c && !q.dead && q.focus === 'in' && q.species !== c.species && q.r <= c.r * FOOD_CHAIN.ratio
    && q.behaviour !== 'errand' && q.behaviour !== 'roll' && !isFriend(q) && !q.ring; // a glowing mutation carrier is the player's to beat: hunters leave it alone
}

/** Does c eat q by the food chain (an active hunter with a biting mouth, and q fits the rule)? Used for contacts. */
export function eats(c: Cell, q: Cell): boolean {
  return c.focus === 'in' && !c.dead && huntsCells(c) && isFoodFor(c, q);
}

const always = (): boolean => true;

/**
 * The prey nearest to c that it can see: the player and colony (distance × FOOD_CHAIN.player), and for a biting
 * hunter other cells by the food chain (spiky ones × FOOD_CHAIN.spiky, a poor meal). `ok` filters candidates.
 * Allocation-free: one pass over the cells with a cheap box reject.
 */
export function preyOf(w: World, c: Cell, ok: (q: Cell) => boolean = always): Cell | null {
  if (w.status !== 'playing') return null;
  const range = sight(w, c);
  let best: Cell | null = null;
  let bestD = Infinity;
  const p = w.player;
  if (p.focus === 'in' && !p.dead && ok(p)) {
    const d = Math.hypot(c.x - p.x, c.y - p.y);
    if (d < range) {
      bestD = d * FOOD_CHAIN.player;
      best = p;
    }
  }
  const chain = huntsCells(c);
  if (!chain && !w.friends) return best;
  for (const q of w.cells) {
    if (q.dead || Math.abs(q.x - c.x) > range || Math.abs(q.y - c.y) > range) continue;
    let weight: number;
    if (w.friends && isFriend(q)) {
      if (q.focus !== 'in' || (q.escortHome && q.act !== 'follow')) continue; // a lost Euglena keeps still and hidden; a saved one is in the light
      weight = FOOD_CHAIN.player;
    } else if (chain && isFoodFor(c, q)) {
      weight = armsOf(q.design).spiky ? FOOD_CHAIN.spiky : 1;
    } else continue;
    const d = Math.hypot(c.x - q.x, c.y - q.y);
    if (d >= range || d * weight >= bestD || !ok(q)) continue;
    bestD = d * weight;
    best = q;
  }
  return best;
}

/** The colony member (or prey) with this id (0 = player). */
export function memberById(w: World, id: number): Cell | null {
  if (id === 0) return w.player;
  if (id < 0) return null;
  for (const q of w.cells) if (q.id === id && !q.dead) return q;
  return null;
}
