import { CELL } from '../../sim/constants';
import type { Face, Lot, Pt, Road } from '../../sim/types';
import { blocksMeet, centreOf, lotRect, type Block } from '../geometry';
import { holdsGround } from '../standing';
import type { City } from '../state';
import { mixSeed } from '../rng';
import { roadMeetsBox } from '../validateRoadRoom';

/**
 * Free land beside the player's streets (the owner: "The city will be built around the streets you make"). A site is
 * on open ground (never water, beach, rocks, road room, reserve or another block), within a block's depth of a street
 * and facing it, so its driveway is on that street. Deterministic: the city's seed and the streets decide.
 */
export interface Site extends Block { readonly face: Face | null }

export interface SiteAsk {
  readonly w: number; readonly h: number;
  /** Where its need is: the nearest good site wins. */
  readonly near: Pt;
  /** Needs a street along its front (else open sand will do). */
  readonly street: boolean;
  /** Cells from `near` it may be, at most. */
  readonly reach: number;
  /** Vertices it must keep clear of (the works' track). */
  readonly keep?: ReadonlySet<string>;
  /** Streets of these types only (homes prefer quiet streets: a small push, not a rule). */
  readonly quiet?: boolean;
  /** May stand turned (plots of 2 x 2 fill either way; a whole picture may not). */
  readonly turns?: boolean;
  readonly salt: number;
}

const FACES: readonly Face[] = ['s', 'n', 'e', 'w'];
/** Rows from a lot's edge to its street's vertices: one (a street, an avenue) or two (a boulevard). */
const DEPTHS = [1, 2] as const;
const key = (gx: number, gy: number): string => `${gx},${gy}`;
const BUSY_PUSH = 3;

/** Street vertices a lot may face: ground streets, avenues and boulevards (no highway, bridge or deck). */
function frontRoads(c: City): Map<string, Road> {
  const out = new Map<string, Road>();
  for (const r of c.net.roads) {
    if (r.flyover || r.bridge || r.tunnel || r.type === 'highway' || r.level !== 0) continue;
    for (const x of r.cells) out.set(key(x.gx, x.gy), r);
  }
  return out;
}

/**
 * The vertices along one edge's frontage, `d` rows out, corner to corner: the street runs straight along the whole
 * edge (a lot never faces a diagonal street or a street's end; its driveway and spaces need a kerb along them).
 */
function frontage(b: Block, face: Face, d: number): { gx: number; gy: number }[] {
  const out: { gx: number; gy: number }[] = [];
  if (face === 's' || face === 'n') { const gy = face === 's' ? b.gy + b.h + d : b.gy - d; for (let gx = b.gx; gx <= b.gx + b.w; gx++) out.push({ gx, gy }); }
  else { const gx = face === 'e' ? b.gx + b.w + d : b.gx - d; for (let gy = b.gy; gy <= b.gy + b.h; gy++) out.push({ gx, gy }); }
  return out;
}

/** The face whose whole frontage is one street (and that street), or null. */
function faceOf(b: Block, roads: ReadonlyMap<string, Road>): { face: Face; road: Road } | null {
  for (const face of FACES) for (const d of DEPTHS) {
    const cells = frontage(b, face, d);
    const first = roads.get(key(cells[0]!.gx, cells[0]!.gy));
    if (first && cells.every((x) => roads.get(key(x.gx, x.gy))?.id === first.id)) return { face, road: first };
  }
  return null;
}

/** Ground that holds a block now: open lots, plots drawn on the map, car parks, beaches. */
function takenBlocks(c: City): Block[] {
  return [...c.lots.filter((l) => holdsGround(l, c.year)), ...c.parks, ...(c.def.beaches ?? [])];
}

/** Open, unreserved ground with no road, road room or block on it. */
function freeGround(c: City, b: Block, taken: readonly Block[], keep: ReadonlySet<string> | undefined): boolean {
  const { width, height, terrain } = c.net;
  if (b.gx < 1 || b.gy < 1 || b.gx + b.w > width - 2 || b.gy + b.h > height - 2) return false;
  for (let gy = b.gy; gy <= b.gy + b.h; gy++) for (let gx = b.gx; gx <= b.gx + b.w; gx++) {
    const t = terrain[gy]?.[gx];
    if ((t !== '.' && t !== 'h') || c.reserve?.has(key(gx, gy)) || keep?.has(key(gx, gy))) return false;
  }
  if (taken.some((o) => blocksMeet(o, b))) return false;
  const r = lotRect(b);
  return !c.net.roads.some((road) => !road.flyover && (road.cells.some((x) => x.gx >= b.gx && x.gx <= b.gx + b.w && x.gy >= b.gy && x.gy <= b.gy + b.h) || roadMeetsBox(r, road.line, road)));
}

/** The best free site for a need, or null. */
export function findSite(c: City, ask: SiteAsk): Site | null {
  const roads = frontRoads(c);
  const taken = takenBlocks(c);
  const gx0 = Math.max(1, Math.floor(ask.near.x / CELL - ask.reach)), gx1 = Math.min(c.net.width - 2, Math.ceil(ask.near.x / CELL + ask.reach));
  const gy0 = Math.max(1, Math.floor(ask.near.y / CELL - ask.reach)), gy1 = Math.min(c.net.height - 2, Math.ceil(ask.near.y / CELL + ask.reach));
  let best: { site: Site; score: number } | null = null;
  for (let gy = gy0; gy <= gy1; gy++) for (let gx = gx0; gx <= gx1; gx++) {
    for (const [w, h] of ask.w === ask.h || !ask.turns ? [[ask.w, ask.h]] : [[ask.w, ask.h], [ask.h, ask.w]]) {
      const b = { gx, gy, w: w!, h: h! };
      const m = centreOf(b);
      const d = Math.hypot(m.x - ask.near.x, m.y - ask.near.y) / CELL;
      if (d > ask.reach || (best && d > best.score + 1)) continue;
      const front = faceOf(b, roads);
      if (ask.street && !front) continue;
      if (!freeGround(c, b, taken, ask.keep)) continue;
      // Ties go by the seed (every game's city is its own), quiet streets a little before busy ones.
      const score = d + (mixSeed(c.seed, ask.salt, gx, gy) % 997) / 2000 + (ask.quiet && front && front.road.type !== 'street' ? BUSY_PUSH : 0);
      if (!best || score < best.score) best = { site: { ...b, face: front?.face ?? null }, score };
    }
  }
  return best?.site ?? null;
}

/** The face of a sand lot: towards the point its people come from. */
export function faceTowards(b: Block, p: Pt): Face {
  const m = centreOf(b);
  const dx = p.x - m.x, dy = p.y - m.y;
  return Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? 'e' : 'w') : (dy > 0 ? 's' : 'n');
}

/** Lots of these kinds, open. */
export const openOf = (c: City, kinds: readonly Lot['kind'][]): readonly Lot[] => c.lots.filter((l) => l.level > 0 && kinds.includes(l.kind));
