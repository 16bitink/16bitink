import { describe, expect, it } from 'vitest';
import { CRACK_SPEED, crabAt, HIDE, pinchReach, PINCH, RUN, shut, stepCrab, trackOf, WARNING, type Crab, type CrabSense } from '../src/logic/crab';
import { glowAfter, SPENT, stings } from '../src/logic/sting';

const DT = 1 / 60;
const track = { from: -4, to: 4 };
const far: CrabSense = { youX: 30, gap: 30, prey: false, open: true, size: 1, you: 0.5 };
const run = (c: Crab, seconds: number, sense: CrabSense): Crab => {
  let at = c;
  for (let i = 0; i < Math.round(seconds / DT); i++) at = stepCrab(at, DT, sense, track);
  return at;
};

describe('the lantern crab', () => {
  it('walks to and fro and never leaves its stretch', () => {
    let c = crabAt(0);
    const seen = new Set<number>();
    for (let i = 0; i < 60 * 60; i++) {
      c = stepCrab(c, DT, far, track);
      expect(Math.abs(c.x)).toBeLessThanOrEqual(4);
      seen.add(c.dir);
    }
    expect([...seen].sort()).toEqual([-1, 1]);
  });

  it('hides from a fish that can eat it, then runs away from it and cannot hide at once', () => {
    const near = { ...far, prey: true, gap: 2, youX: 1 };
    const hidden = run(crabAt(0), 0.1, near);
    expect(hidden.mood).toBe('hide');
    expect(run(hidden, HIDE - 0.3, near).x).toBe(hidden.x);
    const out = run(hidden, HIDE + 0.2, near);
    expect(out.mood).toBe('run');
    expect(out.dir).toBe(-1);
    expect(run(out, RUN - 0.4, near).mood).toBe('run');
  });

  it('comes out calmly when you have left', () => {
    expect(run({ ...crabAt(0), mood: 'hide', left: HIDE }, HIDE + 0.1, far).mood).toBe('walk');
  });

  it('is safe in its shell from everything but a dash', () => {
    const c: Crab = { ...crabAt(0), mood: 'hide', left: 1 };
    expect(shut(c, 6.6)).toBe(true);
    expect(shut(c, CRACK_SPEED)).toBe(false);
    expect(shut(crabAt(0), 0)).toBe(false);
  });

  it('raises its claws before it pinches, and rests afterwards', () => {
    const near = { ...far, gap: 1.5, youX: 1 };
    const angry = run(crabAt(0), 0.05, near);
    expect(angry.mood).toBe('threat');
    expect(run(angry, WARNING - 0.1, near).mood).toBe('threat');
    expect(run(angry, WARNING + 0.05, near).mood).toBe('pinch');
    expect(run(angry, WARNING + PINCH + 0.3, near).mood).toBe('rest');
  });

  it('warns while you are still out of reach', () => {
    const edge = { ...far, gap: pinchReach(1, 0.5) + 0.5 };
    expect(run(crabAt(0), 0.05, edge).mood).toBe('threat');
  });

  it('leaves you alone while nothing can hurt you', () => {
    expect(run(crabAt(0), 0.1, { ...far, gap: 1, open: false }).mood).toBe('walk');
  });

  it('gives up its threat when you outgrow it', () => {
    expect(run({ ...crabAt(0), mood: 'threat', left: 0.5 }, 0.02, { ...far, gap: 1, prey: true, open: false }).mood).toBe('walk');
  });

  it('keeps to gentle seabed with water above and no crystal', () => {
    const floor = (x: number): number => (x > 2 ? (x - 2) * 2 : 0);
    const open = (): number => 5;
    expect(trackOf(floor, open, [0, 3], 1).to).toBeCloseTo(2, 0);
    expect(trackOf(floor, open, [0, 3], 1).from).toBeLessThan(-4);
    expect(trackOf(floor, open, [0, 3], 1, (x) => x < -1).from).toBeGreaterThanOrEqual(-1);
    expect(trackOf(floor, () => 0.1, [0, 3], 1)).toEqual({ from: 0, to: 0 });
  });
});

describe('stinging jellyfish', () => {
  it('stings at the bell and along the ribbons, not above or far below', () => {
    expect(stings(0.5, 0, 1, 0.3)).toBe(true);
    expect(stings(0.5, -1.6, 1, 0.3)).toBe(true);
    expect(stings(0, 1.3, 1, 0.3)).toBe(false);
    expect(stings(0, -3, 1, 0.3)).toBe(false);
    expect(stings(1.3, -1, 1, 0.3)).toBe(false);
  });
  it('is dark after a sting and bright before the next', () => {
    expect(glowAfter(SPENT)).toBeLessThan(0.2);
    expect(glowAfter(0)).toBe(1);
  });
});
