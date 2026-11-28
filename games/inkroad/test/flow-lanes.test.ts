import { describe, expect, it } from 'vitest';
import { LOS, shownRatio } from '../src/sim/laneMeasure';
import { armTo, createTraffic, cross, drive, gateFlows, gateNode } from './sim.helpers';

const gate = (net: Parameters<typeof gateNode>[0], id: string) => ({ gate: gateNode(net, id) });
type Net = ReturnType<typeof cross>;

/** The lowest each lane of `roads` ever showed, keyed `road/dir/lane`. */
function lowest(t: ReturnType<typeof createTraffic>, roads: readonly number[], seen: Map<string, number>): void {
  for (const r of roads) for (const l of t.laneStats(r)) {
    const k = `${r}/${l.dir}/${l.lane}`;
    seen.set(k, Math.min(seen.get(k) ?? 1, l.speedRatio));
  }
}
const worst = (seen: Map<string, number>, only: (k: string) => boolean = () => true): number => Math.min(1, ...[...seen].filter(([k]) => only(k)).map(([, v]) => v));
const arms = (net: Net): number[] => ['W', 'E', 'N', 'S'].map((a) => armTo(net, a));

describe('flow per lane', () => {
  it('one car turning into its home on an empty street never makes the street red', () => {
    const net = cross(10, 'street');
    const t = createTraffic(net, 1);
    const seen = new Map<string, number>();
    drive(t, [{ from: gate(net, 'W'), to: { road: armTo(net, 'E'), s: 250, offRoad: true, lead: 14 }, perMin: 8 }], 120, 1, () => lowest(t, arms(net), seen));
    expect(worst(seen)).toBeGreaterThan(LOS.jammed);
    for (const r of arms(net)) for (const l of t.laneStats(r)) expect(l.speedRatio).toBeGreaterThanOrEqual(LOS.free);
  });

  it('a queue in one direction leaves the other direction green', () => {
    const net = cross(10, 'street');
    const t = createTraffic(net, 1);
    const w = armTo(net, 'W');
    t.block({ road: w, s: 200 }, 200, 3);
    drive(t, gateFlows(net, [['W', 'E', 30], ['E', 'W', 8]]), 120);
    const lanes = t.laneStats(w);
    const jammed = lanes.filter((l) => l.speedRatio < LOS.jammed), free = lanes.filter((l) => l.speedRatio >= LOS.free);
    expect(jammed).toHaveLength(1);
    expect(free).toHaveLength(1);
    expect(jammed[0]!.dir).toBe(-free[0]!.dir);
    expect(jammed[0]!.queue).toBeGreaterThan(2.5);
  });

  it('on a two-lane approach a queue in one lane leaves the other lane out of the red', () => {
    const net = cross(10, 'avenue', 'yield');
    const t = createTraffic(net, 1);
    const w = armTo(net, 'W');
    t.block({ road: w, s: 250 }, 500, 3); // stands in the outer (right) lane
    const seen = new Map<string, number>();
    drive(t, gateFlows(net, [['W', 'E', 14]]), 240, 1, () => lowest(t, [w], seen));
    const right = [...seen].find(([k]) => k.endsWith('/1/1'))![1], left = [...seen].find(([k]) => k.endsWith('/1/0'))![1];
    expect(right).toBeLessThan(LOS.jammed);
    expect(left).toBeGreaterThan(LOS.jammed);
  });

  it('the road numbers other rules read still follow the lanes', () => {
    const net = cross(10, 'street');
    const t = createTraffic(net, 1);
    const w = armTo(net, 'W');
    t.block({ road: w, s: 200 }, 200, 3);
    drive(t, gateFlows(net, [['W', 'E', 30]]), 120);
    expect(t.roadStats(w).speedRatio).toBeLessThan(LOS.jammed);
    expect(t.roadStats(w).queue).toBeGreaterThan(2.5);
  });
});

describe('shownRatio', () => {
  it('a thin lane is never red, a real queue can be', () => {
    expect(shownRatio(0, 1, 1)).toBeGreaterThanOrEqual(0.4);
    expect(shownRatio(0, 2, 0)).toBeGreaterThanOrEqual(0.4);
    expect(shownRatio(0.1, 6, 5)).toBeLessThan(LOS.jammed);
    expect(shownRatio(0.9, 6, 5)).toBe(0.9);
  });
});
