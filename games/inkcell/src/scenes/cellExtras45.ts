import Phaser from 'phaser';
import { DAUGHTER, daughterKey, HALO, HALO_KEY } from '../art/ch5/ch5Art';
import { FX_KEYS, FX_PX } from '../art/world/fxArt';
import { LIGHT_KEYS, LIGHT_PX } from '../art/world/lightArt';
import { UNIT_PX } from '../art/palette';
import type { CellView, SimView } from '../sim/types';
import type { ExtrasLayers } from './cellExtras';
import { GLOW_KEY, glowScale } from './goalPointer';

/**
 * Chapters 4-5 on and round the cells: a Sun-animalcule's long thin arms
 * (out to CellView.reach, swaying; drawn in round a catch, tucked in when a
 * toxin shut it; its reach ringed faintly when you are close), a poisoned
 * cell's green bubbles, a lost Euglena's gold glow and a follower's dotted
 * leash to you, a Volvox's daughter colonies turning inside it (gold once
 * herded home), a Copepod's landing mark at the end of its aim, and your
 * sisters' cream halo with a fine ink tether back to you.
 */
const WU = UNIT_PX;
const INK = 0x1b1a1f;
const ARMS = 26;
const SICK = 0x7fae3c;

interface Extra45 {
  halo?: Phaser.GameObjects.Image;
  glow?: Phaser.GameObjects.Image;
  daughters?: Phaser.GameObjects.Image[];
  bubbles?: Phaser.GameObjects.Image[];
  /** A lurking Frost Nipper: the dark it hides in, and its two glinting eyes. */
  veil?: Phaser.GameObjects.Image;
  glints?: Phaser.GameObjects.Image[];
}

/** The tint a cell's body takes: green while poisoned, null otherwise. */
export function cellTint(c: CellView): number | null {
  return (c.poison ?? 0) > 0.05 || c.act === 'sick' ? SICK : null;
}

export class CellExtras45 {
  private readonly extras = new Map<number, Extra45>();
  private readonly g: Phaser.GameObjects.Graphics;

  constructor(private readonly scene: Phaser.Scene, private readonly layers: ExtrasLayers, private readonly lit?: Phaser.GameObjects.Container) {
    this.g = scene.add.graphics();
    layers.under.add(this.g);
  }

  update(view: SimView, t: number): void {
    this.g.clear();
    const p = view.player;
    const seen = new Set<number>();
    for (const c of view.cells) {
      if (c.focus === 'below') continue;
      const e = this.extras.get(c.id) ?? {};
      this.extras.set(c.id, e);
      seen.add(c.id);
      if (c.species === 'heliozoa' && c.reach) this.arms(c, p, t);
      this.sick(e, c, t);
      this.mark(e, c, p, t);
      this.daughters(e, c, t);
      if (c.species === 'copepod' && c.act === 'aim') this.landing(c, t);
      this.lurk(e, c, t);
    }
    this.orbits(view, t);
    for (const [id, e] of this.extras) if (!seen.has(id)) {
      this.kill(e);
      this.extras.delete(id);
    }
  }

  private img(key: string, layer: Phaser.GameObjects.Container, under = false): Phaser.GameObjects.Image {
    const im = this.scene.add.image(0, 0, key);
    if (under) layer.addAt(im, 0);
    else layer.add(im);
    return im;
  }

