import { describe, expect, it } from 'vitest';
import { QUALITY_STEPS, RenderScale, stageSize } from '../src/app/renderScale';
import { edgePoint, nearestRing } from '../src/scenes/goalPointer';
import type { SimView } from '../src/app/contract';

const run = (rs: RenderScale, delta: number, ms: number): number => {
  let changes = 0;
  for (let t = 0; t < ms; t += delta) if (rs.frame(delta)) changes += 1;
  return changes;
};

describe('render scale', () => {
  it('caps the canvas at 2x and never renders under 1x', () => {
    expect(stageSize(1440, 900, 3)).toEqual({ width: 2880, height: 1800, zoom: 0.5 });
    expect(stageSize(1440, 900, 2, 0.7).width).toBe(Math.ceil(1440 * 1.4));
    expect(stageSize(1440, 900, 1, 0.7)).toEqual({ width: 1440, height: 900, zoom: 1 });
  });

  it('holds full resolution while frames are on time', () => {
    const rs = new RenderScale();
    expect(run(rs, 16.7, 60_000)).toBe(0);
    expect(rs.value).toBe(1);
  });

  it('steps down when the GPU cannot keep up, ignoring pauses', () => {
    const rs = new RenderScale();
    expect(run(rs, 400, 10_000)).toBe(0);
    run(rs, 30, 3000);
    expect(rs.value).toBe(QUALITY_STEPS[1]);
  });

  it('climbs back once, and stays down if the climb was slow again (no flicker)', () => {
    const rs = new RenderScale();
    run(rs, 30, 3000);
    run(rs, 16.7, 21_000);
    expect(rs.value).toBe(1);
    run(rs, 30, 3000);
    expect(rs.value).toBe(QUALITY_STEPS[1]);
    expect(run(rs, 16.7, 60_000)).toBe(0);
    expect(rs.value).toBe(QUALITY_STEPS[1]);
  });
});

describe('goal pointer', () => {
  const cam = { x: 0, y: 0, zoom: 10, cssW: 1000, cssH: 600, phone: false };

  it('hides while the ring is on screen', () => {
    expect(edgePoint(cam, 10, 5)).toBeNull();
  });

  it('sits on the inset screen edge towards an off-screen ring', () => {
    const right = edgePoint(cam, 500, 0)!;
    expect(right.angle).toBeCloseTo(0);
    expect(right.x * cam.zoom).toBeCloseTo(500 - 40);
    const down = edgePoint(cam, 0, 500)!;
    expect(down.y * cam.zoom).toBeLessThan(300 - 100); // clears the laptop's corner buttons
    const downPhone = edgePoint({ ...cam, phone: true }, 0, 500)!;
    expect(downPhone.y * cam.zoom).toBeCloseTo(300 - 40);
  });

  it('points at the nearest loose ring or edible ring carrier only', () => {
    const view = {
      player: { x: 0, y: 0 },
      rings: [{ x: 100, y: 0 }],
      cells: [{ x: 50, y: 0, ring: 'jaws', focus: 'fading', edible: true }, { x: 10, y: 0, ring: 'jaws', focus: 'below', edible: false }, { x: 20, y: 0, ring: 'jaws', focus: 'in', edible: false }],
    } as unknown as SimView;
    expect(nearestRing(view)).toEqual({ x: 50, y: 0 });
    expect(nearestRing({ ...view, rings: [], cells: view.cells.slice(2) } as SimView)).toBeNull();
  });
});
