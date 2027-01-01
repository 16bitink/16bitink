import { describe, expect, it } from 'vitest';
import { goalLines } from '../src/coop/goalLines';
import { HUNTS } from '../src/coop/hunts';
import type { CoopLevel } from '../src/coop/levels';
import { clearLine } from '../src/coop/light';
import { makeField } from '../src/levels/field';
import { tailOf } from '../src/coop/wounds';
import { GIANT_SIZE } from '../src/coop/giant';
import { crew, nearest, type At, type Crew } from './swimmers';

const byId = (id: string): CoopLevel => HUNTS.find((l) => l.id === id)!;
const [BALL, HIDE, WARDEN] = [byId('h-the-bait-ball'), byId('h-two-ways-out'), byId('h-the-warden')];
/** The same sea without its predator, where only the catch matters. */
const quiet = (l: CoopLevel): CoopLevel => ({ ...l, predators: [] });
const gap = (a: { x: number; y: number }, b: { x: number; y: number }): number => Math.hypot(a.x - b.x, a.y - b.y);

describe('a shoal', () => {
  /** Both come from below. One stays there, the other eats, and then they change places. */
  const turns = (c: Crew, until: { eater: number; share: number }) => (id: number): At | undefined => {
    const q = nearest(c, c.at[0]!);
    if (!q) return undefined;
    if (q.share !== until.share) Object.assign(until, { share: q.share, eater: 1 - until.eater });
    if (q.mood === 'torn' && id === until.eater) return [q.x, q.y];
    return [q.x + (id ? 1.5 : -1.5), q.y - 4];
  };
  it('is eaten by two who take turns', () => {
    const c = crew(quiet(BALL), 2);
    expect(c.run(200, turns(c, { eater: 0, share: 1 }), () => c.left() === 0)).toBeLessThan(200);
    c.run(12, () => undefined);
    expect(c.sea.team!.result).toBe('won');
  });
  it('can also be eaten alone, when nobody else is there', () => {
    const c = crew(quiet(BALL), 1);
    expect(c.run(200, () => { const q = nearest(c, c.at[0]!); return q && (q.mood === 'torn' ? [q.x, q.y] : [q.x, q.y - 4]); }, () => c.left() < 3)).toBeLessThan(200);
  });
  it('cannot be bitten in open water, and dives back home when it is left alone', () => {
    const c = crew(quiet(BALL), 2);
    c.run(25, () => { const q = nearest(c, c.at[0]!)!; return [q.x, Math.min(q.y + 3, 5)]; });
    expect(c.all().every((q) => q.share === 1)).toBe(true);
    c.put(0, [-60, 4]);
    c.put(1, [-60, 3]);
    c.run(20, () => undefined);
    c.all().forEach((q, i) => expect(gap(q, { x: BALL.quarry!.at[i]![0], y: BALL.quarry!.at[i]![1] })).toBeLessThan(5));
  });
});

describe('a spongefish', () => {
  const holes = HIDE.quarry!.holes!;
  const pairOf = (c: Crew): number => c.all().findIndex((q) => q.mood !== 'caught');
  it('has two sponges with open water between them', () => {
    const field = makeField(HIDE);
    expect(holes.length).toBe(HIDE.quarry!.at.length * 2);
    HIDE.quarry!.at.forEach(([x, y], i) => {
      const [a, b] = [holes[i * 2]!, holes[i * 2 + 1]!].map(([hx, hy]) => ({ x: hx, y: hy })) as [{ x: number; y: number }, { x: number; y: number }];
      expect(clearLine(field.solid, a, b) && clearLine(field.solid, a, { x, y }) && clearLine(field.solid, b, { x, y })).toBe(true);
      expect(field.solid(a.x, a.y)).toBeGreaterThan(1);
    });
  });
  it('has nowhere to go with a friend at each, and is caught', () => {
    const c = crew(quiet(HIDE), 2);
    const s = c.run(150, (id) => {
      const i = pairOf(c);
      if (i < 0) return undefined;
      const q = c.all()[i]!;
      return q.mood === 'torn' ? [q.x, q.y] : [holes[i * 2 + id]![0], holes[i * 2 + id]![1] + 1];
    }, () => c.left() === 0);
    expect(s).toBeLessThan(150);
  });
  it('always gets away from one alone while the other is elsewhere', () => {
    const c = crew(quiet(HIDE), 2);
    c.put(1, [0, 4]);
    c.run(40, (id) => (id ? undefined : [c.all()[0]!.x, c.all()[0]!.y + 0.5]));
    expect(c.left()).toBe(4);
  });
  it('gets tired when there is nobody to help', () => {
    const c = crew(quiet(HIDE), 1);
    expect(c.run(90, () => [c.all()[0]!.x, c.all()[0]!.y + 0.3], () => c.left() < 4)).toBeLessThan(90);
  });
});