  /** The Sun-animalcule's axopods: fine ink rays with a bead at each tip. */
  private arms(c: CellView, p: CellView, t: number): void {
    const reach = c.reach!;
    const shut = c.act === 'shut' || c.act === 'sick';
    const caught = c.act === 'caught';
    const out = shut ? c.r * 1.25 : caught ? c.r + (reach - c.r) * 0.55 : reach;
    const w = Math.max(1, c.r * WU * 0.035);
    const near = Math.hypot(p.x - c.x, p.y - c.y) < reach + p.r * 4;
    if (near && !shut) {
      // its catch range, faint and dotted: the danger line
      const n = 40;
      // squares, not circles: a filled circle is triangulated every frame, a rect is two triangles
      const d = Math.max(3, c.r * WU * 0.08);
      this.g.fillStyle(0xb35a3a, 0.4);
      for (let i = 0; i < n; i++) {
        const a = (i / n) * Math.PI * 2 + t * 0.15;
        this.g.fillRect((c.x + Math.cos(a) * reach) * WU - d / 2, (c.y + Math.sin(a) * reach) * WU - d / 2, d, d);
      }
    }
    for (let i = 0; i < ARMS; i++) {
      const a0 = (i / ARMS) * Math.PI * 2 + c.id * 0.37;
      const sway = Math.sin(t * 1.3 + i * 1.7 + c.id) * 0.06;
      const len = out * (0.86 + 0.14 * Math.sin(i * 2.9 + c.id));
      const a = a0 + sway;
      const x0 = c.x + Math.cos(a0) * c.r * 0.92;
      const y0 = c.y + Math.sin(a0) * c.r * 0.92;
      const x1 = c.x + Math.cos(a) * len;
      const y1 = c.y + Math.sin(a) * len;
      this.g.lineStyle(w, INK, 0.75);
      this.g.lineBetween(x0 * WU, y0 * WU, x1 * WU, y1 * WU);
      // a pale bead at the tip (a short fat stroke: cheaper than a circle) and a granule along the arm
      this.g.lineStyle(w * 3.2, 0xf3e2b0, 0.95);
      this.g.lineBetween(x1 * WU - Math.cos(a) * w * 1.2, y1 * WU - Math.sin(a) * w * 1.2, x1 * WU, y1 * WU);
      this.g.lineStyle(w * 2, INK, 0.6);
      const gx = x0 + (x1 - x0) * 0.55;
      const gy = y0 + (y1 - y0) * 0.55;
      this.g.lineBetween(gx * WU, gy * WU, gx * WU + Math.cos(a) * w, gy * WU + Math.sin(a) * w);
    }
  }

  /** A Frost Nipper lurking: half-hidden in a soft dark, frosted round the edge, two eyes glinting. */
  private lurk(e: Extra45, c: CellView, t: number): void {
    if (c.species !== 'frost' || c.act !== 'lurk') {
      e.veil?.setVisible(false);
      e.glints?.forEach((g) => g.setVisible(false));
      return;
    }
    if (!e.veil) e.veil = this.img(GLOW_KEY, this.layers.over).setTint(0x15202c);
    // each eye: a soft icy light (white, added) with a small star catching on it
    if (!e.glints) e.glints = [0, 1].flatMap(() => [
      this.img(LIGHT_KEYS.pool, this.lit ?? this.layers.over).setTint(0xbfe4ff).setBlendMode(Phaser.BlendModes.ADD),
      this.img(FX_KEYS.star, this.lit ?? this.layers.over).setTint(0xf2fbff),
    ]);
    const breathe = 0.5 + 0.5 * Math.sin(t * 1.1 + c.id);
    e.veil.setVisible(true).setPosition(c.x * WU, c.y * WU).setScale(glowScale(c.r * WU * 1.5)).setAlpha(0.5 + 0.12 * breathe);
    // its frost: a pale double edge just outside the skin
    this.g.lineStyle(Math.max(1.5, c.r * WU * 0.05), 0xdff0ff, 0.45);
    this.g.strokeCircle(c.x * WU, c.y * WU, c.r * WU * 1.06);
    this.g.lineStyle(Math.max(1, c.r * WU * 0.025), 0xdff0ff, 0.3);
    this.g.strokeCircle(c.x * WU, c.y * WU, c.r * WU * 1.16);
    const fx = Math.cos(c.angle);
    const fy = Math.sin(c.angle);
    e.glints.forEach((g, k) => {
      const i = k >> 1;
      const side = i ? 1 : -1;
      const x = c.x + fx * c.r * 0.5 - fy * side * c.r * 0.28;
      const y = c.y + fy * c.r * 0.5 + fx * side * c.r * 0.28;
      // the glints catch the light in turn, never both out at once
      const tw = 0.55 + 0.45 * Math.sin(t * 2.6 + c.id + i * 1.3);
      g.setVisible(true).setPosition(x * WU, y * WU);
      if (k % 2 === 0) g.setScale((c.r * WU * 0.5) / LIGHT_PX).setAlpha(0.55 + 0.45 * tw);
      else g.setRotation(t * 0.6 + i).setScale((c.r * WU * 0.7 * tw) / FX_PX).setAlpha(0.5 + 0.5 * tw);
    });
  }

