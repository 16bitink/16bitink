import { CELL } from '../../sim/constants';
import { yardsOf } from '../build/lifecycle';
import type { Face, Lot, Pt, Road } from '../../sim/types';
import { blocksMeet, centreOf, lotRect, type Block } from '../geometry';
import { holdsGround } from '../standing';
import type { City } from '../state';
import { mixSeed } from '../rng';
import { headMeetsBox, roadMeetsBox } from '../validateRoadRoom';
import { blockAccess } from '../net';
import { FACE_REACH } from '../places';
import { gateRing } from './sandGround';

/**
 * Free land beside the player's streets (the owner: "The city will be built around the streets you make"). A site is
 * on open ground (never water, beach, rocks, road room, reserve or another block), within a block's depth of a street
 * and facing it, so its driveway is on that street: along a straight street's whole front, or by a short driveway to a
 * diagonal street passing in front. Deterministic: the city's seed and the streets decide.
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
/**
 * Rows from a lot's edge to its street's vertices: two, a front yard's row between the kerb and the gate, so a car
 * backs out of its space onto the yard and joins the lane in one short move (one row left the whole manoeuvre in the
 * lane: holds of 10 to 17 s, November 29). A diagonal street passes two or three rows out, never one.
 */
const DEPTHS = [2] as const;
const DIAGONAL_DEPTHS = [2, 3] as const;
const key = (gx: number, gy: number): string => `${gx},${gy}`;
const BUSY_PUSH = 3;

