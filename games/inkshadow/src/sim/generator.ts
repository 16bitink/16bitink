import type { Layout } from './layout';
import { hashInt, Rng } from './rng';
import { chunkById, chunksOf } from './rooms/cellars';
import { T } from './rooms/legend';
import { OPPOSITE, type ParsedChunk, type RoomKind, type Side } from './rooms/types';
import { stampLayout, type Draft, type Link } from './stamp';

/** What the generator reads from the profile. */
export interface GenProfile {
  readonly loopCount: number;
  readonly spellsKnown: readonly string[];
}

const FIGHT: readonly RoomKind[] = ['corridor', 'climb', 'drop', 'arena'];
const FIGHT_WEIGHTS = [3, 2, 2, 2];
const CONNECTORS: readonly RoomKind[] = ['corridor', 'climb', 'drop', 'treasure'];
const SIDE_WEIGHT: Readonly<Record<Side, number>> = { R: 4, B: 1.5, T: 1, L: 0.3 };
const ATTEMPTS = 200;

interface Candidate {
  readonly chunk: ParsedChunk;
  readonly x: number;
  readonly y: number;
  readonly socketP: number;
  readonly socketC: number;
  readonly side: Side;
}

interface Build {
  readonly rng: Rng;
  readonly drafts: Draft[];
  readonly links: Link[];
}

/** The loop's dungeon from its seed (the chapter `depth` picks the chunk set; only the Cellars exist). */
export function generate(seed: number, depth: number, profile: GenProfile): Layout {
  if (depth !== 1) throw new Error(`no chunks for depth ${depth}`);
  for (let attempt = 0; attempt < ATTEMPTS; attempt++) {
    const b: Build = { rng: new Rng(hashInt(seed + attempt * 7919)), drafts: [], links: [] };
    const path = placeMain(b, planMain(b.rng, profile));
    if (path && placeBranches(b, planBranches(b.rng, profile), path)) return stampLayout(seed, b.drafts, b.links, path, false);
  }
  throw new Error(`generate: no layout for seed ${seed}`);
}

/** Door, 6–10 rooms with the desk and an elite (and the circle from loop 3), the boss, the pool. */
export function planMain(rng: Rng, profile: GenProfile): RoomKind[] {
  const mid = rng.int(6, 10);
  const kinds = Array.from({ length: mid }, () => FIGHT[rng.weighted(FIGHT_WEIGHTS)]!);
  kinds[Math.round(mid * 0.45)] = 'desk';
  kinds[Math.min(mid - 1, Math.round(mid * 0.75))] = 'elite';
  if (profile.loopCount >= 2) kinds[Math.round(mid * 0.2)] = 'circle';
  return ['door', ...kinds, 'boss', 'pool'];
}

/** 2–3 side branches: Moss's tea room always, the Call inscription until Call is known, then treasure. */
export function planBranches(rng: Rng, profile: GenProfile): RoomKind[] {
  const dests: RoomKind[] = ['tea'];
  if (!profile.spellsKnown.includes('call')) dests.push('inscription');
  while (dests.length < 2) dests.push('treasure');
  if (dests.length < 3 && rng.chance(0.5)) dests.push('treasure');
  return dests;
}

function placeMain(b: Build, kinds: readonly RoomKind[]): number[] | null {
  const first = b.rng.pick(chunksOf('door'));
  b.drafts.push({ chunk: first, kind: 'door', x: 0, y: 0, depth: 0, main: true, parent: -1, used: new Set() });
  const path = [0];
  for (let i = 1; i < kinds.length; i++) {
    const parent = path[path.length - 1]!;
    const cands = candidates(b, parent, kinds[i]!);
    if (cands.length === 0) return null;
    const pick = cands[b.rng.weighted(cands.map((c) => SIDE_WEIGHT[c.side]))]!;
    path.push(place(b, parent, pick, kinds[i]!, i, true));
  }
  return path;
}

function placeBranches(b: Build, dests: readonly RoomKind[], path: readonly number[]): boolean {
  const hosts = path.slice(0, -2);
  return dests.every((kind) => {
    for (const host of b.rng.shuffle(hosts)) {
      const depth = b.drafts[host]!.depth;
      const direct = candidates(b, host, kind);
      if (direct.length > 0 && b.rng.chance(0.5)) {
        place(b, host, b.rng.pick(direct), kind, depth, false);
        return true;
      }
      for (const via of b.rng.shuffle(CONNECTORS)) {
        for (const c of b.rng.shuffle(candidates(b, host, via))) {
          const mark = b.drafts.length;
          const conn = place(b, host, c, via, depth, false);
          const end = candidates(b, conn, kind);
          if (end.length > 0) {
            place(b, conn, b.rng.pick(end), kind, depth, false);
            return true;
          }
          undo(b, host, c, mark);
        }
      }
      if (direct.length > 0) {
        place(b, host, b.rng.pick(direct), kind, depth, false);
        return true;
      }
    }
    return false;
  });
}