  /** Hunter packs circling their prey: a faint dotted circle round whoever they circle. */
  private orbits(view: SimView, t: number): void {
    const prey = [view.player, ...view.cells.filter((c) => c.ally)];
    const rings = new Map<number, { x: number; y: number; d: number; n: number; r: number }>();
    for (const c of view.cells) {
      if (c.act !== 'circle' || c.focus === 'below') continue;
      let best: CellView | null = null;
      let bd = Infinity;
      for (const q of prey) {
        const d = Math.hypot(q.x - c.x, q.y - c.y);
        if (d < bd) [best, bd] = [q, d];
      }
      if (!best || bd > c.r * 14) continue;
      const ring = rings.get(best.id) ?? { x: best.x, y: best.y, d: 0, n: 0, r: c.r };
      rings.set(best.id, { ...ring, d: ring.d + bd, n: ring.n + 1 });
    }
    for (const ring of rings.values()) {
      const R = (ring.d / ring.n) * WU;
      const n = Math.max(24, Math.round(R / 14));
      const d = Math.max(3, ring.r * WU * 0.1);
      this.g.fillStyle(0xb35a3a, 0.32);
      for (let i = 0; i < n; i++) {
        const a = (i / n) * Math.PI * 2 - t * 0.5;
        this.g.fillRect(ring.x * WU + Math.cos(a) * R - d / 2, ring.y * WU + Math.sin(a) * R - d / 2, d, d);
      }
    }
  }

  /** Poisoned: little green bubbles rising off it. */
  private sick(e: Extra45, c: CellView, t: number): void {
    const k = Math.max(c.poison ?? 0, c.act === 'sick' ? 0.6 : 0);
    if (k <= 0.05) {
      e.bubbles?.forEach((b) => b.setVisible(false));
      return;
    }
    if (!e.bubbles) e.bubbles = [0, 1, 2].map(() => this.img(FX_KEYS.bubble, this.layers.over).setTint(0x9fd35a));
    e.bubbles.forEach((b, i) => {
      const u = (t * 0.7 + i / 3 + c.id * 0.13) % 1;
      const side = Math.sin(i * 2.1 + c.id) * c.r * 0.6;
      b.setVisible(true).setPosition((c.x + side) * WU, (c.y - c.r * 0.6 - u * c.r * 1.4) * WU)
        .setScale((c.r * WU * 0.32 * (0.6 + u * 0.6)) / (FX_PX * 0.31)).setAlpha(Math.sin(u * Math.PI) * Math.min(1, k * 1.5));
    });
  }

  /** Sisters (halo + tether), Euglenas to rescue (gold glow, a leash while following), herded Volvox (gold). */
  private mark(e: Extra45, c: CellView, p: CellView, t: number): void {
    if (c.ally) {
      if (!e.halo) e.halo = this.img(HALO_KEY, this.layers.under, true);
      // a rim of warm light just outside her skin (0.6 of the halo's radius sits on it)
      e.halo.setVisible(true).setPosition(c.x * WU, c.y * WU).setScale((c.r * WU * 2.1 * 2) / HALO.px / 1.25).setAlpha(0.85 + 0.15 * Math.sin(t * 2 + c.id));
      this.tether(c, p, t, 0x8a6a34, 0.55, 0.55);
    } else e.halo?.setVisible(false);
    const lost = c.species === 'euglena' && c.act === 'lost';
    const follow = c.species === 'euglena' && c.act === 'follow';
    const home = (c.species === 'volvox' && c.act === 'home') || (c.species === 'euglena' && c.act === 'saved');
    if (lost || follow || home) {
      if (!e.glow) e.glow = this.img(GLOW_KEY, this.layers.under, true);
      const pulse = lost ? 0.6 + 0.4 * Math.sin(t * 3 + c.id) : home ? 0.9 : 0.55;
      e.glow.setVisible(true).setPosition(c.x * WU, c.y * WU).setScale(glowScale(c.r * WU * (lost ? 2.6 : 2.2))).setAlpha(pulse);
    } else e.glow?.setVisible(false);
    if (follow) this.tether(c, p, t, 0x3f6b25, 0.65, 0.4);
  }

