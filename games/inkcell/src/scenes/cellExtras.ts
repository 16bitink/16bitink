import Phaser from 'phaser';
import { ALERT_KEY, SPEED_KEY } from '../art/ch2/ch2Art';
import { FX_KEYS, FX_PX } from '../art/world/fxArt';
import { LIGHT_KEYS, lightScale } from '../art/world/lightArt';
import { UNIT_PX } from '../art/palette';
import type { CellView, SimView } from '../sim/types';

/**
 * What the design system can't show on a cell, drawn round it: a Glowbug's
 * blue flash, a Sparker's charge (a yellow glow and crackling sparks on its
 * beat), a Stalker's aim (a dotted line) and charge (speed lines; the scene
 * stretches the body), a Bell cell's stalk from its foot (a spring that
 * coils when it snaps back), dizzy stars over a stunned cell, and in the
 * dark a red "!" over a hunter a flash has shown.
 */
const WU = UNIT_PX;
const INK = 0x1b1a1f;
const STALK = 0x3d6774;

interface Extra {
  glow?: Phaser.GameObjects.Image;
  sparks?: Phaser.GameObjects.Image[];
  speed?: Phaser.GameObjects.Image;
  stars?: Phaser.GameObjects.Image[];
  alert?: Phaser.GameObjects.Image;
}

export interface ExtrasLayers {
  /** Under cells: stalks, aim lines, speed lines. */
  readonly under: Phaser.GameObjects.Container;
  /** Over cells: glows, sparks, stars, alerts. */
  readonly over: Phaser.GameObjects.Container;
}

export class CellExtras {
  private readonly extras = new Map<number, Extra>();
  private readonly g: Phaser.GameObjects.Graphics;

  constructor(private readonly scene: Phaser.Scene, private readonly layers: ExtrasLayers) {
    this.g = scene.add.graphics();
    layers.under.add(this.g);
  }

  update(view: SimView, t: number, revealed: (c: CellView) => boolean): void {
    this.g.clear();
    const seen = new Set<number>();
    for (const c of [view.player, ...view.cells]) {
      if (c.focus === 'below') continue;
      const e = this.extras.get(c.id) ?? {};
      this.extras.set(c.id, e);
      seen.add(c.id);
      this.glow(e, c, t);
      this.speed(e, c);
      this.stars(e, c, t);
      this.alert(e, c, t, revealed(c));
      if (c.anchor) this.stalk(c, t);
      if (c.act === 'aim') this.aimLine(c, t);
    }
    for (const [id, e] of this.extras) if (!seen.has(id)) {
      this.kill(e);
      this.extras.delete(id);
    }
  }

  private img(key: string, layer: Phaser.GameObjects.Container): Phaser.GameObjects.Image {
    const im = this.scene.add.image(0, 0, key);
    layer.add(im);
    return im;
  }

  private glow(e: Extra, c: CellView, t: number): void {
    const glow = c.glow ?? 0;
    const charging = c.act === 'charging';
    if (glow <= 0.01 && !charging) {
      e.glow?.setVisible(false);
      e.sparks?.forEach((s) => s.setVisible(false));
      return;
    }
    if (!e.glow) e.glow = this.img(LIGHT_KEYS.blue, this.layers.over).setBlendMode(Phaser.BlendModes.ADD);
    if (glow > 0.01) {
      e.glow.setTexture(LIGHT_KEYS.blue).setVisible(true).setPosition(c.x * WU, c.y * WU)
        .setScale(lightScale(c.r * WU * (2 + 3 * glow))).setAlpha(0.3 + 0.6 * glow);
      e.sparks?.forEach((s) => s.setVisible(false));
      return;
    }
    // a Sparker charging: a yellow glow that swells and flickers, sparks crackling at its skin
    const flick = 0.7 + 0.3 * Math.sin(t * 40 + c.id);
    e.glow.setTexture(LIGHT_KEYS.spark).setVisible(true).setPosition(c.x * WU, c.y * WU).setScale(lightScale(c.r * WU * 2.4)).setAlpha(0.75 * flick);
    if (!e.sparks) e.sparks = [0, 1, 2].map((i) => this.img(FX_KEYS.spark(i), this.layers.over));
    e.sparks.forEach((s, i) => {
      const on = Math.floor(t * 14 + i * 3 + c.id) % 3 !== 0;
      const a = t * 5 + i * 2.1 + c.id;
      s.setVisible(on).setTexture(FX_KEYS.spark((Math.floor(t * 12) + i) % 3)).setPosition((c.x + Math.cos(a) * c.r * 1.05) * WU, (c.y + Math.sin(a) * c.r * 1.05) * WU)
        .setRotation(a).setScale((c.r * WU * 0.9) / FX_PX);
    });
  }

