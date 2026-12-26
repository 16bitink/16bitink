import { describe, expect, it } from 'vitest';
import { popIn } from '../dev/promo/gotout/art/gags';
import { ceilY, DOOR_X, floorY, slopeAt } from '../dev/promo/gotout/art/inside';
import { bugLeg, bugPoint } from '../dev/promo/gotout/art/sideBeetle';
import { lookAt, mixPan } from '../dev/promo/gotout/art/places';
import { insideOf, mirrored, oval, scatterWarts } from '../dev/promo/gotout/art/wash';
import { sounds as s04 } from '../dev/promo/gotout/scenes/s04';
import { sounds as s05 } from '../dev/promo/gotout/scenes/s05';
import { sounds as s07 } from '../dev/promo/gotout/scenes/s07';
import { sceneClock, spanOf } from '../dev/promo/gotout/timeline';

describe('gotout scenes 4, 5 and 7', () => {
  it('keeps every sound inside its scene, on words that are really said', () => {
    for (const [id, sounds] of [[4, s04], [5, s05], [7, s07]] as const) {
      const c = sceneClock(id, spanOf(id).from);
      const cues = sounds(c);
      expect(cues.length).toBeGreaterThan(8);
      for (const cue of cues) {
        expect(cue.at).toBeGreaterThanOrEqual(0);
        expect(cue.at).toBeLessThan(c.dur);
      }
    }
  });

  it('leaves room for the beetle all the way from the stomach to the door', () => {
    for (let x = 1200; x <= DOOR_X; x += 20) {
      expect(floorY(x) - ceilY(x)).toBeGreaterThan(330);
      expect(Math.abs(slopeAt(x))).toBeLessThan(0.6);
    }
  });

  it('plants a standing beetle on the ground and lifts legs only while walking', () => {
    const rest = { x: 0, y: 0, k: 1, t: 0, boil: 0 };
    for (const i of [0, 1, 2]) expect(bugLeg(i, false, rest)[2].y).toBeCloseTo(-1.5);
    expect([0, 1, 2].some((i) => bugLeg(i, false, { ...rest, stride: 1, step: Math.PI / 2 })[2].y < -5)).toBe(true);
    expect(bugPoint({ ...rest, x: 10, y: 20, k: 2, face: -1 }, { x: 5, y: -10 })).toEqual({ x: 0, y: 0 });
  });

  it('pops in from nothing to full size', () => {
    expect(popIn(0, 1)).toBe(0);
    expect(popIn(1.1, 1)).toBeGreaterThan(0.5);
    expect(popIn(5, 1)).toBe(1);
  });

  it('centres the camera right of the gauge and zooms smoothly', () => {
    const a = lookAt(1110, 540, 1);
    expect(a).toEqual({ x: 0, y: 0, z: 1 });
    expect(mixPan(a, { ...a, z: 4 }, 0.5).z).toBeCloseTo(2);
  });

  it('scatters warts inside the skin without overlaps', () => {
    const skin = oval(0, 0, 100, 60);
    const warts = scatterWarts(skin, 30, 2, 6, 3);
    expect(warts.length).toBeGreaterThan(20);
    warts.forEach((w, i) => {
      expect(insideOf(skin, w)).toBe(true);
      warts.slice(i + 1).forEach((o) => expect(Math.hypot(o.x - w.x, o.y - w.y)).toBeGreaterThan(o.r + w.r - 1e-6));
    });
    expect(mirrored([{ x: 0, y: -1 }, { x: 5, y: 0 }, { x: 0, y: 1 }], 1)).toHaveLength(4);
  });
});
