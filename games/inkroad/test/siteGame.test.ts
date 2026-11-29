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
import { VEHICLE_PX, vehicleKey, type VehiclePart } from '../src/render/site/vehicleKit';
import { lookOf } from '../src/sim/worksLook';
import type { SiteState } from '../src/city/build/site';
import { crewWalkers, footSeconds, WALK_PX_S, type Walker } from '../src/render/site/crewWalk';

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
        expect(lookOf(v.tint), 'a works lorry wears its load\'s look').not.toBeNull();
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

  it('a crew steps off at the door one by one and walks to the gate; at the evening stop it walks out and boards', () => {
    const walk = { door: { x: 100, y: 100 }, gate: { x: 130, y: 100 }, since: 10, out: false, crew: 45 };
    const at = (now: number, out = false): Walker[] => crewWalkers({ uid: 1, kind: 'bus', walk: { ...walk, out, now } });
    expect(at(10)).toHaveLength(0);
    const early = at(10.2);
    expect(early).toHaveLength(1);
    expect(Math.hypot(early[0]!.x - 100, early[0]!.y - 100)).toBeLessThan(WALK_PX_S * 0.21);
    expect(at(10 + footSeconds(walk) + 0.01)).toHaveLength(0);
    const boarding = at(10.2, true);
    expect(boarding.every((w) => w.id.includes(':o') && Math.hypot(w.x - 130, w.y - 100) < WALK_PX_S * 0.21)).toBe(true);
  });

  it('buses drop their crews at the yard gate and collect every one there in the evening; walkers come and go only by the door or the gate', () => {
    const city = createCity(SAFFRON, 1);
    while (city.phase !== 'day') city.apply({ t: 'next' });
    const last = new Map<string, { w: Walker; ends: { x: number; y: number }[] }>();
    let ins = 0, outs = 0, inGate = 0, boarded = 0;
    const wentIn = new Map<number, number>(), cameOut = new Map<number, number>();
    const bump = (m: Map<number, number>, k: number): void => { m.set(k, (m.get(k) ?? 0) + 1); };
    const tol = WALK_PX_S * 0.1 + 1;
    const near = (w: Walker, ps: readonly { x: number; y: number }[]): boolean => ps.some((p) => Math.hypot(p.x - w.x, p.y - w.y) < tol);
    while (city.phase === 'day') {
      city.advance(0.1);
      const now = new Map<string, { w: Walker; ends: { x: number; y: number }[] }>();
      for (const v of city.sandCars ?? []) for (const w of crewWalkers(v)) {
        const ends = [v.walk!.gate, v.walk!.door];
        // The morning's drop and the evening's pick-up are beside the gate: a short walk, never across the bus line.
        expect(Math.hypot(ends[0]!.x - ends[1]!.x, ends[0]!.y - ends[1]!.y)).toBeLessThan(80);
        if (!last.has(w.id)) expect(near(w, ends), `${w.id} appears at ${w.x},${w.y}`).toBe(true);
        now.set(w.id, { w, ends });
        if (w.id.includes(':i')) ins += 1; else outs += 1;
      }
      for (const [id, o] of last) if (!now.has(id)) {
        expect(near(o.w, o.ends), `${id} vanishes at ${o.w.x},${o.w.y}`).toBe(true);
        const bus = Number(id.split(':')[0]);
        if (id.includes(':i')) { inGate += 1; bump(wentIn, bus); } else { boarded += 1; bump(cameOut, bus); }
      }
      last.clear();
      for (const [id, o] of now) last.set(id, o);
    }
    expect(ins).toBeGreaterThan(0);
    expect(outs).toBeGreaterThan(0);
    expect(inGate).toBeGreaterThan(0);
    expect(boarded).toBeGreaterThan(0);
    // Nobody stays out of sight: every figure that walked in through the gate walked out and boarded its bus.
    for (const [bus, n] of wentIn) expect(cameOut.get(bus) ?? 0, `bus ${bus}`).toBe(n);
  }, 300_000);
});
