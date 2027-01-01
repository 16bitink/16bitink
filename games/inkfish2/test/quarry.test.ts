import { describe, expect, it } from 'vitest';
import { goalLines } from '../src/coop/goalLines';
import { HUNTS } from '../src/coop/hunts';
import type { CoopLevel } from '../src/coop/levels';
import { ABOVE, QUARRY_SIZE, type QuarryAt } from '../src/coop/quarry';
import { PAUSE } from '../src/coop/team';
import { makeField } from '../src/levels/field';
import { readToPlayer, writeToPlayer } from '../src/party/messages';
import { GROW_AT, isMeal, partySize } from '../src/party/rules';
import { crew, nearest, type At, type Crew } from './swimmers';

const byKind = (kind: string): CoopLevel => HUNTS.find((l) => l.quarry?.kind === kind)!;
const [DART, BIRD, THORN] = [byKind('dart'), byKind('bird'), byKind('thorn')];


describe('a dart', () => {
  /** One goes to its left and the other to its right. Once both are near, they close in. */
  const chase = (c: Crew) => (id: number): At | undefined => {
    const [p, o] = [c.at[id]!, c.at[1 - id]!];
    const far = (q: QuarryAt, r: { x: number; y: number }): number => Math.hypot(q.x - r.x, q.y - r.y);
    const q = [...c.all()].filter((f) => f.mood !== 'caught').sort((f, g) => far(f, p) + far(f, o) - far(g, p) - far(g, o))[0];
    if (!q) return undefined;
    const side = id ? 1 : -1;
    if (q.mood === 'torn' || (far(q, p) < 12 && far(q, o) < 12)) return [q.x, q.y];
    return (p.x - q.x) * side > 5 ? [q.x + side * 7, q.y] : [q.x + side * 11, Math.min(5, q.y + 8)];
  };
  it('is faster than a friend alone who follows it', () => {
    // The other one is there, but far away in the cave.
    const c = crew(DART, 2);
    c.put(1, [0, -26]);
    c.run(45, (id) => (id ? undefined : (() => { const q = nearest(c, c.at[0]!)!; return [q.x, q.y]; })()), () => c.left() === 0);
    expect(c.left()).toBe(DART.quarry!.at.length);
  });
  it('is caught by two who come from both sides, and both eat', () => {
    const c = crew(DART, 2);
    const before = [c.food(0), c.food(1)];
    expect(c.run(150, chase(c), () => c.left() === 0)).toBeLessThan(150);
    expect(c.food(0)).toBeGreaterThan(before[0]!);
    expect(c.food(1)).toBeGreaterThan(before[1]!);
    c.run(12, () => undefined);
    expect(c.sea.team!.result).toBe('won');
  });
  it('tires when there is nobody to help', () => {
    const c = crew(DART, 1);
    expect(c.run(170, () => { const q = nearest(c, c.at[0]!); return q && [q.x, q.y]; }, () => c.left() < DART.quarry!.at.length)).toBeLessThan(170);
  });
});

describe('a flying animal', () => {
  it('stays up and out of reach while the small fish are deep', () => {
    const c = crew(BIRD, 2);
    c.run(40, () => [-58, 2]);
    expect(c.all().every((q) => q.mood === 'calm' && q.y > BIRD.surface + ABOVE - 1)).toBe(true);
    expect(c.prey().every((f) => f.y < BIRD.surface - 2.6)).toBe(true);
  });
  /** One drives small fish up from below, the other waits behind. */
  const lure = (c: Crew, other: (q: QuarryAt) => At) => (id: number): At | undefined => {
    const q = nearest(c, c.at[0]!);
    if (!q) return undefined;
    if (id === 1) return other(q);
    const f = [...c.prey()].filter((o) => Math.abs(o.x - q.x) < 9).sort((a, b) => b.y - a.y)[0];
    return f ? [f.x, Math.min(f.y - 2.5, 1)] : [q.x, -8];
  };
  it('comes down for a fish that friends drive up, and is caught from behind', () => {
    const c = crew(BIRD, 2);
    let dir = 1;
    const s = c.run(150, lure(c, (q) => {
      if (Math.abs(q.vx) > 0.25) dir = Math.sign(q.vx);
      return q.mood === 'sits' ? [q.x, q.y] : [q.x - dir * 6, 1];
    }), () => c.left() === 0);
    expect(s).toBeLessThan(150);
  });
  it('flies off when somebody comes at it from the front', () => {
    const c = crew(BIRD, 2);
    let sat = 0;
    c.run(60, lure(c, (q) => {
      if (q.mood === 'sits') sat++;
      return [q.x + (Math.sign(q.vx) || 1) * 5, 4];
    }), () => sat > 0);
    expect(c.left()).toBe(3);
  });
});

