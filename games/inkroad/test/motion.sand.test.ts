/**
 * The car motion rules on sand (docs/inkroad-build.md "Car motion rules", "Saffron Bay grows on your streets"): the
 * works' buses and lorries crossing the desert to the port move like real vehicles, step by step as drawn: no sideways
 * slip, no turning in place, no curve tighter than a car turns, no faster than sand allows (about 22 km/h at the
 * game's pace), no two of them overlap, and no body ever touches water or rock (src/sim/solid.ts). Then the same
 * with the port road built, so they turn in at its gate.
 */
import { describe, expect, it } from 'vitest';
import { createCity } from '../src/city/city';
import { SAFFRON } from '../src/city/defs/saffron';
import { PORT_GATE } from '../src/city/defs/saffronMap';
import { SAND_SPEED } from '../src/city/desert/sandLine';
import { clockAt } from '../src/city/clock';
import { R_MIN } from '../src/sim/kinematics';
import { bodiesOverlap, bodyAt } from '../src/sim/vehicleSize';
import type { CityView, SandCarView } from '../src/sim/types';
import { bodyHits, type SolidWorld } from '../src/sim/solid';

const SLIP = 0.1;
const STILL = 0.05;
const RADIUS = 0.9 * R_MIN;
const SPEED_SLACK = 1.02;
const STEP = 0.1;

interface Breaches { slip: number; pivot: number; tight: number; fast: number; overlap: number; wet: number; night: number; seen: number; moves: number }

/** The coordinator's night rule: no works vehicle stands parked on the sand after eight (those driving home are fine). */
const NIGHT = clockAt(20, 'work');

const turn = (a: number): number => Math.atan2(Math.sin(a), Math.cos(a));

/** One step's checks for every sand vehicle, against the step before. */
function look(list: readonly SandCarView[], out: Breaches, world: SolidWorld): void {
  for (const v of list) {
    out.seen += 1;
    // No body ever on the water or a rock, on any frame (src/sim/solid.ts).
    if (bodyHits(world, bodyAt(v.kind, v.x, v.y, v.a)) !== null) out.wet += 1;
    const d = Math.hypot(v.x - v.x0, v.y - v.y0), da = Math.abs(turn(v.a - v.a0));
    if (d < STILL) { if (da > 0.01) out.pivot += 1; continue; }
    out.moves += 1;
    if (Math.abs(turn(Math.atan2(v.y - v.y0, v.x - v.x0) - (v.a + v.a0) / 2)) > SLIP) out.slip += 1;
    if (da > 1e-3 && d / da < RADIUS) out.tight += 1;
    if (d / STEP > SAND_SPEED * SPEED_SLACK) out.fast += 1;
  }
  for (let i = 0; i < list.length; i++) for (let j = i + 1; j < list.length; j++) {
    const p = list[i]!, q = list[j]!;
    if (bodiesOverlap(bodyAt(p.kind, p.x, p.y, p.a), bodyAt(q.kind, q.x, q.y, q.a))) out.overlap += 1;
  }
}

/** Works vehicles standing still on the sand (a step's move under STILL px): after eight none may. */
const parkedAtNight = (list: readonly SandCarView[]): number => list.filter((v) => Math.hypot(v.x - v.x0, v.y - v.y0) < STILL).length;

/** A whole workday, looked at every step. */
function day(city: CityView): Breaches {
  const out: Breaches = { slip: 0, pivot: 0, tight: 0, fast: 0, overlap: 0, wet: 0, night: 0, seen: 0, moves: 0 };
  const world: SolidWorld = { terrain: city.def.map, blocks: [] };
  while (city.phase !== 'day') city.apply({ t: 'next' });
  // The whole day and its weekend: the evening's last vehicles leave after the workday ends.
  while (city.phase === 'day') { city.advance(STEP); look(city.sandCars ?? [], out, world); if (city.clock >= NIGHT) out.night += parkedAtNight(city.sandCars ?? []); }
  return out;
}

describe('every vehicle on the sand moves like a real one', () => {
  it('the first workday: the works cross the desert from the highway to the port', () => {
    const b = day(createCity(SAFFRON, 1));
    expect(b.moves).toBeGreaterThan(2000);
    expect({ slip: b.slip, pivot: b.pivot, tight: b.tight, fast: b.fast, overlap: b.overlap, wet: b.wet, night: b.night }).toEqual({ slip: 0, pivot: 0, tight: 0, fast: 0, overlap: 0, wet: 0, night: 0 });
  });

  it('with the port road built they turn in at the gate, and those still out drive home over the sand', () => {
    const city = createCity(SAFFRON, 2);
    city.apply({ t: 'next' });
    city.apply({ t: "road", cells: [{ gx: 16, gy: 11 }, { gx: 42, gy: 11 }], type: "street", over: true });
    while (city.phase === 'day') city.advance(20);
    const b = day(city);
    expect({ slip: b.slip, pivot: b.pivot, tight: b.tight, fast: b.fast, overlap: b.overlap, wet: b.wet, night: b.night }).toEqual({ slip: 0, pivot: 0, tight: 0, fast: 0, overlap: 0, wet: 0, night: 0 });
  });

  it('with only the first street, year 2\'s port users cross the sand to the terminal\'s gate and wear a track', () => {
    const city = createCity(SAFFRON, 1);
    city.apply({ t: 'next' });
    expect(city.apply({ t: 'road', cells: [{ gx: 16, gy: 11 }, { gx: 42, gy: 11 }], type: 'street' }).ok).toBe(true);
    while (city.year === 1) { if (city.phase !== 'day') city.apply({ t: 'next' }); else city.advance(20); }
    expect(city.portLinked).toBe(false);
    const b = day(city);
    expect(b.moves).toBeGreaterThan(500);
    expect({ slip: b.slip, pivot: b.pivot, tight: b.tight, fast: b.fast, overlap: b.overlap, wet: b.wet, night: b.night }).toEqual({ slip: 0, pivot: 0, tight: 0, fast: 0, overlap: 0, wet: 0, night: 0 });
    // Their wheels wear a track up the gate's column (x 42) from the first street's end (row 11) to the gate (row 5).
    const worn = new Set((city.tracks ?? []).filter((t) => t.gx === PORT_GATE[0] && t.gy > PORT_GATE[1] && t.gy < 11).map((t) => t.gy));
    expect(worn.size).toBeGreaterThanOrEqual(4);
    // The way is kept clear of scenery (the scenery keeps off every sand way: src/render/upright/scenery.ts).
    expect((city.sandWays ?? []).some((w) => w.some((p) => Math.abs(p.x - PORT_GATE[0] * 40) < 20 && p.y < 8 * 40))).toBe(true);
  });
});

