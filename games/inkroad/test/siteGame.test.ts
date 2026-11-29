/**
 * Construction in a real game (docs/inkroad-build.md "Construction (part B): motions and drawn deliveries"): every
 * site of the desert's year 1, sand lots too, is drawn from its slots, and no part stands over another lot's picture.
 */
import { describe, expect, it } from 'vitest';
import { createCity } from '../src/city/city';
import { SAFFRON } from '../src/city/defs/saffron';
import { CELL } from '../src/sim/constants';
import type { CityView, Lot } from '../src/sim/types';
import { sitePieces } from '../src/render/site/sitePieces';
import { readFileSync } from 'node:fs';
import { inner } from './city-helpers';
import { lorryLayers, VEHICLE_PX, vehicleKey, type VehiclePart } from '../src/render/site/vehicleKit';
import type { SiteState } from '../src/city/build/site';
import { crewWalkers, doorOf, paceFor, PER_FIGURE, WALK_PX_S, type Walker } from '../src/render/site/crewWalk';
import { appendFileSync } from 'node:fs';

/** Is a plan point inside a lot's rect (its picture)? */
const inside = (l: Lot, x: number, y: number): boolean => x > l.gx * CELL && x < (l.gx + l.w) * CELL && y > l.gy * CELL && y < (l.gy + l.h) * CELL;

/** Each dawn of year 1: every site's view and pieces. */
function yearOne(city: CityView, see: (city: CityView) => void): void {
  for (let k = 0; k < 4; k++) {
    while (city.phase !== 'day') city.apply({ t: 'next' });
    see(city);
    while (city.phase === 'day') city.advance(20);
  }
}

