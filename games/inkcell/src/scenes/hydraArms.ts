import Phaser from 'phaser';
import { UNIT_PX } from '../art/palette';
import { TENTACLE_H, TENTACLE_KEY, TENTACLE_PAD } from '../art/ch4/tentacleArt';
import type { BossView, TentacleView } from '../sim/types';

/**
 * The Hydra's real arms: each is the baked tentacle strip bent along a
 * polyline (a Rope) from BossView.tentacles. Resting arms sway and curl
 * softly at the tip; the sweeping arm rides over the cells with a pale madder
 * wash and a dashed arc over the zone it sweeps; a curled arm coils into a
 * neat spiral with a fine ring running down to the uncurl.
 */
const WU = UNIT_PX;
const INK = 0x1b1a1f;
const MADDER = 0xb35a3a;
/** Points per arm (fixed: the rope's arrays never resize). */
const N = 24;
/** The sweep zone's half angle round the arm's rest angle. */
const ARC = 0.75;
/** Dev only (?curl): draws every arm curled, to check the coils without playing the fight. */
const DEV_CURL = import.meta.env.DEV && new URLSearchParams(location.search).has('curl');

export interface ArmLayers {
  readonly under: Phaser.GameObjects.Container;
  readonly over: Phaser.GameObjects.Container;
}

interface Arm { rope: Phaser.GameObjects.Rope; rest: number; trail: { x: number; y: number }[] }

export class HydraArms {
  private arms: Arm[] = [];

  constructor(private readonly scene: Phaser.Scene, private readonly layers: ArmLayers) {}

  /**
   * Draws every arm. `g`/`gOver`: the boss's graphics under/over the cells.
   * `body`: the head's container (the depth layer while the Hydra is below).
   */
  update(b: BossView, t: number, below: boolean, g: Phaser.GameObjects.Graphics, gOver: Phaser.GameObjects.Graphics, head: Phaser.GameObjects.Image): void {
    const views = b.tentacles ?? [];
    while (this.arms.length < views.length) this.arms.push(this.make());
    this.arms.forEach((arm, i) => {
      const v = views[i];
      const a = v && DEV_CURL ? { ...v, state: 'curled' as const, curl: 0.6, tip: { x: v.base.x + (v.tip.x - v.base.x) * 0.22, y: v.base.y + (v.tip.y - v.base.y) * 0.22 } } : v;
      arm.rope.setVisible(!!a);
      if (a) this.arm(arm, i, b, a, t, below, a.state === 'sweep' ? gOver : g, head);
    });
  }

  hide(): void {
    for (const a of this.arms) a.rope.setVisible(false);
  }

  destroy(): void {
    for (const a of this.arms) a.rope.destroy();
    this.arms = [];
  }

  private make(): Arm {
    const pts = Array.from({ length: N }, (_, k) => ({ x: k, y: 0 }));
    const rope = this.scene.add.rope(0, 0, TENTACLE_KEY, undefined, pts);
    this.layers.under.add(rope);
    return { rope, rest: 0, trail: [] };
  }

  private arm(m: Arm, i: number, b: BossView, a: TentacleView, t: number, below: boolean, g: Phaser.GameObjects.Graphics, head: Phaser.GameObjects.Image): void {
    const dx = a.tip.x - a.base.x;
    const dy = a.tip.y - a.base.y;
    const len = Math.hypot(dx, dy) || 1;
    const ang = Math.atan2(dy, dx);
    if (a.state === 'rest') {
      m.rest = ang;
      m.trail = [];
    }
    const hitR = b.r * 0.16; // the sim's armRadius
    const curled = a.state === 'curled';
    // as thick as it hits (the strip's half height is TENTACLE_PAD × the hit radius); a coil thinner so its turns stay apart
    const half = hitR * TENTACLE_PAD * WU * (curled ? 0.62 : 1);
    const scale = half / (TENTACLE_H / 2);
    this.place(m.rope, below ? head : null, a.state === 'sweep');
    m.rope.setScale(scale).setAlpha(below ? 0.42 : 1);
    const side = i % 2 ? 1 : -1;
    const world = curled ? coil(a, ang, len, hitR, side) : bend(a, ang, len, hitR, t, i, side, a.state === 'sweep');
    m.rope.points.forEach((p, k) => {
      p.x = (world[k]!.x * WU) / scale;
      p.y = (world[k]!.y * WU) / scale;
    });
    m.rope.setDirty();
    if (below) return;
    if (a.state === 'sweep') this.sweep(g, m, a, len + hitR, t, hitR);
    if (curled) this.countdown(g, world, a.curl, hitR);
  }

  /** Under the cells (or the head's own layer while below); the sweeping arm over them. */
  private place(rope: Phaser.GameObjects.Rope, head: Phaser.GameObjects.Image | null, over: boolean): void {
    if (head) {
      const box = head.parentContainer;
      if (box && rope.parentContainer !== box) box.addAt(rope, Math.max(0, box.getIndex(head)));
      return;
    }
    const layer = over ? this.layers.over : this.layers.under;
    if (rope.parentContainer !== layer) layer.add(rope);
  }

