import { describe, expect, it } from 'vitest';
import { CHAPTER_2 } from '../content/chapter2';
import { LEVELS } from '../src/levels/chapters';
import { makeField } from '../src/levels/field';
import { NOTICES, SETTING_OUT, STANDS_BACK, steer, TURN, type Chase } from '../src/logic/chase';

const DT = 1 / 60;
const run = (c: Chase, seconds: number, dx: number, pace = 3.7): Chase => Array.from({ length: Math.round(seconds / DT) }).reduce<Chase>((s) => steer(s, DT, dx, pace), c);

describe('a giant on the hunt', () => {
  it('gets up to speed, and never jumps to it', () => {
    expect(run(SETTING_OUT, 0.1, 20).vx).toBeLessThan(1);
    expect(run(SETTING_OUT, 4, 20).vx).toBeCloseTo(3.7, 1);
  });
  it('needs well over a second to come round when you slip past it', () => {
    const fast = run(SETTING_OUT, 4, 20);
    expect(run(fast, NOTICES * 0.8, -6).dir).toBe(1);
    const turning = run(fast, NOTICES + TURN * 0.7, -6);
    expect(turning.dir).toBe(-1);
    expect(turning.turning).toBeGreaterThan(0);
    expect(Math.abs(turning.vx)).toBeLessThan(0.6);
    expect(run(fast, NOTICES + TURN + 3, -6).vx).toBeLessThan(-3);
  });
  it('loses its speed at once when it hits a wall', () => expect(run(run(SETTING_OUT, 4, 20), 0.35, 20, 2.3).vx).toBeLessThan(2.5));
  it('does not flap about when you dart to and fro beside it', () => {
    let c = run(SETTING_OUT, 4, 20);
    let turns = 0;
    for (let i = 0; i < 600; i++) {
      const next = steer(c, DT, Math.sin(i / 8) * 5, 3.7);
      if (next.dir !== c.dir) turns++;
      c = next;
    }
    expect(turns).toBe(0);
  });
  it('waits further back than it can bite', () => expect(STANDS_BACK).toBeGreaterThan(9));
});

describe('side caves of a chase', () => {
  for (const level of [LEVELS[8]!, ...CHAPTER_2.filter((l) => l.goal.kind === 'escape')]) it(`${level.number}: hide you, and the open way does not`, () => {
    const field = makeField(level);
    const exit = level.crystals.find((c) => c.exit)!;
    const side = level.pearls.filter(([x, y]) => field.uncut(x, y) < -1 && x < exit.x);
    expect(side.length).toBeGreaterThan(0);
    for (const [x, y] of side) expect(field.buried(x, y), `pearl at ${x},${y}`).toBe(true);
    expect(field.buried(...level.start)).toBe(false);
    for (const w of level.walls ?? []) expect(field.buried(w.x, 0), 'a hole in a root is no shelter').toBe(false);
  });
});