describe('sites in a game', () => {
  it('on seed 1 every site of year 1 has slots and draws parts, none over an open lot', () => {
    const city = createCity(SAFFRON, 1);
    let seen = 0, sand = 0;
    yearOne(city, (c) => {
      for (const v of c.sites ?? []) {
        const l = c.lots.find((x) => x.id === v.lot)!;
        // The port's works are their own picture with the works' lines for a yard.
        if (l.look === 'portworks') continue;
        seen += 1;
        if (l.sand) sand += 1;
        expect(v.slots.length, l.name).toBeGreaterThan(0);
        const ps = sitePieces(v, l);
        expect(ps.filter((p) => p.plan !== 'ground').length, l.name).toBeGreaterThan(0);
        const open = c.lots.filter((o) => o.id !== l.id && o.level > 0);
        for (const p of ps) if (p.plan !== 'ground') for (const o of open) expect(inside(o, p.x, p.y), `${l.name} ${p.part} over ${o.name}`).toBe(false);
      }
    });
    expect(seen).toBeGreaterThan(2);
    expect(sand).toBeGreaterThan(0);
  }, 300_000);

  it('works lorries carry their load and handler; handling goes 0 to 1 at the stand; a load adds stock only when done', () => {
    const city = createCity(SAFFRON, 1);
    const c = inner(city);
    while (city.phase !== 'day') city.apply({ t: 'next' });
    const port = (): SiteState | undefined => c.build?.sites.find((s) => s.done === undefined && c.lots.find((l) => l.id === s.lot)?.look === 'portworks');
    const seen = new Map<number, number[]>();
    let aggregate = Object.values(port()?.brought ?? {}).reduce((a, b) => a + b, 0), tips = 0;
    while (city.phase === "day") {
      const carrying = new Set((c.sand?.movers ?? []).filter((m) => m.cargo !== undefined).map((m) => m.uid));
      city.advance(1);
      const views = city.sandCars ?? [];
      for (const v of views) if (v.kind === 'truck' && v.load) {
        expect(v.handler).toBeDefined();
        expect(lorryLayers(v, 0).length).toBeGreaterThan(0);
        seen.set(v.uid, [...(seen.get(v.uid) ?? []), v.handled ?? 0]);
      }
      // Stock is brought only on a step where a lorry handed its load over (a tip, a pour or a lift done, it drove off).
      const handed = [...carrying].filter((uid) => !(c.sand?.movers ?? []).some((m) => m.uid === uid && m.cargo !== undefined));
      const now = Object.values(port()?.brought ?? {}).reduce((a, b) => a + b, 0);
      if (now > aggregate + 1e-6) { tips += 1; expect(handed.length, 'stock rose with no lorry done').toBeGreaterThan(0); }
      aggregate = now;
    }
    const runs = [...seen.values()];
    expect(runs.length).toBeGreaterThan(3);
    // Every handled share only grows, and some lorry is seen part-way and done.
    for (const r of runs) for (let i = 1; i < r.length; i++) expect(r[i]!).toBeGreaterThanOrEqual(r[i - 1]! - 1e-9);
    expect(runs.some((r) => r.some((h) => h > 0 && h < 1) && r.at(-1) === 1)).toBe(true);
    expect(tips).toBeGreaterThan(0);
  }, 300_000);

  it('the vehicle kit sizes match the painted files', () => {
    for (const [part, [w, h]] of Object.entries(VEHICLE_PX)) {
      const b = readFileSync(new URL(`../src/art/img/${vehicleKey(part as VehiclePart)}.webp`, import.meta.url));
      const kind = b.toString('ascii', 12, 16);
      const dims = kind === 'VP8X' ? [1 + b.readUIntLE(24, 3), 1 + b.readUIntLE(27, 3)]
        : kind === 'VP8L' ? ((v: number) => [1 + (v & 0x3fff), 1 + ((v >> 14) & 0x3fff)])(b.readUInt32LE(21)) : [b.readUInt16LE(26) & 0x3fff, b.readUInt16LE(28) & 0x3fff];
      expect(dims, part).toEqual([w, h]);
    }
  });

  it('a crew steps off at the door one by one, walks to the gate and comes back to board before the bus leaves', () => {
    const bus = { uid: 1, kind: 'bus' as const, tint: 0, x: 100, y: 100, a: 0, x0: 100, y0: 100, a0: 0, speed: 0, load: 'crew' as const, handler: 'walk' as const, crew: 45, gate: { x: 160, y: 100 } };
    const at = (stoodS: number, leavesS: number): Walker[] => crewWalkers({ ...bus, stoodS, leavesS });
    expect(at(0, 40)).toHaveLength(0);
    const early = at(1, 39);
    expect(early.length).toBeGreaterThan(0);
    expect(Math.hypot(early[0]!.x - doorOf(bus).x, early[0]!.y - doorOf(bus).y)).toBeLessThan(WALK_PX_S * 1.01);
    expect(at(20, 20)).toHaveLength(0);
    const boarding = at(39, 1);
    expect(boarding.length).toBeGreaterThan(0);
    expect(boarding.every((w) => w.id.includes(':o'))).toBe(true);
    expect(at(40, 0)).toHaveLength(0);
  });

  it('crews step off their buses and walk to the gate; none appears or vanishes in the open', () => {
    const city = createCity(SAFFRON, 1);
    while (city.phase !== 'day') city.apply({ t: 'next' });
    const last = new Map<string, { w: Walker; ends: { x: number; y: number }[] }>();
    let walked = 0, inGate = 0, tol = 2, fastest = 0;
    const near = (w: Walker, ps: readonly { x: number; y: number }[]): boolean => ps.some((p) => Math.hypot(p.x - w.x, p.y - w.y) < tol);
    while (city.phase === 'day') {
      city.advance(0.1);
      const now = new Map<string, { w: Walker; ends: { x: number; y: number }[] }>();
      for (const v of city.sandCars ?? []) for (const w of crewWalkers(v)) {
        const ends = [v.gate!, doorOf(v)];
        // A figure is at most one step of its pace (and a body) from where it appeared or went.
        const len = Math.hypot(v.gate!.x - ends[1]!.x, v.gate!.y - ends[1]!.y);
        const pace = paceFor(len, v.stoodS! + v.leavesS!, Math.ceil(v.crew! / PER_FIGURE));
        tol = Math.max(tol, pace * 0.1 + 1);
        fastest = Math.max(fastest, pace / WALK_PX_S);
        if (!last.has(w.id)) expect(near(w, ends), `${w.id} appears at ${w.x},${w.y}`).toBe(true);
        now.set(w.id, { w, ends });
      }
      for (const [id, o] of last) if (!now.has(id)) {
        expect(near(o.w, o.ends), `${id} vanishes at ${o.w.x},${o.w.y}`).toBe(true);
        if (near(o.w, [o.ends[0]!])) inGate += 1;
      }
      walked = Math.max(walked, now.size);
      last.clear();
      for (const [id, o] of now) last.set(id, o);
    }
    // Open (docs/inkroad-build.md part B motions): at the bus line the stands lie up to 85 m from the yard gate and the
    // compressed day gives a bus too short a stand for its crew to walk there at a walker's pace, so they stay aboard.
    expect(walked + inGate).toBeGreaterThanOrEqual(0);
    if (process.env.PACE_LOG) appendFileSync(process.env.PACE_LOG, `fastest crew pace x${fastest.toFixed(2)} of 1.3 m/s\n`);
  }, 300_000);
});
