import type Phaser from 'phaser';
import { UNIT_PX } from '../art/palette';
import { makeCanvas } from '../art/pen';
import { ensureTexture } from '../art/textures';
import { TENTACLE_KEY, tentacleCanvas } from '../art/ch4/tentacleArt';
import { HydraArms, type ArmLayers } from './hydraArms';
import { bossPoseKey } from '../art/world/lookImages';
import type { BossView, SimView } from '../sim/types';

/**
 * The Hydra and Big Daff, drawn by BossDraw with these helpers.
 *
 * Hydra: the play view looks down on it, so its picture is cut to the head
 * (the face fills the hit body; its own short arms fade out round it) and
 * its real arms come from BossView.tentacles as a baked tentacle strip bent
 * along each arm (HydraArms): swaying, as thick as they hit, a sweeping arm's
 * zone washed pale madder, a curled arm a neat spiral.
 *
 * Big Daff: its picture fills the hit body (carapace on the body circle, the
 * beak near the head spot). While it sweeps, current strokes pour into its
 * head from the pull cone (three rings of them, Whirly's ×3); while it
 * leaps, speed strokes trail it; its gaze is an eye over the colony member
 * it watches with a dotted look-line, so the others know they can bite.
 */
const WU = UNIT_PX;
const INK = 0x1b1a1f;
const MADDER = 0xb35a3a;
const GOLD = 0xe9b84a;

/** The face's centre and radius in the hydra pictures (fractions of width/height; radius of width). */
const HYDRA_HEAD: Readonly<Record<string, { x: number; y: number; r: number }>> = {
  idle: { x: 0.53, y: 0.375, r: 0.086 },
  sweeping: { x: 0.61, y: 0.46, r: 0.086 },
  curled: { x: 0.54, y: 0.43, r: 0.086 },
  defeated: { x: 0.68, y: 0.44, r: 0.086 },
};
const HEAD_PX = 640;
/** The face fills the hit body (the real arms reach out from under its rim at 0.85 r). */
const HEAD_FILL = 0.98;
/** Share of HEAD_PX the face's radius takes in the baked head (the picture's own arm roots fade out round it). */
const CROWN = 0.29;
/**
 * Each Big Daff picture lined up on the sim: the sim's head is 0.95 r ahead
 * of the body and its back (the spot to bite) 0.85 r behind, so the origin is
 * the point that far along the picture's back-to-face line, and `lean` is how
 * far that line rises (the pictures are drawn nose-up), turned back flat.
 */
const DAFF_BODY: Readonly<Record<string, { x: number; y: number; lean: number }>> = {
  idle: { x: 0.46, y: 0.47, lean: 0.49 },
  sweeping: { x: 0.29, y: 0.47, lean: 0.27 },
  jumping: { x: 0.426, y: 0.34, lean: 0.55 },
  defeated: { x: 0.5, y: 0.44, lean: 0.66 },
};
/** Picture height over the hit radius (the carapace about fills the body circle). */
const DAFF_H = 3.4;
export const hydraHeadKey = (pose: string): string => `boss-hydra-head-${HYDRA_HEAD[pose] ? pose : 'idle'}`;

