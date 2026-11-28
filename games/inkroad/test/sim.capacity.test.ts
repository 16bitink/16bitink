/**
 * The junction table the game is balanced on: cars a second through one crossroads.
 * Rebased in phase C (November 28) on the real vehicle model: docs/inkroad-build.md "The junction table, rebased".
 * The yield rows and the yield and fixed-signal waits keep their old numbers until the courtesy change lands.
 */
import { describe, expect, it } from 'vitest';
import { LOAD, measure, type CapOptions } from '../dev/captable';
import type { Control, RoadType } from '../src/sim/types';

const FULL = LOAD.full, UNEVEN = LOAD.uneven, CALM = LOAD.calm;
/** The old loads, for the rows not rebased yet. */
const OLD_UNEVEN = 1.4, OLD_CALM = 0.7;
const near = (got: number, want: number, by: number): void => {
  expect(got).toBeGreaterThan(want - by);
  expect(got).toBeLessThan(want + by);
};
const full = (type: RoadType, control: Control): number => measure(type, control, type === 'street' ? FULL : FULL * LOAD.avenue).out;
/** Two seeds: a calm hour's wait is a handful of cars. */
const calmWait = (control: Control, o: CapOptions = {}): number =>
  (measure('street', control, CALM, { ...o, seed: 7 }).wait + measure('street', control, CALM, { ...o, seed: 8 }).wait) / 2;

describe('capacity of a four-arm crossroads', () => {
  const EVEN: [RoadType, Control, number][] = [
    ['street', 'yield', 0.62], ['street', 'roundabout', 0.62], ['street', 'signal', 0.46], ['street', 'smart', 0.47],
    ['avenue', 'yield', 0.65], ['avenue', 'roundabout', 0.63], ['avenue', 'signal', 0.67], ['avenue', 'smart', 0.7],
  ];
  it.each(EVEN)('%s %s: %d cars/s even', (type, control, want) => {
    near(full(type, control), want, control === 'yield' ? 0.12 : 0.1);
  });

  it('on an avenue smart signals carry the most, then signals, then a roundabout; on a street a roundabout carries most', () => {
    const [ring, signal, smart] = (['roundabout', 'signal', 'smart'] as const).map((c) => full('avenue', c));
    expect(smart).toBeGreaterThanOrEqual(signal! * 0.98);
    expect(signal).toBeGreaterThan(ring! * 1.03);
    expect(full('street', 'roundabout')).toBeGreaterThan(full('street', 'signal'));
  });

  const HEAVY: [Control, number, CapOptions, number][] = [
    ['yield', 0.62, {}, OLD_UNEVEN], ['roundabout', 0.44, {}, UNEVEN], ['signal', 0.4, { split: 0.6 }, UNEVEN], ['smart', 0.39, {}, UNEVEN],
  ];
  it.each(HEAVY)('street %s: %d cars/s when one left turn dominates', (control, want, o, rate) => {
    near(measure('street', control, rate, { uneven: true, ...o }).out, want, 0.1);
  });

  it('waits in a calm hour: yield is bad, lights wait a little (old loads, until the courtesy change)', () => {
    expect(measure('street', 'yield', OLD_CALM).wait).toBeGreaterThan(9);
    near(measure('street', 'signal', OLD_CALM).wait, 5.8, 1.6);
  });

  it('waits in a calm hour: a roundabout hardly waits, smart signals far less than fixed ones', () => {
    expect(calmWait('roundabout')).toBeLessThan(6.5);
    expect(calmWait('smart')).toBeLessThan(calmWait('signal') * 0.6);
  });

  it('the split matters when demand is uneven', () => {
    const wait = (split: number): number => calmWait('signal', { uneven: true, split });
    expect(wait(0.68)).toBeLessThan(wait(0.4) * 0.6);
  });

  it('a flyover for the dominant turn beats every control', () => {
    for (const c of ['roundabout', 'signal', 'smart'] as const) {
      const at = measure('street', c, UNEVEN, { uneven: true }), fly = measure('street', c, UNEVEN, { uneven: true, flyover: true });
      expect(fly.out).toBeGreaterThan(at.out * 1.15);
      expect(fly.out).toBeGreaterThan(0.55);
      expect(fly.wait).toBeLessThan(at.wait * 0.5);
    }
  });
});