  /** The zone it sweeps: a pale madder wash and a dashed arc at its reach, and a faint trail behind the tip. */
  private sweep(g: Phaser.GameObjects.Graphics, m: Arm, a: TentacleView, reach: number, t: number, hitR: number): void {
    const x = a.base.x * WU;
    const y = a.base.y * WU;
    const R = reach * WU;
    g.fillStyle(MADDER, 0.07 + 0.03 * Math.sin(t * 10));
    g.slice(x, y, R, m.rest - ARC, m.rest + ARC, false);
    g.fillPath();
    const w = Math.max(2, hitR * WU * 0.18);
    const dashes = 16;
    g.lineStyle(w, MADDER, 0.6);
    for (let k = 0; k < dashes; k++) {
      const a0 = m.rest - ARC + ((k + 0.2) / dashes) * ARC * 2;
      g.beginPath();
      g.arc(x, y, R, a0, a0 + (ARC * 2) / dashes * 0.55, false);
      g.strokePath();
    }
    g.lineStyle(w * 0.6, INK, 0.22);
    for (const s of [-ARC, ARC]) {
      for (let d = 0.2; d < 0.95; d += 0.12) {
        const c = Math.cos(m.rest + s);
        const sn = Math.sin(m.rest + s);
        g.lineBetween(x + c * R * d, y + sn * R * d, x + c * R * (d + 0.06), y + sn * R * (d + 0.06));
      }
    }
    m.trail.push({ x: a.tip.x, y: a.tip.y });
    if (m.trail.length > 8) m.trail.shift();
    m.trail.forEach((p, k) => {
      const q = m.trail[k + 1];
      if (!q) return;
      g.lineStyle(hitR * WU * (0.6 + k * 0.12), MADDER, (0.12 * k) / m.trail.length);
      g.lineBetween(p.x * WU, p.y * WU, q.x * WU, q.y * WU);
    });
  }

  /** Round the coil: a fine sage ring running down to the uncurl. */
  private countdown(g: Phaser.GameObjects.Graphics, pts: readonly { x: number; y: number }[], curl: number, hitR: number): void {
    const coilPts = pts.slice(3);
    const cx = coilPts.reduce((s, p) => s + p.x, 0) / coilPts.length;
    const cy = coilPts.reduce((s, p) => s + p.y, 0) / coilPts.length;
    const R = hitR * 3.4 * WU;
    g.lineStyle(Math.max(2, hitR * WU * 0.16), 0x6f8f3a, 0.75);
    g.beginPath();
    g.arc(cx * WU, cy * WU, R, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * Math.max(0, Math.min(1, curl)), false);
    g.strokePath();
  }
}

/** An out-stretched arm: a slow sway that grows to the tip and a soft curl at the end. */
function bend(a: TentacleView, ang: number, len: number, hitR: number, t: number, i: number, side: number, sweeping: boolean): { x: number; y: number }[] {
  // a sweeping arm rides over the cells (and the head): it starts at the face's rim, not under it
  const skip = sweeping ? Math.min(len * 0.3, hitR * 1.6) : 0;
  const step = (len - skip) / (N - 1);
  const sway = sweeping ? 0.08 : 0.32;
  let x = a.base.x + Math.cos(ang) * skip;
  let y = a.base.y + Math.sin(ang) * skip;
  const out = [{ x, y }];
  // aim the bends so the tip ends near the sim's tip: the sway is centred on the straight line
  for (let k = 1; k < N; k++) {
    const u = k / (N - 1);
    const tipCurl = side * (sweeping ? 0.5 : 1.7) * Math.max(0, (u - 0.74) / 0.26) ** 1.5;
    // two slow waves running out along it (an S that breathes), centred on the straight line
    const wave = Math.sin(t * 1.4 + i * 1.9 - u * 3.4) * 0.75 + Math.sin(t * 0.9 + i * 0.7 - u * 6) * 0.25;
    const h = ang + sway * wave * Math.min(1, u * 1.6) - side * 0.12 * u + tipCurl;
    x += Math.cos(h) * step;
    y += Math.sin(h) * step;
    out.push({ x, y });
  }
  return out;
}

/** A curled arm: a short stalk out from the body, then a neat spiral turning inwards. */
function coil(a: TentacleView, ang: number, len: number, hitR: number, side: number): { x: number; y: number }[] {
  const R0 = Math.max(len * 0.55, hitR * 2.2);
  const stalk = Math.max(len * 0.25, hitR);
  const cx = a.base.x + Math.cos(ang) * (stalk + R0);
  const cy = a.base.y + Math.sin(ang) * (stalk + R0);
  const lead = 3;
  const out: { x: number; y: number }[] = [];
  for (let k = 0; k < lead; k++) {
    const d = (k / lead) * stalk;
    out.push({ x: a.base.x + Math.cos(ang) * d, y: a.base.y + Math.sin(ang) * d });
  }
  const turns = 1.55;
  const spin = N - lead;
  for (let k = 0; k < spin; k++) {
    const u = k / (spin - 1);
    const phi = ang + Math.PI + side * u * turns * Math.PI * 2;
    const r = R0 * (1 - 0.78 * u);
    out.push({ x: cx + Math.cos(phi) * r, y: cy + Math.sin(phi) * r });
  }
  return out;
}