function candidates(b: Build, parentIdx: number, kind: RoomKind): Candidate[] {
  const parent = b.drafts[parentIdx]!;
  const out: Candidate[] = [];
  parent.chunk.sockets.forEach((sp, ip) => {
    if (parent.used.has(ip)) return;
    for (const chunk of chunksOf(kind)) {
      chunk.sockets.forEach((sc, ic) => {
        if (sc.side !== OPPOSITE[sp.side] || sc.len !== sp.len) return;
        const { x, y } = attachAt(parent, sp.side, sp.pos, chunk, sc.pos);
        if (!overlaps(b.drafts, x, y, chunk.w, chunk.h)) out.push({ chunk, x, y, socketP: ip, socketC: ic, side: sp.side });
      });
    }
  });
  return out;
}

function attachAt(p: Draft, side: Side, posP: number, c: ParsedChunk, posC: number): { x: number; y: number } {
  if (side === 'R') return { x: p.x + p.chunk.w, y: p.y + posP - posC };
  if (side === 'L') return { x: p.x - c.w, y: p.y + posP - posC };
  if (side === 'B') return { x: p.x + posP - posC, y: p.y + p.chunk.h };
  return { x: p.x + posP - posC, y: p.y - c.h };
}

function overlaps(drafts: readonly Draft[], x: number, y: number, w: number, h: number): boolean {
  return drafts.some((d) => x < d.x + d.chunk.w && d.x < x + w && y < d.y + d.chunk.h && d.y < y + h);
}

function place(b: Build, parentIdx: number, c: Candidate, kind: RoomKind, depth: number, main: boolean): number {
  b.drafts[parentIdx]!.used.add(c.socketP);
  b.drafts.push({ chunk: c.chunk, kind, x: c.x, y: c.y, depth, main, parent: parentIdx, used: new Set([c.socketC]) });
  b.links.push({ a: parentIdx, b: b.drafts.length - 1, socketA: c.socketP });
  return b.drafts.length - 1;
}

function undo(b: Build, host: number, c: Candidate, mark: number): void {
  b.drafts.length = mark;
  b.links.length = b.links.filter((l) => l.b < mark).length;
  b.drafts[host]!.used.delete(c.socketP);
}

/** Loop 1 is long but gentle: foes scale with depth only up to this many rooms. */
const FIRST_LOOP_DEPTH_CAP = 2;

/** Loop 1's rooms in order after the door: a long, gentle walk that ends at the collapsing floor. */
export const FIRST_LOOP_CHAIN: readonly (readonly [string, RoomKind])[] = [
  ['cellars-spike-run', 'corridor'],
  ['cellars-crate-line', 'corridor'],
  ['cellars-aerie', 'arena'],
  ['cellars-bat-loft', 'corridor'],
  ['cellars-pillar-hall', 'arena'],
  ['cellars-shaft', 'climb'],
  ['cellars-toad-pit', 'corridor'],
  ['cellars-glow-nook', 'corridor'],
  ['cellars-ladder-way', 'corridor'],
  ['cellars-warden-hall', 'arena'],
  ['cellars-store-hall', 'treasure'],
  ['cellars-newt-gallery', 'corridor'],
  ['cellars-mason-shaft', 'climb'],
  ['cellars-black-hall', 'arena'],
  ['cellars-zigzag', 'climb'],
  ['cellars-bridge-way', 'corridor'],
  ['cellars-toad-pond', 'arena'],
  ['cellars-crate-vault', 'treasure'],
  ['cellars-ring-hall', 'arena'],
  ['cellars-collapse', 'corridor'],
];

/**
 * Loop 1, always the same: the door, a long walk of corridors and halls, then a floor that gives way
 * into Gnash's hall below. Gnash can't be hurt this time.
 */
export function firstLoopLayout(): Layout {
  const b: Build = { rng: new Rng(1), drafts: [], links: [] };
  b.drafts.push({ chunk: chunkById('cellars-door'), kind: 'door', x: 0, y: 0, depth: 0, main: true, parent: -1, used: new Set() });
  FIRST_LOOP_CHAIN.forEach(([id, kind], i) => {
    const chunk = chunkById(id);
    const parent = b.drafts[i]!;
    const ip = parent.chunk.sockets.findIndex((s) => s.side === 'R');
    const ic = chunk.sockets.findIndex((s) => s.side === 'L');
    const { x, y } = attachAt(parent, 'R', parent.chunk.sockets[ip]!.pos, chunk, chunk.sockets[ic]!.pos);
    place(b, i, { chunk, x, y, socketP: ip, socketC: ic, side: 'R' }, kind, Math.min(i + 1, FIRST_LOOP_DEPTH_CAP), true);
  });
  const last = FIRST_LOOP_CHAIN.length;
  const collapse = b.drafts[last]!;
  const crumbleCol = collapse.chunk.rows[collapse.chunk.h - 1]!.indexOf('x');
  const boss = chunkById('cellars-boss');
  b.drafts.push({ chunk: boss, kind: 'boss', x: collapse.x + crumbleCol - 20, y: collapse.y + collapse.chunk.h, depth: last + 1, main: true, parent: last, used: new Set() });
  const layout = stampLayout(0, b.drafts, b.links, Array.from({ length: last + 2 }, (_, i) => i), true);
  // The collapse floor sits on the boss hall's roof: that roof gives way with it.
  const roofY = layout.rooms[last + 1]!.y;
  for (let x = 0; x < layout.w; x++) {
    if (layout.tiles[(roofY - 1) * layout.w + x] === T.CRUMBLE) layout.tiles[roofY * layout.w + x] = T.CRUMBLE;
  }
  return layout;
}