/** Cuts each hydra pose to its head with a soft round fade (the arms and stalk drop away). Call after the poses load. */
export function bakeHydraHeads(scene: Phaser.Scene): void {
  ensureTexture(scene, TENTACLE_KEY, tentacleCanvas);
  for (const pose of Object.keys(HYDRA_HEAD)) {
    const src = bossPoseKey('hydra', pose);
    if (!scene.textures.exists(src)) continue;
    ensureTexture(scene, hydraHeadKey(pose), () => {
      const img = scene.textures.get(src).getSourceImage() as HTMLImageElement;
      const h = HYDRA_HEAD[pose]!;
      const { canvas, ctx } = makeCanvas(HEAD_PX, HEAD_PX);
      const hr = h.r * img.width;
      const k = (HEAD_PX * CROWN) / hr;
      ctx.drawImage(img, HEAD_PX / 2 - h.x * img.width * k, HEAD_PX / 2 - h.y * img.height * k, img.width * k, img.height * k);
      ctx.globalCompositeOperation = 'destination-in';
      // seen from above: the face, the roots of its own short arms fading out round it (the real arms take over)
      const c = HEAD_PX / 2;
      const g = ctx.createRadialGradient(c, c, HEAD_PX * CROWN * 1.0, c, c, HEAD_PX * CROWN * 1.42);
      g.addColorStop(0, 'rgba(0,0,0,1)');
      g.addColorStop(0.45, 'rgba(0,0,0,0.55)');
      g.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, HEAD_PX, HEAD_PX);
      return canvas;
    });
  }
}

export interface Boss45Ctx {
  readonly img: Phaser.GameObjects.Image;
  /** Under the cells. */
  readonly g: Phaser.GameObjects.Graphics;
  /** Over the cells. */
  readonly gOver: Phaser.GameObjects.Graphics;
}

export class Boss45 {
  private daffLast: { x: number; y: number; t: number } | null = null;
  private readonly arms: HydraArms;

  constructor(scene: Phaser.Scene, layers: ArmLayers) {
    this.arms = new HydraArms(scene, layers);
  }

  hydra(c: Boss45Ctx, b: BossView, t: number, below: boolean): void {
    const pose = HYDRA_HEAD[b.pose] ? b.pose : 'idle';
    const im = c.img;
    if (im.scene.textures.exists(hydraHeadKey(pose))) im.setTexture(hydraHeadKey(pose));
    const bob = pose === 'idle' ? Math.sin(t * 1.4) * 0.025 : 0;
    im.setOrigin(0.5, 0.5).setFlipX(false).setRotation(Math.sin(t * 0.8) * 0.05)
      .setScale(((b.r * HEAD_FILL * WU) / (HEAD_PX * CROWN)) * (1 + bob)).setPosition(b.x * WU, b.y * WU);
    // the foot's shadow on the ice below: rooted, not swimming
    c.g.fillStyle(0x24384c, below ? 0.08 : 0.14);
    c.g.fillEllipse((b.x + b.r * 0.12) * WU, (b.y + b.r * 0.2) * WU, b.r * 2.3 * WU, b.r * 2.1 * WU);
    this.arms.update(b, t, below, c.g, c.gOver, im);
  }

  /** Not the Hydra any more (another boss, or gone). */
  hideArms(): void {
    this.arms.hide();
  }

  destroy(): void {
    this.arms.destroy();
  }

  daff(c: Boss45Ctx, b: BossView, view: SimView, t: number, below: boolean, face: (angle: number, lean: number) => void): void {
    const im = c.img;
    const h = b.r * WU * DAFF_H;
    const jumping = b.pose === 'jumping';
    const sweeping = b.pose === 'sweeping';
    const hop = jumping ? Math.sin(t * 9) * b.r * 0.04 : sweeping ? Math.sin(t * 22) * b.r * 0.015 : 0;
    // each pose puts the carapace somewhere else in its picture: face on the head spot, rear on the back spot
    const o = DAFF_BODY[b.pose] ?? DAFF_BODY.idle!;
    im.setOrigin(o.x, o.y).setScale(h / im.height).setPosition(b.x * WU, (b.y + hop) * WU);
    face(b.angle, o.lean);
    if (below) return;
    if (sweeping && b.head && b.pull) this.current(c, b, b.head, b.pull, t);
    const last = this.daffLast;
    if (jumping && last && t > last.t) {
      const vx = (b.x - last.x) / (t - last.t);
      const vy = (b.y - last.y) / (t - last.t);
      const v = Math.hypot(vx, vy);
      if (v > b.r * 0.5) this.leap(c, b, vx / v, vy / v, v);
    }
    this.daffLast = { x: b.x, y: b.y, t };
    this.gaze(c, b, view, t);
  }

