/**
 * The play camera, without Phaser so it can be tested: follows the player,
 * eases the zoom so the view shows `viewRadius` across the short side of the
 * play area, and plays THE moment on a size step: a tiny breath in, then a
 * slow ease out over GROW_SECONDS in log space (constant feel of speed), with
 * a focus pull (0 → 1) that the scene uses to bring the next size of life up
 * out of the blur.
 */
export const GROW_SECONDS = 1.2;
/** Before the zoom-out, the view leans in by this much for this long (a breath). */
const BREATH = { amount: 0.045, share: 0.14 } as const;
const FOLLOW_RATE = 5.5;
const ZOOM_RATE = 2.2;
/**
 * The scene leans in this much past the sim's `viewRadius` (which stays the
 * balance number: spawn rings, sense, the bot). Desktop 1440×900: the Speck
 * reads ~65 px radius instead of ~40 px; eyespots still widen the view.
 */
export const PLAY_ZOOM = 1.65;
/**
 * Phones lean in this much more (docs/mobile-playbook.md rule 1: the cell looks
 * about as big as on a laptop). 844×390 on its side: the Speck ~62 px radius.
 */
export const PHONE_ZOOM = 2;

export interface CamState {
  readonly x: number;
  readonly y: number;
  /** CSS px per world unit. */
  readonly zoom: number;
  /** 0..1 while the size step's focus pull runs, else 1. */
  readonly focus: number;
  /** True while the grow zoom-out plays. */
  readonly growing: boolean;
}

/** CSS px per world unit: `viewRadius` across the short side, leaned in by PLAY_ZOOM (and PHONE_ZOOM). */
export function zoomFor(viewRadius: number, cssW: number, cssH: number, phone: boolean): number {
  const short = Math.max(1, Math.min(cssW, cssH));
  return (short / (2 * Math.max(0.01, viewRadius))) * PLAY_ZOOM * (phone ? PHONE_ZOOM : 1);
}

const easeInOut = (u: number): number => (u < 0.5 ? 4 * u * u * u : 1 - (-2 * u + 2) ** 3 / 2);

export class PlayCamera {
  private x = 0;
  private y = 0;
  private zoom = 1;
  private grow: { from: number; to: number; t: number } | null = null;
  private started = false;

  get state(): CamState {
    return { x: this.x, y: this.y, zoom: this.zoom, focus: this.focus, growing: this.grow !== null };
  }

  /** Where the focus pull is (0 = the new size still blurred, 1 = sharp). */
  get focus(): number {
    if (!this.grow) return 1;
    const u = this.grow.t / GROW_SECONDS;
    return Math.min(1, Math.max(0, (u - 0.15) / 0.8));
  }

  /** A size step happened: zoom out from where we are to `to`. */
  startGrow(to: number): void {
    this.grow = { from: this.zoom, to, t: 0 };
  }

  /** Jumps straight to a target (level start, respawn far away). */
  snap(x: number, y: number, zoom: number): void {
    this.x = x;
    this.y = y;
    this.zoom = zoom;
    this.grow = null;
    this.started = true;
  }

  update(dt: number, targetX: number, targetY: number, targetZoom: number): CamState {
    if (!this.started) this.snap(targetX, targetY, targetZoom);
    const follow = 1 - Math.exp(-dt * FOLLOW_RATE);
    this.x += (targetX - this.x) * follow;
    this.y += (targetY - this.y) * follow;
    if (this.grow) {
      this.grow.t += dt;
      const u = Math.min(1, this.grow.t / GROW_SECONDS);
      const g = this.grow;
      if (u < BREATH.share) this.zoom = g.from * (1 + BREATH.amount * Math.sin((Math.PI * u) / BREATH.share));
      else {
        const v = easeInOut((u - BREATH.share) / (1 - BREATH.share));
        // The target may move (eyespots, resize) while we zoom: aim at the live one.
        const to = targetZoom;
        this.zoom = g.from * (to / g.from) ** v;
      }
      if (u >= 1) this.grow = null;
    } else {
      this.zoom += (targetZoom - this.zoom) * (1 - Math.exp(-dt * ZOOM_RATE));
    }
    return this.state;
  }
}