  /** A dotted line from a cell back to the player, dots sliding towards you. */
  private tether(c: CellView, p: CellView, t: number, color: number, alpha: number, step: number): void {
    const dx = p.x - c.x;
    const dy = p.y - c.y;
    const d = Math.hypot(dx, dy);
    const gap = c.r + p.r;
    if (d < gap * 1.02 || d > p.r * 30) return;
    const s = Math.min(c.r, p.r) * step * 2;
    const ux = dx / d;
    const uy = dy / d;
    const nx = -uy;
    const ny = ux;
    const off = (t * s * 1.5) % s;
    for (let k = c.r * 1.1 + off; k < d - p.r * 1.1; k += s) {
      const u = k / d;
      const wave = Math.sin(u * Math.PI * 3 - t * 2) * Math.min(c.r, p.r) * 0.25 * Math.sin(u * Math.PI);
      const fade = Math.min(1, (d - k) / (p.r * 3), k / (c.r * 3));
      this.g.fillStyle(color, alpha * fade);
      this.g.fillCircle((c.x + ux * k + nx * wave) * WU, (c.y + uy * k + ny * wave) * WU, Math.max(1.2, Math.min(c.r, p.r) * WU * 0.09));
    }
  }

  /** Volvox: two or three daughter colonies turning slowly inside the mother. */
  private daughters(e: Extra45, c: CellView, t: number): void {
    if (c.species !== 'volvox') return;
    if (!e.daughters) e.daughters = [0, 1, 2].map(() => this.img(daughterKey(0), this.layers.over));
    const boil = Math.floor(t * 8) % DAUGHTER.frames;
    e.daughters.forEach((d, i) => {
      const a = c.angle * 0.5 + t * 0.35 + (i / 3) * Math.PI * 2;
      const k = 0.42 * c.r;
      d.setTexture(daughterKey(boil + i)).setPosition((c.x + Math.cos(a) * k) * WU, (c.y + Math.sin(a) * k * 0.9) * WU)
        .setScale((c.r * WU * (0.24 + 0.03 * i)) / DAUGHTER.r).setAlpha(0.8);
    });
  }

  /** Where a Copepod will land: a small ring at the end of its aim, tightening as it gets ready. */
  private landing(c: CellView, t: number): void {
    const d = c.r * 9;
    const x = (c.x + Math.cos(c.angle) * d) * WU;
    const y = (c.y + Math.sin(c.angle) * d) * WU;
    const r = c.r * WU * (0.9 + 0.25 * Math.sin(t * 9));
    this.g.lineStyle(Math.max(2, c.r * WU * 0.1), 0xa65a70, 0.7);
    this.g.strokeCircle(x, y, r);
    this.g.lineStyle(Math.max(1.5, c.r * WU * 0.06), INK, 0.6);
    this.g.lineBetween(x - r * 0.5, y - r * 0.5, x + r * 0.5, y + r * 0.5);
    this.g.lineBetween(x - r * 0.5, y + r * 0.5, x + r * 0.5, y - r * 0.5);
  }

  private kill(e: Extra45): void {
    e.halo?.destroy();
    e.glow?.destroy();
    e.daughters?.forEach((d) => d.destroy());
    e.bubbles?.forEach((b) => b.destroy());
    e.veil?.destroy();
    e.glints?.forEach((g) => g.destroy());
  }
}