  /** Speed lines behind a Stalker's charge. */
  private speed(e: Extra, c: CellView): void {
    // a Stalker's charge, a Frost Nipper's lunge, a Copepod's jump, a pack hunter's dart
    const on = c.act === 'charge' || c.act === 'lunge' || c.act === 'jump' || c.act === 'dart';
    if (!on) {
      e.speed?.setVisible(false);
      return;
    }
    if (!e.speed) e.speed = this.img(SPEED_KEY, this.layers.under).setOrigin(1, 0.5);
    const bx = c.x - Math.cos(c.angle) * c.r * 0.9;
    const by = c.y - Math.sin(c.angle) * c.r * 0.9;
    e.speed.setVisible(true).setPosition(bx * WU, by * WU).setRotation(c.angle).setScale((c.r * WU * 2.2) / 160, (c.r * WU * 1.5) / 80).setAlpha(0.75);
  }

  /** Dizzy stars orbiting over a stunned cell (a tumble in a rain crest, a zap). */
  private stars(e: Extra, c: CellView, t: number): void {
    if (c.mood !== 'stunned') {
      e.stars?.forEach((s) => s.setVisible(false));
      return;
    }
    if (!e.stars) e.stars = [0, 1, 2].map(() => this.img(FX_KEYS.star, this.layers.over));
    dizzy(e.stars, c.x, c.y - c.r * 1.05, c.r, t + c.id);
  }

  private alert(e: Extra, c: CellView, t: number, on: boolean): void {
    if (!on) {
      e.alert?.setVisible(false);
      return;
    }
    if (!e.alert) e.alert = this.img(ALERT_KEY, this.layers.over);
    const s = Math.max(c.r * 0.9, 6);
    e.alert.setVisible(true).setPosition(c.x * WU, (c.y - c.r - s * 0.8) * WU).setScale((s * WU) / 96 * (1 + 0.1 * Math.sin(t * 10))).setRotation(Math.sin(t * 6) * 0.12);
  }

  /** A Bell cell's stalk: from its foot to the bell's back; a tight coil while it is snapped shut. */
  private stalk(c: CellView, t: number): void {
    const a = c.anchor!;
    const bx = c.x - Math.cos(c.angle) * c.r * 0.85;
    const by = c.y - Math.sin(c.angle) * c.r * 0.85;
    const dx = bx - a.x;
    const dy = by - a.y;
    const len = Math.hypot(dx, dy);
    const nx = len > 1e-6 ? -dy / len : 0;
    const ny = len > 1e-6 ? dx / len : 0;
    const snap = c.act === 'snap';
    const n = 28;
    const coils = snap ? 7 : 2.2;
    const amp = c.r * (snap ? 0.32 : 0.09);
    const pts: { x: number; y: number }[] = [];
    for (let i = 0; i <= n; i++) {
      const u = i / n;
      const w = Math.sin(u * Math.PI * 2 * coils + (snap ? 0 : t * 2.4)) * amp * Math.sin(u * Math.PI);
      pts.push({ x: (a.x + dx * u + nx * w) * WU, y: (a.y + dy * u + ny * w) * WU });
    }
    const wid = Math.max(1.2, c.r * WU * 0.055);
    this.line(pts, wid * 1.5, INK, 0.9);
    this.line(pts, wid * 0.8, STALK, 0.55);
    // the foot on the crust
    this.g.fillStyle(INK, 0.9);
    this.g.fillEllipse(a.x * WU, a.y * WU, c.r * WU * 0.5, c.r * WU * 0.3);
  }

  private line(pts: readonly { x: number; y: number }[], width: number, color: number, alpha: number): void {
    this.g.lineStyle(width, color, alpha);
    this.g.beginPath();
    pts.forEach((p, i) => (i ? this.g.lineTo(p.x, p.y) : this.g.moveTo(p.x, p.y)));
    this.g.strokePath();
  }

  /** A Stalker lining up: a dotted line ahead along its facing. */
  private aimLine(c: CellView, t: number): void {
    const len = c.r * 9;
    const step = c.r * 0.7;
    const off = (t * c.r * 3) % step;
    this.g.fillStyle(0xa65a70, 0.7);
    for (let d = c.r * 1.4 + off; d < len; d += step) {
      const a = 1 - d / len;
      this.g.fillStyle(0xa65a70, 0.75 * a);
      this.g.fillCircle((c.x + Math.cos(c.angle) * d) * WU, (c.y + Math.sin(c.angle) * d) * WU, c.r * WU * 0.12);
    }
  }

  private kill(e: Extra): void {
    e.glow?.destroy();
    e.speed?.destroy();
    e.alert?.destroy();
    e.sparks?.forEach((s) => s.destroy());
    e.stars?.forEach((s) => s.destroy());
  }
}

/** Places star images orbiting a flat ellipse above (x, y) (world units), size from r. */
export function dizzy(stars: readonly Phaser.GameObjects.Image[], x: number, y: number, r: number, t: number): void {
  stars.forEach((s, i) => {
    const a = t * 4.2 + (i / stars.length) * Math.PI * 2;
    const front = Math.sin(a) > 0;
    s.setVisible(true).setPosition((x + Math.cos(a) * r * 0.75) * WU, (y + Math.sin(a) * r * 0.22) * WU)
      .setScale((r * WU * (front ? 0.5 : 0.36)) / FX_PX).setRotation(a * 0.8).setAlpha(front ? 1 : 0.6).setTint(0xffffff);
  });
}
