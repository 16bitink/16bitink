import Phaser from 'phaser';
import { PUFF_KEY } from '../art/ch3/ch3Art';
import { FX_KEYS } from '../art/world/fxArt';
import { bossPoseKey } from '../art/world/lookImages';
import { UNIT_PX } from '../art/palette';
import type { BossView, SimView } from '../sim/types';
import { Boss45, weakRim } from './boss45';
import { dizzy } from './cellExtras';
import { GLOW_KEY, glowScale } from './goalPointer';

/**
 * Captain Zoe and Mossy from their generated poses, with their fights shown:
 * Zoe's charge line (a dashed red track ahead while it aims, speed strokes
 * while it runs), dizzy stars and the tail lit as the weak spot; Mossy's
 * slurp (suction strokes pouring into the tube tip inside its cone), its
 * stomp rings and the cough puffs (the scene calls cough()).
 */
const WU = UNIT_PX;
const INK = 0x1b1a1f;
const RED = 0xa65a70;
/** Zoe's picture: its tail-to-helmet axis rises ~30° (radians). */
const ZOE_LEAN = 0.52;
/** Dev only (?hit): the bosses' hit bodies drawn over them, to check the pictures match. */
const DEV_HIT = import.meta.env.DEV && new URLSearchParams(location.search).has('hit');

export interface BossLayers {
  readonly body: Phaser.GameObjects.Container;
  readonly under: Phaser.GameObjects.Container;
  readonly over: Phaser.GameObjects.Container;
}

export class BossDraw {
  private img: Phaser.GameObjects.Image | null = null;
  private stars: Phaser.GameObjects.Image[] = [];
  private weakGlow: Phaser.GameObjects.Image | null = null;
  private readonly g: Phaser.GameObjects.Graphics;
  private readonly gOver: Phaser.GameObjects.Graphics;
  private kind = '';
  private readonly k45: Boss45;

  constructor(private readonly scene: Phaser.Scene, private readonly layers: BossLayers) {
    this.g = scene.add.graphics();
    this.gOver = scene.add.graphics();
    layers.under.add(this.g);
    layers.over.add(this.gOver);
    this.k45 = new Boss45(scene, layers);
  }

  static handles(kind: string): boolean {
    return kind === 'zoe' || kind === 'mossy' || kind === 'hydra' || kind === 'daff';
  }

  /** Moves the boss into the depth layer (or back) as it rises. */
  setLayer(below: Phaser.GameObjects.Container | null): void {
    const layer = below ?? this.layers.body;
    if (this.img && this.img.parentContainer !== layer) layer.add(this.img);
  }

  update(b: BossView, view: SimView, t: number, below: Phaser.GameObjects.Container): void {
    this.g.clear();
    this.gOver.clear();
    this.img?.setVisible(true);
    if (!this.img || this.kind !== b.kind) {
      this.img?.destroy();
      this.kind = b.kind;
      this.img = this.scene.add.image(0, 0, bossPoseKey(b.kind, b.pose));
      this.layers.body.add(this.img);
    }
    const isBelow = b.focus === 'below';
    this.setLayer(isBelow ? below : null);
    const key = bossPoseKey(b.kind, b.pose);
    if (this.scene.textures.exists(key)) this.img.setTexture(key);
    this.img.setAlpha(isBelow ? 0.42 : 1);
    const ctx = { img: this.img, g: this.g, gOver: this.gOver };
    if (b.kind === 'zoe') this.zoe(b, t, isBelow);
    if (b.kind === 'mossy') this.mossy(b, t, isBelow);
    if (b.kind !== 'hydra') this.k45.hideArms();
    if (b.kind === 'hydra') this.k45.hydra(ctx, b, t, isBelow);
    else if (b.kind === 'daff') this.k45.daff(ctx, b, view, t, isBelow, (a, lean) => this.face(a, lean));
    if (DEV_HIT) this.hitBodies(b);
  }

  /** Dev: the sim's circles for this boss (body green, weak gold, head/foot red). */
  private hitBodies(b: BossView): void {
    const ring = (x: number, y: number, r: number, col: number): void => {
      this.gOver.lineStyle(b.r * WU * 0.04, col, 0.9);
      this.gOver.strokeCircle(x * WU, y * WU, r * WU);
    };
    ring(b.x, b.y, b.r, 0x22aa22);
    if (b.weak) ring(b.weak.x, b.weak.y, b.weak.r, 0xd4a017);
    if (b.head) ring(b.head.x, b.head.y, b.head.r, 0xcc2222);
    if (b.foot) ring(b.foot.x, b.foot.y, b.foot.r, 0xcc2222);
    if (b.tube) ring(b.tube.x, b.tube.y, b.r * 0.2, 0xcc2222);
  }

