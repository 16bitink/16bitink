/**
 * The junction table the game is balanced on: cars a second through one crossroads.
 * Rebased in phase C (November 28) on the real vehicle model: docs/inkroad-build.md "The junction table, rebased".
 */
import { describe, expect, it } from 'vitest';
import { LOAD, measure, type CapOptions } from '../dev/captable';
import type { Control, RoadType } from '../src/sim/types';

const FULL = LOAD.full, UNEVEN = LOAD.uneven, CALM = LOAD.calm;
/** A quiet hour for fixed lights, which carry least. */
const QUIET = 0.3;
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
    ['street', 'yield', 0.38], ['street', 'roundabout', 0.62], ['street', 'signal', 0.46], ['street', 'smart', 0.47],
    ['avenue', 'yield', 0.51], ['avenue', 'roundabout', 0.63], ['avenue', 'signal', 0.67], ['avenue', 'smart', 0.7],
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
    ['yield', 0.35, {}, UNEVEN], ['roundabout', 0.44, {}, UNEVEN], ['signal', 0.4, { split: 0.6 }, UNEVEN], ['smart', 0.39, {}, UNEVEN],
  ];
  it.each(HEAVY)('street %s: %d cars/s when one left turn dominates', (control, want, o, rate) => {
    near(measure('street', control, rate, { uneven: true, ...o }).out, want, 0.1);
  });

  it('waits in a calm hour: yield is bad, lights wait a little', () => {
    expect(calmWait('yield')).toBeGreaterThan(9);
    expect(calmWait('yield')).toBeGreaterThan(calmWait('roundabout') * 2);
    // A street signal now carries 0.46 cars/s, so its calm hour is lighter: 0.3 (lights with 0.7 under the old table).
    const lights = (measure('street', 'signal', QUIET, { seed: 7 }).wait + measure('street', 'signal', QUIET, { seed: 8 }).wait) / 2;
    expect(lights).toBeGreaterThan(3);
    expect(lights).toBeLessThan(15);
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