describe('a snap flower', () => {
  const [fx, fy] = THORN.quarry!.flowers![1]!;
  it('shuts on a friend who swims into it empty, and they come back small', () => {
    const c = crew(THORN, 2);
    c.run(5, () => undefined);
    c.put(0, [fx, fy + 2]);
    c.run(1.5, (id) => (id ? undefined : [fx, fy]));
    expect(c.of(0).trap).toBeGreaterThan(0);
    expect(c.view().quarry!.flowers[1]).toBe('shut');
    c.run(PAUSE + 1, () => undefined);
    expect(c.of(0).trap).toBe(0);
    expect(c.view().quarry!.flowers[1]).toBe('open');
  });
  it('holds a thornfish driven into it, which nobody could bite before', () => {
    const c = crew(THORN, 2);
    let bitten = false;
    const s = c.run(170, (id) => {
      const q = nearest(c, c.at[0]!);
      if (!q) return undefined;
      if (q.mood === 'held') return [q.x, q.y + 1.2];
      const g = [...THORN.quarry!.flowers!].sort((a, b) => Math.abs(a[0] - q.x) - Math.abs(b[0] - q.x))[0]!;
      const p = c.at[id]!;
      if (Math.hypot(p.x - q.x, p.y - q.y) < 1) bitten = true;
      const d = Math.hypot(q.x - g[0], q.y - g[1]) || 1;
      // Behind it, seen from the flower, and the other a little above.
      return [q.x + ((q.x - g[0]) / d) * 3.4, q.y + ((q.y - g[1]) / d) * 3.4 + id * 1.5];
    }, () => c.left() === 0);
    expect(s, `bitten ${bitten}`).toBeLessThan(170);
  });
  it('is no way to eat a thornfish in open water', () => {
    const c = crew(THORN, 2);
    c.run(20, (id) => { const q = nearest(c, c.at[id]!)!; return q.mood === 'held' ? [0, 3] : Math.hypot(q.x - fx, q.y - fy) < 99 ? [q.x, Math.max(q.y, -6)] : undefined; });
    expect(c.all().every((q) => q.mood !== 'caught')).toBe(true);
  });
});

describe('what there is to hunt', () => {
  it.each([DART, BIRD, THORN].map((l) => [l.name, l] as const))('%s: a meal for everybody from the start, in open water', (_n, level) => {
    const field = makeField(level);
    const { kind, at, flowers = [] } = level.quarry!;
    expect(isMeal(QUARRY_SIZE[kind], partySize(GROW_AT[level.begin - 1]!))).toBe(true);
    for (const p of [...at, ...flowers]) expect(field.solid(...p), `${p}`).toBeGreaterThan(1);
    for (const f of flowers) for (const p of [...at, ...level.homes]) expect(Math.hypot(f[0] - p[0], f[1] - p[1])).toBeGreaterThan(4);
  });
  it('is counted, and arrives on every screen as it was sent', () => {
    const c = crew(THORN, 2);
    expect(goalLines(THORN, c.view(), 2)).toEqual(['Thornfish caught: 0 of 4']);
    const text = writeToPlayer(c.sea.view(1));
    const back = readToPlayer(text) as ReturnType<typeof c.sea.view>;
    expect(back.team!.quarry!.flowers).toEqual(c.view().quarry!.flowers);
    expect(back.team!.quarry!.all.map((q) => q.mood)).toEqual(c.all().map((q) => q.mood));
    const raw = JSON.parse(text) as { w: unknown[] };
    for (const bad of [5, [], [[]], [[[0, 0, 0, 0, 99]], []], [[], [9]], [[], 3]]) expect(readToPlayer(JSON.stringify({ ...raw, w: [...raw.w.slice(0, 21), bad] }))).toBeUndefined();
    expect(readToPlayer(JSON.stringify({ ...raw, w: [...raw.w.slice(0, 21), null] }))).toBeDefined();
  });
});
