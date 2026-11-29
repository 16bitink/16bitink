/**
 * The paved driveway apron between a turning head and the port's gate (the owner, November 29: "the road doesn't reach
 * the port"): it exists as render data, spans the gate's width, and no tyre rut lies under it.
 */
import { describe, expect, it } from 'vitest';
import { createCity } from '../src/city/city';
import { SAFFRON } from '../src/city/defs/saffron';
import { PORT_GATE, WORKS_JUNCTION } from '../src/city/defs/saffronMap';
import { GATED, markOnApron, apronsOf } from '../src/city/desert/driveApron';
import { footprintOf } from '../src/city/desert/trackFoot';
import { apronShapes } from '../src/render/ground/roadShape';
import { inner } from './city-helpers';

describe('the port gate\'s driveway apron', () => {
  it('is drawn from the head to the gate, gate wide, and no rut lies under it', () => {
    const city = createCity(SAFFRON, 1);
    city.apply({ t: 'next' });
    expect(city.apply({ t: 'road', cells: [{ gx: 16, gy: 11 }, { gx: 42, gy: 11 }], type: 'street', over: true }).ok).toBe(true);
    // Year 2's port users cross the sand: ruts where the port street will run, and over the gap to the gate.
    while (city.year === 1 || city.phase !== 'day') { if (city.phase !== 'day') city.apply({ t: 'next' }); else city.advance(20); }
    while (city.phase === 'day') city.advance(20);
    while (city.phase !== 'day') city.apply({ t: 'next' });
    // Ruts were worn in the gap between the gate and where the street will end.
    expect(city.tracks!.filter((t) => Math.abs(t.gx - PORT_GATE[0]) <= 1 && t.gy >= PORT_GATE[1] && t.gy <= PORT_GATE[1] + 2).length).toBeGreaterThan(0);
    inner(city).money = 1e9;
    expect(city.apply({ t: 'road', cells: [{ gx: WORKS_JUNCTION[0], gy: WORKS_JUNCTION[1] }, { gx: PORT_GATE[0], gy: PORT_GATE[1] + 2 }], type: 'street', over: true }).ok).toBe(true);
    const port = city.lots.find((l) => l.kind === 'port')!;
    const aprons = apronShapes(city);
    expect(aprons).toHaveLength(1);
    const a = aprons[0]!.apron;
    expect(a.lot).toBe(port.id);
    expect(a.half * 2).toBe(GATED.portworks!.width);
    // Gate on the lot's front, in line with its driveway; the join lies down in the head's paving.
    expect(a.gate.y).toBeGreaterThanOrEqual((port.gy + port.h) * 40);
    expect(a.join.y).toBeGreaterThan(a.gate.y);
    const under = (): string[] => (city.tracks ?? []).filter((t) => markOnApron(apronsOf(city.lots, footprintOf(inner(city).net), inner(city).net.roads), t.x, t.y, t.a)).map((t) => `${t.gx},${t.gy}`);
    expect(under()).toEqual([]);
    for (let k = 0; k < 2; k++) {
      while (city.phase !== 'day') city.apply({ t: 'next' });
      while (city.phase === 'day') city.advance(20);
      expect(under()).toEqual([]);
    }
  }, 300_000);
});
