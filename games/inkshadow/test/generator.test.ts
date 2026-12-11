import { describe, expect, it } from 'vitest';
import { FIRST_LOOP_CHAIN, firstLoopLayout, generate } from '../src/sim/generator';
import type { Layout } from '../src/sim/layout';
import { freshProfile, type Profile } from '../src/sim/profile';
import { CELLARS } from '../src/sim/rooms/cellars';
import { isSolidTile } from '../src/sim/rooms/legend';
import { buildNav, reachableFrom } from '../src/sim/nav';

const at = (loopCount: number, extra: Partial<Profile> = {}): Profile => ({ ...freshProfile(), loopCount, ...extra });

/** Tiles reachable through open (non-solid) tiles from the start. */
function flood(l: Layout): Set<number> {
  const start = l.spawns.find((s) => s.kind === 'start')!;
  const seen = new Set([start.y * l.w + start.x]);
  const stack = [start.y * l.w + start.x];
  while (stack.length) {
    const i = stack.pop()!;
    for (const j of [i - 1, i + 1, i - l.w, i + l.w]) {
      if (j < 0 || j >= l.tiles.length || seen.has(j) || isSolidTile(l.tiles[j]!)) continue;
      seen.add(j);
      stack.push(j);
    }
  }
  return seen;
}

const FINDS = new Set(['foe', 'elite', 'boss', 'chest', 'desk', 'circle', 'moss', 'inscription', 'pool']);

describe('room chunks', () => {
  it('every chunk parses and has sockets', () => {
    expect(CELLARS.length).toBeGreaterThanOrEqual(8);
    for (const c of CELLARS) expect(c.sockets.length).toBeGreaterThan(0);
  });
});

describe('generator', () => {
  it('makes 200 layouts without failing, each connected, with every anchor', () => {
    for (let seed = 0; seed < 200; seed++) {
      const p = at(3 + (seed % 5));
      const l = generate(seed * 7919 + 13, 1, p);
      const kinds = l.rooms.map((r) => r.kind);
      for (const k of ['door', 'desk', 'boss', 'pool', 'tea', 'inscription', 'circle']) expect(kinds, `seed ${seed}: ${k}`).toContain(k);
      const main = l.path.slice(0, -1);
      expect(main.length).toBeGreaterThanOrEqual(8);
      expect(main.length).toBeLessThanOrEqual(12);
      expect(l.rooms[l.path[l.path.length - 2]!]!.kind).toBe('boss');
      const branches = l.rooms.filter((r) => !r.main && !l.rooms.some((o) => !o.main && o.parent === r.id)).length;
      expect(branches).toBeGreaterThanOrEqual(2);
      expect(branches).toBeLessThanOrEqual(3);
      const reach = flood(l);
      for (const r of l.rooms) {
        let hit = false;
        for (let y = r.y; y < r.y + r.h && !hit; y++) for (let x = r.x; x < r.x + r.w && !hit; x++) hit = reach.has(y * l.w + x);
        expect(hit, `seed ${seed}: room ${r.id} ${r.kind} reachable`).toBe(true);
        if (r.kind !== 'pool') expect(l.spawns.some((s) => s.room === r.id && FINDS.has(s.kind)), `seed ${seed}: room ${r.id} ${r.kind} has a fight or a find`).toBe(true);
      }
    }
  });

  it('exposes the art anchors of every placed room, inside the room and on open tiles', () => {
    const l = generate(77, 1, at(3));
    for (const r of l.rooms) {
      expect(r.decor.length, `room ${r.id} decor`).toBeGreaterThanOrEqual(3);
      expect(r.lights.length, `room ${r.id} lights`).toBeGreaterThanOrEqual(1);
      for (const p of [...r.decor, ...r.lights]) {
        expect(l.roomAt[p.y * l.w + p.x]).toBe(r.id);
        expect(isSolidTile(l.tiles[p.y * l.w + p.x]!)).toBe(false);
      }
    }
  });

  it('puts Moss on a side branch until she is met', () => {
    for (let seed = 0; seed < 50; seed++) {
      const tea = generate(seed, 1, at(2)).rooms.find((r) => r.kind === 'tea')!;
      expect(tea.main).toBe(false);
    }
  });

  it('drops the inscription once Call is known and the circle before loop 3', () => {
    const known = generate(5, 1, at(1, { spellsKnown: ['spark', 'shove', 'glow', 'call'] }));
    expect(known.rooms.some((r) => r.kind === 'inscription')).toBe(false);
    expect(known.rooms.some((r) => r.kind === 'circle')).toBe(false);
  });

  it('is reproducible from the seed', () => {
    const a = generate(42, 1, at(4));
    const b = generate(42, 1, at(4));
    expect(Array.from(a.tiles)).toEqual(Array.from(b.tiles));
  });

  it('every room is walkable for the bots (nav graph reaches every room)', () => {
    for (let seed = 0; seed < 60; seed++) {
      const l = generate(seed * 31 + 1, 1, at(3));
      const nav = buildNav(l.w, l.h, l.tiles);
      const start = l.spawns.find((s) => s.kind === 'start')!;
      const rooms = reachableFrom(nav, l, start.x, start.y);
      expect(rooms.size, `seed ${seed}`).toBe(l.rooms.length);
    }
  });

  it('loop 1 is the fixed short layout', () => {
    const l = firstLoopLayout();
    expect(l.scripted).toBe(true);
    expect(l.rooms.map((r) => r.kind)).toEqual(['door', ...FIRST_LOOP_CHAIN.map(([, k]) => k), 'boss']);
  });
});
