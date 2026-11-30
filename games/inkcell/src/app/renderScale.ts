/**
 * The stage's render resolution. Pure (no Phaser) so it can be tested.
 */
const MAX_DPR = 2;
/**
 * Render scale steps under the capped DPR. When the GPU can't hold the frame
 * rate (a 5K display, a weak phone, a busy machine) the stage drops one step
 * (2x → 1.7x → 1.4x, never under 1 px per CSS px), and climbs back after a
 * long run of fast frames. Ink lines stay crisp at 1.4x; nothing else changes.
 */
export const QUALITY_STEPS = [1, 0.85, 0.7] as const;
/** Frames slower than this (ms) count as slow; faster than FAST_MS as fast. */
const SLOW_MS = 21;
const FAST_MS = 17.6;
/** How long (ms of play) it must be slow before stepping down, fast before stepping up. */
const SLOW_FOR = 2500;
const FAST_FOR = 20000;

/** Canvas size for a CSS box: device resolution capped at MAX_DPR, times the render scale, never under 1x. */
export function stageSize(cssW: number, cssH: number, dpr: number, quality = 1): { width: number; height: number; zoom: number } {
  const d = Math.max(1, Math.min(MAX_DPR, Math.max(1, dpr)) * quality);
  return { width: Math.max(1, Math.ceil(cssW * d)), height: Math.max(1, Math.ceil(cssH * d)), zoom: 1 / d };
}

/** Picks the render scale step from frame times; frame() returns true when the step changed. */
export class RenderScale {
  private step = 0;
  private slowMs = 0;
  private fastMs = 0;
  private climbed = false;
  /** Set once a step up had to be undone: this machine stays at the lower step. */
  private noClimb = false;

  get value(): number {
    return QUALITY_STEPS[this.step] ?? 1;
  }

  frame(delta: number): boolean {
    if (delta > 250) return false; // a pause or a tab switch, not a slow frame
    if (delta > SLOW_MS) {
      this.slowMs += delta;
      this.fastMs = 0;
    } else if (delta < FAST_MS) {
      this.fastMs += delta;
      this.slowMs = Math.max(0, this.slowMs - delta * 0.5);
    }
    if (this.slowMs > SLOW_FOR && this.step < QUALITY_STEPS.length - 1) return this.set(this.step + 1);
    if (this.fastMs > FAST_FOR && this.step > 0 && !this.noClimb) return this.set(this.step - 1);
    return false;
  }

  private set(step: number): boolean {
    if (step > this.step && this.climbed) this.noClimb = true;
    this.climbed = step < this.step;
    this.step = step;
    this.slowMs = 0;
    this.fastMs = 0;
    return true;
  }
}
