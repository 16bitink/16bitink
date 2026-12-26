import type { SfxId } from '../../../src/audio/recipes';

/** What every scene of "Swallowed Whole… And They Got Back Out" is built to (render.ts draws them, audio.ts plays them). */

export const W = 1920;
export const H = 1080;

/** The depth gauge's column on the scenes that show it (2–5, 7, 8): keep subjects and lettering right of this. */
export const GAUGE_W = 300;

/**
 * What the HUD (hud.ts) lays over scenes 2–5, 7 and 8, so scenes leave room and don't draw these themselves:
 * - the depth gauge, x 0–300, all scene long, with the "OUT! n / 6" counter at its foot;
 * - the level card ("LEVEL 3 · THE STOMACH"), a banner across x 420–1800, y 60–230, for the first ~2.4 s;
 * - the evidence stamp (FILMED, X-RAY, COUNTED, ONE TEST): lands on its word, then rests small in the top right corner, x 1560–1900, y 20–150.
 */
export const STAMP_ZONE = { x: 1560, y: 20, w: 340, h: 130 } as const;

export interface SceneClock {
  /** Seconds into the scene. */
  readonly t: number;
  /** 0 → 1 over the scene. */
  readonly u: number;
  /** The scene's length, seconds. */
  readonly dur: number;
  /** Seconds INTO the scene at which the nth (default 0) spoken `word` (or few words in a row) starts. Case and punctuation don't matter. Throws if it isn't said. */
  at(word: string, nth?: number): number;
}

export type DrawScene = (ctx: CanvasRenderingContext2D, c: SceneClock) => void;

export interface SceneSound {
  readonly sfx: SfxId;
  /** Seconds into the scene. */
  readonly at: number;
  readonly gain?: number;
}

/** What each scenes/sNN.ts exports. */
export interface SceneModule {
  readonly draw: DrawScene;
  sounds(c: SceneClock): readonly SceneSound[];
}
