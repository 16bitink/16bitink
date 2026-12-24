import { describe, expect, it } from 'vitest';
import { chunksOf, ICE_TOP, iceDepth, iceHop, lidOver, restOn, slide, smashDown, SMASH_DOWN, SOLID, touches } from '../src/logic/ice';
import { grown, hanging, ICICLE_LONG, REGROW, SHAKE, stepIcicle, wakes, type Icicle } from '../src/logic/icicle';

const DT = 1 / 60;
describe('ice sheets', () => {
  it('breaks into pieces that cover the whole sheet with no gap', () => {
    const c = chunksOf([{ from: -10, to: 7, need: 2 }]);
    expect(c[0]!.x - c[0]!.half).toBeCloseTo(-10);
    expect(c.at(-1)!.x + c.at(-1)!.half).toBeCloseTo(7);
    for (let i = 1; i < c.length; i++) expect(c[i]!.x - c[i - 1]!.x).toBeCloseTo(c[i]!.half * 2);
    expect(chunksOf()).toEqual([]);
    expect(chunksOf([{ from: 0, to: 1, need: 1 }])).toHaveLength(1);
  });
  it('leaves a hole a full-grown fish fits through when one piece is gone', () => {
    const c = chunksOf([{ from: 0, to: 26, need: 1 }]).filter((_, i) => i !== 4);
    const gap = 26 / 10;
    expect(lidOver(c, gap * 4.5, 0.9)).toBe(0);
    expect(lidOver(c, gap * 2, 0.9)).toBeGreaterThan(0);
  });
  it('never breaks under your own hop along it, but does under a leap', () => {
    for (const slick of [0, 1, 2]) expect(smashDown(1, slick)).toBeGreaterThan(iceHop(slick) + 0.5);
    expect(smashDown(0, 2)).toBe(SMASH_DOWN);
  });
  it('hangs deeper the harder it is, and sees the hardest piece above you', () => {
    expect(iceDepth(1)).toBeLessThan(iceDepth(2));
    expect(iceDepth(3)).toBeLessThan(iceDepth(SOLID));
    const c = chunksOf([{ from: 0, to: 2, need: 1 }, { from: 2, to: 4, need: SOLID }]);
    expect(lidOver(c, 2, 0.5)).toBe(iceDepth(SOLID));
    expect(touches(c[0]!, 3, 0.5)).toBe(false);
  });
});

describe('sliding', () => {
  const run = (v: number, wish: number, seconds: number, slick = 0): number => {
    let s = v;
    for (let t = 0; t < seconds; t += DT) s = slide(s, wish, 1, slick, DT);
    return s;
  };
  it('never stops by itself, so nobody is stuck on the ice', () => {
    expect(run(0, 0, 1)).toBeGreaterThanOrEqual(3);
    expect(run(-0.2, 0, 1)).toBeLessThanOrEqual(-3);
  });
  it('gets faster where you steer, up to a limit, and faster with Slick belly', () => {
    expect(run(3, 6, 4)).toBeCloseTo(9);
    expect(run(3, 6, 4, 2)).toBeCloseTo(15);
  });
  it('can turn around on the ice', () => expect(run(6, -6, 3)).toBeLessThan(-3));
  it('keeps the speed of a leap for a while', () => {
    expect(run(14, 0, 0.2)).toBeGreaterThan(12);
    expect(run(14, 0, 3)).toBeLessThan(9.1);
  });
  it('rests on top of the ice', () => expect(restOn(0.5)).toBeGreaterThan(ICE_TOP));
});

describe('icicles', () => {
  const after = (s: Icicle, seconds: number, woken = false, fall = 8): Icicle => {
    let q = s;
    for (let t = 0; t < seconds; t += DT) q = stepIcicle(q, DT, woken, fall);
    return q;
  };
  it('hangs until something passes below it', () => {
    expect(after(hanging, 5)).toBe(hanging);
    expect(wakes(0.5, 3, 8)).toBe(true);
    expect(wakes(3, 3, 8)).toBe(false);
    expect(wakes(0, -1, 8)).toBe(false);
    expect(wakes(0, 9, 8)).toBe(false);
  });
  it('warns first, then falls, breaks on the ground and grows back', () => {
    const shaking = after(hanging, SHAKE * 0.8, true);
    expect(shaking.phase).toBe('shake');
    const falling = after(shaking, 0.3);
    expect(falling.phase).toBe('fall');
    expect(falling.drop).toBeGreaterThan(0);
    const gone = after(falling, 1.5);
    expect(gone.phase).toBe('gone');
    expect(grown(gone)).toBe(0);
    expect(after(gone, REGROW + 0.1)).toEqual(hanging);
    expect(grown(hanging)).toBe(1);
    expect(ICICLE_LONG).toBeGreaterThan(1);
  });
});
