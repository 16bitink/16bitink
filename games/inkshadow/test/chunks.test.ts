import { describe, expect, it } from 'vitest';
import { buildNav, type Edge, type Nav } from '../src/sim/nav';
import { ANCHOR_CHUNKS, CELLARS, REAL_CHUNKS } from '../src/sim/rooms/cellars';
import { isSolidTile, T } from '../src/sim/rooms/legend';
import type { ParsedChunk } from '../src/sim/rooms/types';
import { stampLayout } from '../src/sim/stamp';

/** Flint's hitbox may grow to about 2.5 tiles: every passage he walks through is at least this tall. */
const MIN_PASSAGE = 3;

interface Opened {
  readonly w: number;
  readonly h: number;
  readonly tiles: Uint8Array;
}

/** The chunk alone, with every socket open. `breakAll` also removes crates and hidden walls. */
function open(c: ParsedChunk, breakAll: boolean): Opened {
  const used = new Set(c.sockets.map((_, i) => i));
  const l = stampLayout(0, [{ chunk: c, kind: c.kinds[0]!, x: 0, y: 0, depth: 0, main: true, parent: -1, used }], [], [0], false);
  const tiles = l.tiles.slice();
  if (breakAll) tiles.forEach((t, i) => (tiles[i] = t === T.CRATE || t === T.HIDDEN ? T.EMPTY : t));
  return { w: l.w, h: l.h, tiles };
}

/** Chunk coords to the opened map's (it has a 2-tile margin). */
const MARGIN = 2;
const at = (o: Opened, x: number, y: number): number => o.tiles[(y + MARGIN) * o.w + x + MARGIN]!;
const nodeId = (o: Opened, x: number, y: number): number => (y + MARGIN) * o.w + x + MARGIN;

function socketNode(c: ParsedChunk, o: Opened, i: number): number {
  const s = c.sockets[i]!;
  const x = s.side === 'L' ? 1 : s.side === 'R' ? c.w - 2 : s.pos;
  const y = s.side === 'L' || s.side === 'R' ? s.pos + s.len - 1 : s.side === 'T' ? 1 : c.h - 2;
  return nodeId(o, x, y);
}

/** The same map without the double-jump edges: every required step in a chunk is a single jump (3 tiles). */
function singleJumps(nav: Nav): Nav {
  const edges = new Map<number, readonly Edge[]>();
  for (const [from, list] of nav.edges) edges.set(from, list.filter((e) => e.kind !== 'jump2'));
  return { ...nav, edges };
}

function reach(nav: Nav, from: number): Set<number> {
  const seen = new Set([from]);
  const stack = [from];
  while (stack.length) for (const e of nav.edges.get(stack.pop()!) ?? []) if (!seen.has(e.to)) (seen.add(e.to), stack.push(e.to));
  return seen;
}

const PASSABLE = (t: number): boolean => !isSolidTile(t) || t === T.CRATE || t === T.HIDDEN;
const STANDS = (t: number): boolean => t === T.SOLID || t === T.CRATE || t === T.HIDDEN || t === T.ONEWAY;

describe('Cellars chunks', () => {
  it('the pool is 25 real chunks plus the fixed anchors', () => {
    expect(REAL_CHUNKS).toHaveLength(25);
    expect(ANCHOR_CHUNKS.map((c) => c.id).sort()).toEqual(['cellars-boss', 'cellars-collapse', 'cellars-door', 'cellars-inscription', 'cellars-pool', 'cellars-tea']);
    expect(new Set(CELLARS.map((c) => c.id)).size).toBe(CELLARS.length);
  });

  it('every kind the generator asks for has real chunks', () => {
    const count = (k: string): number => REAL_CHUNKS.filter((c) => c.kinds.includes(k as never)).length;
    for (const k of ['corridor', 'climb', 'drop', 'arena', 'elite', 'treasure', 'desk', 'circle']) expect(count(k), k).toBeGreaterThanOrEqual(2);
  });

  for (const c of CELLARS) {
    describe(c.id, () => {
      it('parses and has 3–6 decor and 1–3 light anchors', () => {
        const n = (k: string): number => c.markers.filter((m) => m.kind === k).length;
        expect(c.sockets.length).toBeGreaterThan(0);
        expect(n('decor')).toBeGreaterThanOrEqual(3);
        expect(n('decor')).toBeLessThanOrEqual(6);
        expect(n('light')).toBeGreaterThanOrEqual(1);
        expect(n('light')).toBeLessThanOrEqual(3);
      });

      it('keeps every passage at least 3 tiles tall', () => {
        const o = open(c, true);
        const seen = new Set<number>();
        const first = c.sockets[0]!;
        const start = socketNode(c, o, 0);
        const stack = [start];
        while (stack.length) {
          const i = stack.pop()!;
          if (seen.has(i) || !PASSABLE(o.tiles[i]!)) continue;
          seen.add(i);
          stack.push(i - 1, i + 1, i - o.w, i + o.w);
        }
        expect(first).toBeDefined();
        const low: string[] = [];
        for (const i of seen) {
          const t = o.tiles[i]!;
          if (t === T.SPIKES || !STANDS(o.tiles[i + o.w]!)) continue;
          const clear = (k: number): boolean => PASSABLE(o.tiles[i - k * o.w]!) && seen.has(i - k * o.w);
          for (let k = 1; k < MIN_PASSAGE; k++) if (!clear(k)) low.push(`${(i % o.w) - MARGIN},${Math.floor(i / o.w) - MARGIN}`);
        }
        expect(low, 'standing spots with less than 3 tiles of headroom').toEqual([]);
      });

      it('is reachable end to end with single jumps: every socket from every other, and every foe, item and mark', () => {
        const raw = open(c, false);
        const nav = singleJumps(buildNav(raw.w, raw.h, raw.tiles));
        const from = reach(nav, socketNode(c, raw, 0));
        c.sockets.forEach((_, i) => expect(from.has(socketNode(c, raw, i)), `socket ${i} from socket 0`).toBe(true));
        c.sockets.forEach((_, i) => expect(reach(nav, socketNode(c, raw, i)).has(socketNode(c, raw, 0)), `socket 0 from socket ${i}`).toBe(true));
        const broken = open(c, true);
        const all = reach(singleJumps(buildNav(broken.w, broken.h, broken.tiles)), socketNode(c, broken, 0));
        for (const m of c.markers) {
          if (m.kind === 'decor' || m.kind === 'light' || m.kind === 'start') continue;
          expect(STANDS(at(raw, m.x, m.y + 1)), `${m.kind} at ${m.x},${m.y} stands on something`).toBe(true);
          expect(all.has(nodeId(broken, m.x, m.y)), `${m.kind} at ${m.x},${m.y} is reachable once crates and hidden walls are broken`).toBe(true);
        }
      });
    });
  }
});
