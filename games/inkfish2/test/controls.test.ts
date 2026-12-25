import { describe, expect, it } from 'vitest';
import { DASH_ZONE, trackFingers } from '../src/logic/fingers';
import { inStickZone, knobOffset, STICK, stickCentre, stickVector } from '../src/logic/joystick';

const W = 844;
const H = 390;
const centre = stickCentre(H);

describe('thumbstick', () => {
  it('sits in the bottom-left corner', () => {
    expect(centre).toEqual({ x: STICK.zone / 2, y: H - STICK.zone / 2 });
    expect(inStickZone(20, H - 10, H)).toBe(true);
    expect(inStickZone(STICK.zone + 1, H - 10, H)).toBe(false);
    expect(inStickZone(20, H - STICK.zone - 1, H)).toBe(false);
  });
  it('ignores a resting thumb, scales with the pull and caps at full speed', () => {
    expect(stickVector(STICK.radius * STICK.deadZone * 0.9, 0)).toEqual({ x: 0, y: 0 });
    const half = stickVector(0, -STICK.radius * 0.6);
    expect(half.y).toBeLessThan(0);
    expect(half.y).toBeGreaterThan(-1);
    expect(stickVector(STICK.radius * 3, 0).x).toBeCloseTo(1);
  });
  it('keeps the knob inside the rim', () => {
    expect(knobOffset(10, 5)).toEqual({ x: 10, y: 5 });
    expect(knobOffset(0, 500).y).toBeCloseTo(STICK.radius);
  });
  it('leaves room for the Dash button on the narrowest phone', () => expect(STICK.zone + DASH_ZONE).toBeLessThanOrEqual(390));
});

describe('fingers', () => {
  it('keeps hold of the stick when the thumb slides out of the corner, and lets go when it lifts', () => {
    const f = trackFingers();
    f.down(1, centre.x, centre.y);
    f.move(1, 700, centre.y);
    expect(f.stick(H)?.push.x).toBeCloseTo(1);
    expect(f.stick(H)?.knob.x).toBeCloseTo(STICK.radius);
    expect(f.point(W, H)).toBeUndefined();
    f.up(1);
    expect(f.stick(H)).toBeUndefined();
  });
  it('lets a finger elsewhere point the way, but not one by the Dash button', () => {
    const f = trackFingers();
    f.down(1, 500, 100);
    expect(f.point(W, H)).toEqual({ x: 500, y: 100 });
    f.move(1, W - 20, H - 20);
    expect(f.point(W, H)).toBeUndefined();
  });
  it('does not become the stick when a pointing finger wanders into the corner', () => {
    const f = trackFingers();
    f.down(1, 500, 100);
    f.move(1, centre.x, centre.y);
    expect(f.stick(H)).toBeUndefined();
  });
  it('follows two fingers at once, in either order', () => {
    const f = trackFingers();
    f.down(1, 500, 100);
    f.down(2, centre.x, centre.y - STICK.radius);
    expect(f.stick(H)?.push.y).toBeCloseTo(-1);
    f.up(1);
    expect(f.stick(H)?.push.y).toBeCloseTo(-1);
    f.clear();
    expect(f.stick(H)).toBeUndefined();
  });
});