  /**
   * Faces the picture (drawn facing right) along `angle`, flipped instead of
   * upside down. `lean`: how far the picture's own body axis rises from
   * horizontal (Zoe is drawn nose-up), turned back so its tail trails the run.
   */
  private face(angle: number, lean = 0): void {
    const left = Math.cos(angle) < 0;
    this.img!.setFlipX(left).setRotation(left ? angle - Math.PI - lean : angle + lean);
  }

  private zoe(b: BossView, t: number, below: boolean): void {
    const im = this.img!;
    // the head and body (not the antennae and tail) span the hit circle
    const h = b.r * WU * 3.6;
    // the body's middle (between tail and helmet) sits on (x, y)
    im.setOrigin(0.43, 0.62).setScale(h / im.height);
    const charging = b.pose === 'charging';
    const shake = charging ? Math.sin(t * 50) * b.r * 0.03 : 0;
    im.setPosition(b.x * WU, (b.y + shake) * WU);
    const facing = b.aim ? Math.atan2(b.aim.y, b.aim.x) : b.angle;
    this.face(facing, ZOE_LEAN);
    if (below) return this.hideStars();
    if (b.aim) this.chargeLine(b, b.aim, t, charging);
    if (b.pose === 'dizzy') {
      if (this.stars.length === 0) this.stars = [0, 1, 2, 3].map(() => {
        const s = this.scene.add.image(0, 0, FX_KEYS.star);
        this.layers.over.add(s);
        return s;
      });
      dizzy(this.stars, b.x, b.y - b.r * 1.0, b.r * 1.2, t);
    } else this.hideStars();
  }

  /** The track Zoe will run: dashes and chevrons sliding forwards, bolder while it charges. */
  private chargeLine(b: BossView, aim: { x: number; y: number }, t: number, charging: boolean): void {
    const len = b.r * 9;
    const step = b.r * 0.9;
    const off = (t * b.r * (charging ? 6 : 2.5)) % step;
    const w = Math.max(3, b.r * WU * 0.09);
    for (let d = b.r * 1.1 + off; d < len; d += step) {
      const fade = 1 - d / len;
      const x0 = (b.x + aim.x * d) * WU;
      const y0 = (b.y + aim.y * d) * WU;
      const x1 = (b.x + aim.x * (d + step * 0.5)) * WU;
      const y1 = (b.y + aim.y * (d + step * 0.5)) * WU;
      this.g.lineStyle(w * 2.6, RED, (charging ? 0.6 : 0.45) * fade);
      this.g.lineBetween(x0, y0, x1, y1);
      this.g.lineStyle(w * 0.7, INK, (charging ? 0.8 : 0.6) * fade);
      this.g.lineBetween(x0, y0, x1, y1);
    }
    // a chevron at the end: where it is heading
    const ex = (b.x + aim.x * len) * WU;
    const ey = (b.y + aim.y * len) * WU;
    const a = Math.atan2(aim.y, aim.x);
    const s = b.r * WU * 0.5;
    this.g.lineStyle(w, INK, charging ? 0.6 : 0.35);
    this.g.beginPath();
    this.g.moveTo(ex - Math.cos(a - 0.6) * s, ey - Math.sin(a - 0.6) * s);
    this.g.lineTo(ex, ey);
    this.g.lineTo(ex - Math.cos(a + 0.6) * s, ey - Math.sin(a + 0.6) * s);
    this.g.strokePath();
  }

  /** The spot to bite now: a gold halo and a pulsing ink ring. */
  private weak(b: BossView, t: number): void {
    const wk = b.weak ?? null;
    if (!wk) {
      this.weakGlow?.setVisible(false);
      return;
    }
    if (!this.weakGlow) {
      this.weakGlow = this.scene.add.image(0, 0, GLOW_KEY);
      this.layers.over.add(this.weakGlow);
    }
    if (b.kind === 'hydra' || b.kind === 'daff') {
      this.weakGlow?.setVisible(false);
      return weakRim(this.gOver, wk, b, t);
    }
    const pulse = 1 + 0.15 * Math.sin(t * 8);
    this.weakGlow.setVisible(true).setPosition(wk.x * WU, wk.y * WU).setScale(glowScale(wk.r * WU * 1.8 * pulse)).setAlpha(0.95);
    this.gOver.lineStyle(Math.max(3, wk.r * WU * 0.12), INK, 0.85);
    this.gOver.strokeCircle(wk.x * WU, wk.y * WU, wk.r * WU * pulse);
    this.gOver.lineStyle(Math.max(2, wk.r * WU * 0.08), 0xd0603f, 0.8);
    this.gOver.strokeCircle(wk.x * WU, wk.y * WU, wk.r * WU * pulse * 0.82);
  }

