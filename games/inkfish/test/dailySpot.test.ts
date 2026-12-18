import { describe, expect, it } from 'vitest';
import { CLEAR, dailyBox, dailySpot, type MapUi } from '../src/scenes/map/dailySpot';

interface Fixed {
  readonly ui: MapUi;
  /** The lowest fixed control above the page: the exit button, the Fish guide button and its caption's letters. */
  readonly above: number;
  /** The offer button's top (or the depth caption over the chapter tabs for owners). */
  readonly below: number;
}

/** The map's fixed UI as MenuScene lays it out (menuScale, the guide button and caption, the offer). */
function mapUi(width: number, height: number, owner = false): Fixed {
  const narrow = width < 640;
  const s = narrow ? Math.min(1, width / 520) : Math.min(1, width / 900, height / 600);
  const guideY = narrow ? 96 * s : 36 * s;
  const offerY = height - (narrow ? 150 : 90) * s;
  const offerTop = owner ? null : offerY - 26 * s;
  // Buttons are 46 units tall plus a few px of wobble; the caption's 18-unit letters sit at guideY + 54.
  const above = Math.max(36 * s + 23 * s + 3, guideY + 23 * s + 3, guideY + 54 * s + 13 * s);
  const depthTop = height - 34 * s - 34 * s - 14 * s;
  const ui = { width, height, s, narrow, railX: width - 110 * s, guideBottom: guideY + 54 * s + 9 * s, offerTop };
  return { ui, above, below: offerTop ?? depthTop };
}

function expectClear(f: Fixed): void {
  const p = dailySpot(f.ui);
  const box = dailyBox(p);
  expect(box.y0).toBeGreaterThanOrEqual(f.above + CLEAR);
  expect(box.y1).toBeLessThanOrEqual(f.below - CLEAR);
  expect(box.x1).toBeLessThanOrEqual(f.ui.width);
  expect(p.x).toBe(f.ui.railX);
}

describe('the map’s Today’s Dive page', () => {
  it('is 84 × 96 on the right rail, clear of the top controls and the offer on a laptop', () => {
    for (const [w, h] of [[1280, 800], [1440, 900], [1024, 640]] as const) {
      for (const owner of [false, true]) {
        const f = mapUi(w, h, owner);
        expectClear(f);
        if (w >= 1280) expect([dailySpot(f.ui).w, dailySpot(f.ui).h]).toEqual([84, 96]);
      }
    }
  });

  it('is at least 64 px wide, clear of the controls, on a phone on its side', () => {
    for (const [w, h] of [[844, 390], [667, 375], [932, 430]] as const) {
      const f = mapUi(w, h);
      const p = dailySpot(f.ui);
      expect(p.w).toBeGreaterThanOrEqual(64);
      expect(p.label).toBeGreaterThanOrEqual(16);
      expect(dailyBox(p).y0).toBeGreaterThanOrEqual(120 - 20);
      expectClear(f);
    }
  });

  it('sits under the stacked top buttons, about y 200, on an upright phone', () => {
    for (const [w, h] of [[390, 844], [360, 740], [430, 932]] as const) {
      const f = mapUi(w, h);
      const p = dailySpot(f.ui);
      expect(p.w).toBeGreaterThanOrEqual(64);
      expect(Math.abs(p.y - 200)).toBeLessThan(30);
      expectClear(f);
    }
  });
});