/** Street vertices a lot may face: the player's ground streets, avenues and boulevards (no ministry road, bridge or deck). */
function frontRoads(c: City): Map<string, Road> {
  const out = new Map<string, Road>();
  for (const r of c.net.roads) {
    if (r.flyover || r.bridge || r.tunnel || r.type === 'highway' || r.fixed || r.level !== 0) continue;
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

/** Vertices of the player's diagonal streets (a 45 degree step on either side), for blocks that face one. */
function diagonalVertices(roads: ReadonlyMap<string, Road>): Set<string> {
  const out = new Set<string>();
  const seen = new Set<number>();
  for (const r of roads.values()) {
    if (seen.has(r.id)) continue;
    seen.add(r.id);
    r.cells.forEach((x, i) => {
      const diag = (o: { gx: number; gy: number } | undefined): boolean => !!o && o.gx !== x.gx && o.gy !== x.gy;
      if (diag(r.cells[i - 1]) || diag(r.cells[i + 1])) out.add(key(x.gx, x.gy));
    });
  }
  return out;
}

/**
 * A block square to the grid beside a diagonal street: it faces the side the street passes, a row or two out, and its
 * short drawn driveway joins the street at a legal access point (never at a junction's mouth).
 */
function diagonalFace(c: City, b: Block, diagonals: ReadonlySet<string>): Face | null {
  for (const face of FACES) {
    const near = DIAGONAL_DEPTHS.some((d) => frontage(b, face, d).some((x) => diagonals.has(key(x.gx, x.gy))));
    const tight = frontage(b, face, 1).some((x) => diagonals.has(key(x.gx, x.gy)));
    if (tight) continue;
    if (near && blockAccess(c.net, b, FACE_REACH, true, false, face)) return face;
  }
  return null;
}

/** Ground that holds a block now: open lots, plots drawn on the map, car parks, beaches, and the yards of sites. */
function takenBlocks(c: City): Block[] {
  return [...c.lots.filter((l) => holdsGround(l, c.year)), ...c.parks, ...(c.def.beaches ?? []), ...yardsOf(c).map((y) => y.ground)];
}

/** Does a vertex lie on a block (its edges included, as the ground checks count them)? */
const onBlock = (b: Block, g: { gx: number; gy: number }): boolean => g.gx >= b.gx && g.gx <= b.gx + b.w && g.gy >= b.gy && g.gy <= b.gy + b.h;

/**
 * Would a new block shut a site reached over the sand off from its lorries: cover every gate of it still open (seed 1's
 * Saffron School closed the small mosque's last one, its other sides the delivery spot, the karak van and the creek)?
 */
function sealsSandLot(c: City, b: Block, taken: readonly Block[]): boolean {
  const { terrain } = c.net;
  const free = (g: { gx: number; gy: number }): boolean => (terrain[g.gy]?.[g.gx] === '.' || terrain[g.gy]?.[g.gx] === 'h') && !taken.some((o) => onBlock(o, g));
  const building = new Set((c.build?.sites ?? []).filter((s) => s.done === undefined).map((s) => s.lot));
  return c.lots.some((l) => building.has(l.id) && !l.access && l.look !== 'portworks' && (() => {
    const open = gateRing(l).filter((g) => !onBlock(l, g) && free(g));
    return open.length > 0 && open.every((g) => onBlock(b, g));
  })());
}

/** Open, unreserved ground with no road, road room or block on it, that leaves every site on the sand a way in. */
function freeGround(c: City, b: Block, taken: readonly Block[], keep: ReadonlySet<string> | undefined): boolean {
  const { width, height, terrain } = c.net;
  if (b.gx < 1 || b.gy < 1 || b.gx + b.w > width - 2 || b.gy + b.h > height - 2) return false;
  if (sealsSandLot(c, b, taken)) return false;
  for (let gy = b.gy; gy <= b.gy + b.h; gy++) for (let gx = b.gx; gx <= b.gx + b.w; gx++) {
    const t = terrain[gy]?.[gx];
    if ((t !== '.' && t !== 'h') || c.reserve?.has(key(gx, gy)) || keep?.has(key(gx, gy))) return false;
  }
  if (taken.some((o) => blocksMeet(o, b))) return false;
  const r = lotRect(b);
  // Never on a road's paving, a street's turning head included.
  return !headMeetsBox(r, c.net) && !c.net.roads.some((road) => !road.flyover && (road.cells.some((x) => x.gx >= b.gx && x.gx <= b.gx + b.w && x.gy >= b.gy && x.gy <= b.gy + b.h) || roadMeetsBox(r, road.line, road)));
}

/** The best free site for a need, or null. */
export function findSite(c: City, ask: SiteAsk): Site | null {
  const roads = frontRoads(c);
  const taken = takenBlocks(c);
  const diagonals = diagonalVertices(roads);
  const gx0 = Math.max(1, Math.floor(ask.near.x / CELL - ask.reach)), gx1 = Math.min(c.net.width - 2, Math.ceil(ask.near.x / CELL + ask.reach));
  const gy0 = Math.max(1, Math.floor(ask.near.y / CELL - ask.reach)), gy1 = Math.min(c.net.height - 2, Math.ceil(ask.near.y / CELL + ask.reach));
  let best: { site: Site; score: number } | null = null;
  for (let gy = gy0; gy <= gy1; gy++) for (let gx = gx0; gx <= gx1; gx++) {
    for (const [w, h] of ask.w === ask.h || !ask.turns ? [[ask.w, ask.h]] : [[ask.w, ask.h], [ask.h, ask.w]]) {
      const b = { gx, gy, w: w!, h: h! };
      const m = centreOf(b);
      const d = Math.hypot(m.x - ask.near.x, m.y - ask.near.y) / CELL;
      if (d > ask.reach || (best && d > best.score + 1)) continue;
      if (!onGrid(c, b, null)) continue;
      const straight = faceOf(b, roads);
      if (ask.street && !straight && !nearDiagonal(b, diagonals)) continue;
      if (!freeGround(c, b, taken, ask.keep)) continue;
      const slant = straight || !ask.street ? null : diagonalFace(c, b, diagonals);
      const front = straight ?? (slant ? { face: slant, road: null } : null);
      if (ask.street && !front) continue;
      if (!onGrid(c, b, front ? front.face : 'sand')) continue;
      // Ties go by the seed (every game's city is its own), quiet streets a little before busy ones.
      const score = d + (mixSeed(c.seed, ask.salt, gx, gy) % 997) / 2000 + (ask.quiet && front?.road && front.road.type !== 'street' ? BUSY_PUSH : 0);
      if (!best || score < best.score) best = { site: { ...b, face: front?.face ?? null }, score };
    }
  }
  return best?.site ?? null;
}

/**
 * On the city's grid (aligned to the port): a block's edge along its street falls on the module, so the blocks of a
 * street line up and cross streets meet them square. A block facing nothing (on the sand) is on the module both ways.
 * `null` face: the quick test before the face is known (either way may still fit).
 */
function onGrid(c: City, b: Block, face: Face | null | 'sand'): boolean {
  const g = c.def.growth?.grid;
  if (!g) return true;
  const along = (v: number, o: number): boolean => (((v - o) % g.module) + g.module) % g.module === 0;
  const x = along(b.gx, g.origin[0]), y = along(b.gy, g.origin[1]);
  if (face === null) return x || y;
  return face === 'n' || face === 's' ? x : face === 'e' || face === 'w' ? y : x && y;
}

/** Is a diagonal street's vertex within two rows of the block (a quick test before the driveway's)? */
const nearDiagonal = (b: Block, diagonals: ReadonlySet<string>): boolean => {
  if (diagonals.size === 0) return false;
  for (let gy = b.gy - 2; gy <= b.gy + b.h + 2; gy++) for (let gx = b.gx - 2; gx <= b.gx + b.w + 2; gx++) if (diagonals.has(key(gx, gy))) return true;
  return false;
};

/** The face of a sand lot: towards the point its people come from. */
export function faceTowards(b: Block, p: Pt): Face {
  const m = centreOf(b);
  const dx = p.x - m.x, dy = p.y - m.y;
  return Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? 'e' : 'w') : (dy > 0 ? 's' : 'n');
}

/** Lots of these kinds, open. */
export const openOf = (c: City, kinds: readonly Lot['kind'][]): readonly Lot[] => c.lots.filter((l) => l.level > 0 && kinds.includes(l.kind));
