import { describe, expect, it } from 'vitest';
import { PLAY_ZOOM, zoomFor } from '../src/scenes/camera';
import { SIGHT_PLAY_ZOOM, sightOf } from '../src/sim/sight';

describe('bot sight', () => {
  it('mirrors PLAY_ZOOM', () => expect(SIGHT_PLAY_ZOOM).toBe(PLAY_ZOOM));
  it('matches the camera zoom for 1440x900', () => {
    for (const vr of [60, 100, 240]) {
      const zoom = zoomFor(vr, 1440, 900, false);
      const s = sightOf(vr);
      expect(s.halfW).toBeCloseTo(720 / zoom, 9);
      expect(s.halfH).toBeCloseTo(450 / zoom, 9);
    }
  });
});