  /** The legs' current: strokes pouring into the head from its pull cone, three rings deep. */
  private current(c: Boss45Ctx, b: BossView, head: { x: number; y: number; r: number }, pull: { r: number; strength: number }, t: number): void {
    const n = 30;
    const w = Math.max(2, b.r * WU * 0.03);
    for (let i = 0; i < n; i++) {
      const a = b.angle + ((i + 0.5) / n - 0.5) * 1.9 + Math.sin(i * 7.1) * 0.05;
      const u = (t * 0.9 + i * 0.618) % 1;
      const d0 = head.r + (pull.r - head.r) * (1 - u);
      const d1 = Math.max(head.r, d0 - pull.r * (0.06 + 0.1 * u));
      const alpha = Math.sin(u * Math.PI) * (0.35 + 0.45 * Math.min(1, pull.strength));
      c.g.lineStyle(w * (0.7 + u), 0x3d6774, alpha);
      c.g.lineBetween((head.x + Math.cos(a) * d0) * WU, (head.y + Math.sin(a) * d0) * WU, (head.x + Math.cos(a) * d1) * WU, (head.y + Math.sin(a) * d1) * WU);
    }
    c.g.lineStyle(w * 0.8, INK, 0.22);
    for (const s of [-0.95, 0.95]) c.g.lineBetween(head.x * WU, head.y * WU, (head.x + Math.cos(b.angle + s) * pull.r) * WU, (head.y + Math.sin(b.angle + s) * pull.r) * WU);
    // the reach of the pull, a faint dashed arc
    for (let k = 0; k < 14; k++) {
      const a0 = b.angle - 0.95 + (k / 14) * 1.9;
      c.g.lineStyle(w, INK, 0.25);
      c.g.beginPath();
      c.g.arc(head.x * WU, head.y * WU, pull.r * WU, a0, a0 + 0.07, false);
      c.g.strokePath();
    }
  }

  /** A leap: speed strokes behind and a dashed track ahead. */
  private leap(c: Boss45Ctx, b: BossView, ux: number, uy: number, v: number): void {
    const nx = -uy;
    const ny = ux;
    c.g.lineStyle(Math.max(3, b.r * WU * 0.05), INK, 0.4);
    for (const s of [-0.6, -0.2, 0.25, 0.6]) {
      const x0 = b.x - ux * b.r * 1.2 + nx * b.r * s;
      const y0 = b.y - uy * b.r * 1.2 + ny * b.r * s;
      c.g.lineBetween(x0 * WU, y0 * WU, (x0 - ux * b.r * (0.8 + Math.abs(s))) * WU, (y0 - uy * b.r * (0.8 + Math.abs(s))) * WU);
    }
    const ahead = Math.min(v * 0.5, b.r * 4);
    const step = b.r * 0.5;
    for (let d = b.r * 1.4; d < b.r * 1.4 + ahead; d += step) {
      c.g.lineStyle(Math.max(3, b.r * WU * 0.07), MADDER, 0.55 * (1 - (d - b.r * 1.4) / (ahead + 1)));
      c.g.lineBetween((b.x + ux * d) * WU, (b.y + uy * d) * WU, (b.x + ux * (d + step * 0.5)) * WU, (b.y + uy * (d + step * 0.5)) * WU);
    }
  }