describe('the Warden', () => {
  const giant = (c: Crew) => c.view().giant!;
  const state = (c: Crew) => c.view().hunt!.at(-1)!;
  /** Everybody keeps a crystal between them and it, and goes for its tail while it sees stars. */
  const fight = (c: Crew) => (id: number): At | undefined => {
    const g = c.view().giant;
    if (!g) return undefined;
    const p = c.at[id]!;
    if (state(c).soft) {
      const t = tailOf(g, GIANT_SIZE);
      return [t.x, t.y];
    }
    const helper = c.sea.view(1).hunters.find((h) => h && gap(h, p) < 7);
    const whole = WARDEN.crystals.filter((_, i) => !c.view().broken[i]).map((k) => ({ k, d: Math.hypot(k.x - p.x, k.y - p.y) })).sort((a, b) => a.d - b.d)[0];
    if (!whole || helper) return [p.x + Math.sign(p.x - g.x || 1) * 6, 3];
    // Out of its sight nothing happens: somebody has to show themselves.
    if (g.after === null && id === 0) return [g.x + g.dir * 11, g.y];
    const { k } = whole;
    const d = Math.hypot(k.x - g.x, k.y - g.y) || 1;
    return [k.x + ((k.x - g.x) / d) * (5 + id), k.y + ((k.y - g.y) / d) * (5 + id)];
  };
  it('cannot be bitten while it is awake', () => {
    const c = crew({ ...WARDEN, crystals: [], predators: [] }, 2);
    c.run(5, () => undefined);
    for (let s = 0; s < 60; s++) {
      const t = tailOf(giant(c), GIANT_SIZE);
      c.put(1, [t.x, t.y]);
      c.run(0.1, () => undefined);
    }
    expect(state(c).left).toBe(1);
    expect(state(c).soft).toBe(false);
  });
  it.each([2, 4])('gives up against %i friends who make it run into the crystals, and its helpers leave with it', (size) => {
    const seeds = [5, 11, 23];
    const won = seeds.map((seed) => {
      const c = crew(WARDEN, size, seed);
      let helped = 0;
      const seconds = c.run(420, (id) => ((helped = Math.max(helped, c.sea.team!.pack!.filter((b) => !b.gone).length)), fight(c)(id)), () => c.sea.team!.result !== undefined);
      return { result: c.sea.team!.result, helped, seconds };
    });
    expect(won.filter((w) => w.result === 'won').length, JSON.stringify(won)).toBeGreaterThanOrEqual(2);
    expect(won.some((w) => w.helped > 0)).toBe(true);
  });
  it('goes down much faster when everybody bites', () => {
    const time = (lazy: boolean): number => {
      const c = crew({ ...WARDEN, predators: [] }, 2);
      const play = fight(c);
      return c.run(420, (id) => (id && lazy ? [-60, 4] : play(id)), () => c.sea.team!.result !== undefined);
    };
    const [both, one] = [time(false), time(true)];
    expect(both).toBeLessThan(one * 0.8);
  });
  it('says what to do next', () => {
    const c = crew(WARDEN, 2);
    expect(goalLines(WARDEN, c.view(), 2)).toEqual(['Lead the Warden into a crystal']);
    expect(c.sea.team!.pack!.every((b) => b.gone), 'its helpers are not there yet').toBe(true);
  });
});
