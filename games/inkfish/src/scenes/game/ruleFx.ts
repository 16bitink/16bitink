import Phaser from 'phaser';
import type { LevelDef } from '../../levels/types';

/**
 * The look of a daily's rule, drawn over the water with a tint, a few
 * specks or lines, in the pen's colours: cold water gets a pale frost wash
 * and slow bubbles, warm water a faint heat and a shimmer, murky water a
 * green-brown haze with drifting plankton, and a swelling current arrows
 * that point the way it runs right now. Driven by the level's own fields
 * (`modifiers.speed`, `sight`, `flip`), so any level that sets them looks
 * the part. A level with none of them draws nothing.
 */
const COLD_PACE = 1;
const WARM_PACE = 1;
const FROST = 0xbfdcee;
const BUBBLE = 0x3d6a8f;
const HEAT = 0xf4a742;
const SHIMMER = 0xffe2a8;
const SHIMMER_DARK = 0xc9772a;
const HAZE = 0x7d7a3c;
const PLANKTON = 0x4d5a22;
const SWELL = 0x1f3f8a;

/** Stable pseudo-random 0..1 for a number. */
const hash = (n: number): number => {
  const v = Math.sin(n * 127.1 + 311.7) * 43758.5453;
  return v - Math.floor(v);
};
const wrap = (v: number, size: number): number => ((v % size) + size) % size;

export class RuleFx {
  private readonly wash: Phaser.GameObjects.Graphics | null;
  private readonly arrows: Phaser.GameObjects.Graphics | null;
  private readonly cold: boolean;
  private readonly warm: boolean;
  private readonly murky: boolean;
  private readonly swell: boolean;
  private readonly baseCurrent: number;

  constructor(private readonly scene: Phaser.Scene, level: LevelDef) {
    const { speed, sight, flip, current } = level.modifiers;
    this.cold = (speed ?? 1) < COLD_PACE;
    this.warm = (speed ?? 1) > WARM_PACE;
    this.murky = sight !== undefined && sight > 1;
    this.swell = flip === true && !!current;
    this.baseCurrent = current ?? 0;
    this.wash = this.cold || this.warm || this.murky ? scene.add.graphics().setDepth(34) : null;
    this.arrows = this.swell ? scene.add.graphics().setDepth(37) : null;
  }

  /** `now` is scene time (ms), `current` the water's drift now, `seconds` play so far. */
  update(now: number, current: number, _seconds: number): void {
    const cam = this.scene.cameras.main;
    const view = cam.worldView;
    const px = 1 / cam.zoom;
    const t = now / 1000;
    if (this.wash) {
      const g = this.wash.clear();
      if (this.cold) this.drawCold(g, view, px, t);
      if (this.warm) this.drawWarm(g, view, px, t);
      if (this.murky) this.drawMurky(g, view, px, t);
    }
    if (this.arrows) this.drawArrows(this.arrows.clear(), view, px, t, current);
  }

  /** A pale frost wash, a frosted rim, and bubbles that rise slowly. */
  private drawCold(g: Phaser.GameObjects.Graphics, view: Phaser.Geom.Rectangle, px: number, t: number): void {
    g.fillStyle(FROST, 0.2).fillRect(view.x, view.y, view.width, view.height);
    for (let i = 0; i < 4; i++) {
      const w = (14 + i * 14) * px;
      g.lineStyle(w, 0xffffff, 0.2 - i * 0.045).strokeRect(view.x + w / 2, view.y + w / 2, view.width - w, view.height - w);
    }
    for (let i = 0; i < 16; i++) {
      const x = view.x + wrap(hash(i) * 2400 - view.x, view.width) + Math.sin(t * 0.7 + i) * 10 * px;
      const y = view.bottom - wrap(t * 16 * px + hash(i + 40) * view.height, view.height + 30 * px) + 15 * px;
      g.lineStyle(1.4 * px, BUBBLE, 0.6).strokeCircle(x, y, (2.5 + hash(i + 80) * 3.5) * px);
    }
  }

  /** A warm wash and wavy bands of light drifting up. */
  private drawWarm(g: Phaser.GameObjects.Graphics, view: Phaser.Geom.Rectangle, px: number, t: number): void {
    g.fillStyle(HEAT, 0.1).fillRect(view.x, view.y, view.width, view.height);
    const lines = 8;
    const step = 36 * px;
    for (let k = 0; k < lines; k++) {
      const y0 = view.y + wrap((k / lines - t * 0.07) * view.height, view.height);
      for (const [color, alpha, dy, w] of [[SHIMMER, 0.4, 0, 3], [SHIMMER_DARK, 0.2, 3, 1.2]] as const) {
        g.lineStyle(w * px, color, alpha).beginPath();
        for (let x = view.x; x <= view.right + step; x += step) {
          const y = y0 + dy * px + Math.sin(x * 0.018 + t * 2.4 + k * 1.7) * 6 * px;
          if (x === view.x) g.moveTo(x, y);
          else g.lineTo(x, y);
        }
        g.strokePath();
      }
    }
  }

  /** A green-brown haze and plankton drifting through it. */
  private drawMurky(g: Phaser.GameObjects.Graphics, view: Phaser.Geom.Rectangle, px: number, t: number): void {
    g.fillStyle(HAZE, 0.3).fillRect(view.x, view.y, view.width, view.height);
    for (let i = 0; i < 46; i++) {
      const x = view.x + wrap(hash(i + 7) * 3000 - view.x + t * 6, view.width);
      const y = view.y + wrap(hash(i + 90) * 2000 - view.y + Math.sin(t * 0.5 + i) * 20, view.height);
      g.fillStyle(PLANKTON, 0.45).fillCircle(x, y, (1.2 + hash(i + 130) * 2.2) * px);
    }
  }

  /** Three chevrons at the top of the view running with the current, fading as it flips. */
  private drawArrows(g: Phaser.GameObjects.Graphics, view: Phaser.Geom.Rectangle, px: number, t: number, current: number): void {
    const strength = Math.min(1, Math.abs(current) / Math.abs(this.baseCurrent || 1));
    const dir = Math.sign(current);
    if (!dir || strength < 0.05) return;
    const gap = 54 * px;
    const s = 15 * px;
    const slide = (t * 0.7) % 1;
    for (let i = -1; i < 4; i++) {
      const x = view.centerX + (i - 1 + slide) * gap * dir;
      const edge = Math.sin(Math.PI * Math.min(1, Math.max(0, (i + slide) / 3)));
      const y = view.y + 74 * px;
      g.lineStyle(4.5 * px, SWELL, 0.75 * strength * edge).beginPath()
        .moveTo(x - dir * s, y - s).lineTo(x, y).lineTo(x - dir * s, y + s).strokePath();
    }
  }
}