  private hideStars(): void {
    for (const s of this.stars) s.setVisible(false);
  }

  private mossy(b: BossView, t: number, below: boolean): void {
    const im = this.img!;
    const w = b.r * WU * 3.5;
    const walking = b.pose === 'walking';
    const bob = walking ? Math.abs(Math.sin(t * 5)) * b.r * 0.05 : 0;
    // the body's middle sits on (x, y): the picture's anchor is the feet
    im.setOrigin(0.5, 0.64).setScale(w / im.width).setPosition(b.x * WU, (b.y - bob) * WU);
    this.face(b.angle);
    if (walking) im.setRotation(im.rotation + Math.sin(t * 5) * 0.03);
    if (b.pose === 'coughing') im.setPosition(im.x + Math.sin(t * 40) * b.r * WU * 0.03, im.y);
    if (below) return;
    for (const wv of b.waves ?? []) {
      const fade = Math.max(0, 1 - wv.r / (b.r * 7));
      this.g.lineStyle(Math.max(3, wv.band * WU * 0.18), INK, 0.55 * fade);
      this.g.strokeCircle(wv.x * WU, wv.y * WU, wv.r * WU);
      this.g.lineStyle(Math.max(2, wv.band * WU * 0.1), 0x8a6a34, 0.4 * fade);
      this.g.strokeCircle(wv.x * WU, wv.y * WU, Math.max(1, (wv.r - wv.band * 0.5) * WU));
    }
    if (b.tube) this.suction(b, b.tube, t);
  }

  /** Suction strokes pouring into the tube tip from its cone (±0.9 rad round the facing). */
  private suction(b: BossView, tube: { x: number; y: number; r: number }, t: number): void {
    const n = 16;
    const w = Math.max(1.5, b.r * WU * 0.028);
    for (let i = 0; i < n; i++) {
      const a = b.angle + ((i + 0.5) / n - 0.5) * 1.8;
      const u = (t * 1.3 + i * 0.381) % 1;
      const d0 = tube.r * (1 - u);
      const d1 = Math.max(0, d0 - tube.r * (0.1 + 0.12 * u));
      const alpha = Math.sin(u * Math.PI) * 0.75;
      this.g.lineStyle(w, 0x3d6774, alpha);
      this.g.lineBetween((tube.x + Math.cos(a) * d0) * WU, (tube.y + Math.sin(a) * d0) * WU, (tube.x + Math.cos(a) * d1) * WU, (tube.y + Math.sin(a) * d1) * WU);
    }
    // the cone's edges, faint
    this.g.lineStyle(w * 0.7, INK, 0.25);
    for (const s of [-0.9, 0.9]) this.g.lineBetween(tube.x * WU, tube.y * WU, (tube.x + Math.cos(b.angle + s) * tube.r) * WU, (tube.y + Math.sin(b.angle + s) * tube.r) * WU);
  }

  /** No Zoe or Mossy in this view (gone, or another boss). */
  hide(): void {
    if (!this.img) return;
    this.img.destroy();
    this.img = null;
    this.kind = '';
    this.g.clear();
    this.gOver.clear();
    this.weakGlow?.setVisible(false);
    this.hideStars();
    this.k45.hideArms();
  }

  /** Puffs flung out of the tube (a cough). */
  cough(b: BossView): void {
    const tx = (b.tube?.x ?? b.x + Math.cos(b.angle) * b.r * 1.4) * WU;
    const ty = (b.tube?.y ?? b.y + Math.sin(b.angle) * b.r * 1.4) * WU;
    for (let i = 0; i < 6; i++) {
      const a = b.angle + (Math.random() - 0.5) * 1.2;
      const s = (b.r * WU * (0.35 + Math.random() * 0.3)) / 128;
      const p = this.scene.add.image(tx, ty, PUFF_KEY).setScale(s * 0.4).setRotation(Math.random() * 6);
      this.layers.over.add(p);
      this.scene.tweens.add({
        targets: p, x: tx + Math.cos(a) * b.r * WU * (1 + Math.random()), y: ty + Math.sin(a) * b.r * WU * (1 + Math.random()),
        scale: s * 1.6, alpha: { from: 1, to: 0 }, duration: 700 + i * 60, ease: 'Cubic.easeOut', onComplete: () => p.destroy(),
      });
    }
  }

  destroy(): void {
    this.img?.destroy();
    this.weakGlow?.destroy();
    this.k45.destroy();
    this.stars.forEach((s) => s.destroy());
    this.g.destroy();
    this.gOver.destroy();
  }
}
