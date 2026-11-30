/**
 * What a desktop player can see. The scene's camera (src/scenes/camera.ts
 * zoomFor) shows `viewRadius` across the short side, leaned in by PLAY_ZOOM.
 * The sim stays Phaser-free, so the numbers are mirrored here and a test
 * (test/sight.test.ts) checks they match zoomFor; change both together.
 */
export const SIGHT_PLAY_ZOOM = 1.65;
/** The reference screen: a 16:9 desktop window (CSS px). */
export const SIGHT_SCREEN = { w: 1440, h: 900 } as const;

export interface Sight { readonly halfW: number; readonly halfH: number }

/** Half the world width and height on screen around the player, for a given sim viewRadius. */
export function sightOf(viewRadius: number, screen: { w: number; h: number } = SIGHT_SCREEN): Sight {
  const short = Math.max(1, Math.min(screen.w, screen.h));
  const zoom = (short / (2 * Math.max(0.01, viewRadius))) * SIGHT_PLAY_ZOOM;
  return { halfW: screen.w / 2 / zoom, halfH: screen.h / 2 / zoom };
}
