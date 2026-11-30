import { describe, expect, it } from 'vitest';
import { GROW_SECONDS, PHONE_ZOOM, PLAY_ZOOM, PlayCamera, zoomFor } from '../src/scenes/camera';

describe('play camera', () => {
  it('shows viewRadius across the short side, closer on phones', () => {
    expect(zoomFor(100, 1440, 800, false)).toBeCloseTo(4 * PLAY_ZOOM);
    expect(zoomFor(100, 1440, 800, true)).toBeCloseTo(4 * PLAY_ZOOM * PHONE_ZOOM);
  });

  it('draws the starting Speck big: ~60-70 px radius on desktop, no smaller on a phone', () => {
    const r = 10;
    const view = 9 * r * 1.16; // VIEW_RADII x radius x the Speck's eyespot view
    const desktop = zoomFor(view, 1440, 900 - 72, false) * r; // the HUD bar takes 72 px
    const phone = zoomFor(view, 844 - 150 - 118, 390, true) * r; // the side panels take 268 px
    expect(desktop).toBeGreaterThan(60);
    expect(desktop).toBeLessThan(70);
    expect(phone).toBeGreaterThanOrEqual(desktop * 0.9);
  });

  it('breathes in, then eases out to the new zoom over the grow time', () => {
    const cam = new PlayCamera();
    cam.update(1 / 60, 0, 0, 4);
    cam.startGrow(2.5);
    const zs: number[] = [];
    let focusMid = 0;
    for (let t = 0; t < GROW_SECONDS + 0.1; t += 1 / 60) {
      const s = cam.update(1 / 60, 0, 0, 2.5);
      zs.push(s.zoom);
      if (Math.abs(t - GROW_SECONDS / 2) < 0.01) focusMid = s.focus;
    }
    expect(Math.max(...zs.slice(0, 10))).toBeGreaterThan(4);
    expect(zs[zs.length - 1]).toBeCloseTo(2.5, 2);
    expect(focusMid).toBeGreaterThan(0);
    expect(focusMid).toBeLessThan(1);
    expect(cam.state.growing).toBe(false);
    expect(cam.state.focus).toBe(1);
  });

  it('follows the player smoothly', () => {
    const cam = new PlayCamera();
    cam.update(1 / 60, 0, 0, 3);
    const s = cam.update(1 / 60, 100, 0, 3);
    expect(s.x).toBeGreaterThan(0);
    expect(s.x).toBeLessThan(100);
  });
});