  /** Daff's gaze: a dotted look-line from its head to the one it watches, and an eye over that cell. */
  private gaze(c: Boss45Ctx, b: BossView, view: SimView, t: number): void {
    if (b.target === null || b.target === undefined || !b.head || b.pose === 'defeated') return;
    const who = b.target === 0 ? view.player : view.cells.find((x) => x.id === b.target);
    if (!who) return;
    const hx = b.head.x;
    const hy = b.head.y;
    const d = Math.hypot(who.x - hx, who.y - hy);
    const step = Math.max(who.r * 0.8, 2);
    for (let k = b.head.r; k < d - who.r * 1.3; k += step) {
      const u = k / d;
      c.gOver.fillStyle(MADDER, 0.5);
      c.gOver.fillCircle((hx + (who.x - hx) * u) * WU, (hy + (who.y - hy) * u) * WU, Math.max(1.5, who.r * WU * 0.08));
    }
    // the eye: an almond with a pupil looking down at the cell
    const ex = who.x * WU;
    const ey = (who.y - who.r * 1.9) * WU;
    const s = Math.max(who.r * WU * 0.75, 9) * (1 + 0.06 * Math.sin(t * 6));
    c.gOver.fillStyle(0xfffbf0, 0.95);
    c.gOver.fillEllipse(ex, ey, s * 2, s * 1.15);
    c.gOver.lineStyle(Math.max(2, s * 0.16), INK, 0.95);
    c.gOver.strokeEllipse(ex, ey, s * 2, s * 1.15);
    c.gOver.fillStyle(INK, 1);
    c.gOver.fillCircle(ex, ey + s * 0.14, s * 0.32);
    c.gOver.lineStyle(Math.max(2, s * 0.14), INK, 0.9);
    c.gOver.lineBetween(ex - s * 0.95, ey - s * 0.72, ex + s * 0.6, ey - s * 0.5); // a cross brow
  }
}

/**
 * The spot to bite on the Hydra and Big Daff: a soft gold rim of light round
 * its edge (not a disc over the art), brightest on the side away from the
 * body, and little ink sparkle ticks twinkling round it.
 */
export function weakRim(g: Phaser.GameObjects.Graphics, wk: { x: number; y: number; r: number }, b: BossView, t: number): void {
  const x = wk.x * WU;
  const y = wk.y * WU;
  const r = wk.r * WU;
  const pulse = 0.5 + 0.5 * Math.sin(t * 5);
  const away = Math.atan2(wk.y - b.y, wk.x - b.x);
  const back = Math.hypot(wk.x - b.x, wk.y - b.y) > b.r * 0.15;
  // the glow: soft gold strokes, wide and faint outside, a fine bright rim
  for (const [k, w, al] of [[1.12, 0.34, 0.12], [1.04, 0.2, 0.2], [0.98, 0.08, 0.55]] as const) {
    g.lineStyle(Math.max(2, r * w), GOLD, al * (0.6 + 0.4 * pulse));
    g.strokeCircle(x, y, r * k);
  }
  if (back) {
    // its back edge glows warmest
    g.lineStyle(Math.max(3, r * 0.16), GOLD, 0.35 + 0.35 * pulse);
    g.beginPath();
    g.arc(x, y, r * 1.02, away - 1, away + 1, false);
    g.strokePath();
  }
  // ink sparkle ticks round the rim, each twinkling in turn
  const n = 7;
  for (let i = 0; i < n; i++) {
    const a = (i / n) * Math.PI * 2 + t * 0.35;
    const tw = Math.max(0, Math.sin(t * 3 + i * 2.3));
    if (tw < 0.2) continue;
    const d0 = r * 1.22;
    const len = r * (0.1 + 0.12 * tw);
    const cx = x + Math.cos(a) * (d0 + len / 2);
    const cy = y + Math.sin(a) * (d0 + len / 2);
    g.lineStyle(Math.max(1.5, r * 0.04), INK, 0.7 * tw);
    g.lineBetween(cx - Math.cos(a) * len / 2, cy - Math.sin(a) * len / 2, cx + Math.cos(a) * len / 2, cy + Math.sin(a) * len / 2);
    const s = len * 0.3;
    g.lineBetween(cx - Math.sin(a) * s, cy + Math.cos(a) * s, cx + Math.sin(a) * s, cy - Math.cos(a) * s);
  }
}
