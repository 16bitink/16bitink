import Phaser from 'phaser';
import { PUFF_KEY } from '../art/ch3/ch3Art';
import { BEAM, BEAM_KEY, POOL_KEY, CRYSTAL, CRYSTAL_KEY, CRYSTAL_TIP_KEY, FRIEZE, FRIEZE_KEYS, SPUR_KEY } from '../art/ch4/ch4Art';
import { UNIT_PX } from '../art/palette';
import type { CellView, IceView, ShaftView, SimView } from '../sim/types';
import type { DecorCam, DecorLayers } from './worldDecor';

/**
 * The Winter Pond in the play scene: light shafts (a warm pool on the water
 * under the cells and slanting rays over them, both added, breathing and
 * drifting), ice crystals growing in from the rim (faceted lengths laid
 * along the grown polyline, a pointed tip, dendrite spurs, and the rest of
 * the crystal's path ghosted ahead so the closing passage is readable), the
 * frozen rim's frieze, and frost breath: little pale puffs from cells out in
 * the cold. Everything pooled; per frame only moves.
 */
const WU = UNIT_PX;
const INK = 0x1b1a1f;
const PUFFS = 24;
const SPUR_EVERY = 1.7;
const FRIEZE_N = 72; // crystal diameters between spurs

interface ShaftObj { pool: Phaser.GameObjects.Image; rays: Phaser.GameObjects.Image[] }
interface IceObj { lengths: Phaser.GameObjects.Image[]; tip: Phaser.GameObjects.Image; spurs: Phaser.GameObjects.Image[] }
interface Puff { im: Phaser.GameObjects.Image; x: number; y: number; vx: number; vy: number; life: number; size: number }

/** Is (x, y) inside a lit shaft? */
export function inShaft(view: SimView, x: number, y: number): boolean {
  for (const s of view.shafts ?? []) if (s.strength > 0.3 && Math.hypot(x - s.x, y - s.y) < s.r) return true;
  return false;
}

export class WinterLayer {
  private readonly shafts = new Map<number, ShaftObj>();
  private readonly ice = new Map<number, IceObj>();
  private frieze: Phaser.GameObjects.Image[] | null = null;
  private friezeR = 0;
  private sun: Phaser.GameObjects.Image[] | null = null;
  private puffs: Puff[] = [];
  private nextPuff = 0;
  private readonly g: Phaser.GameObjects.Graphics;

  constructor(private readonly scene: Phaser.Scene, private readonly layers: DecorLayers) {
    this.g = scene.add.graphics();
    layers.ground.add(this.g);
  }

  update(view: SimView, t: number, dt: number, cam: DecorCam): void {
    this.g.clear();
    if (view.look?.water === 'winterpond') this.placeFrieze(view.drop.r);
    this.drawShafts(view.shafts ?? [], t);
    this.drawIce(view.ice ?? [], t);
    this.breath(view, t, dt, cam);
    this.sunlight(view, t, cam);
  }

  /** The Old Lake: far sunlight, a few huge faint ray sheets slanting across the view and drifting slower than the water. */
  private sunlight(view: SimView, t: number, cam: DecorCam): void {
    if (view.look?.water !== 'oldlake') return;
    if (!this.sun) {
      this.sun = [0, 1].map(() => this.scene.add.image(0, 0, BEAM_KEY).setAlpha(0));
      this.layers.air.add(this.sun);
    }
    const hx = cam.cssW / 2 / cam.zoom;
    const hy = cam.cssH / 2 / cam.zoom;
    const big = Math.max(hx, hy) * 1.1;
    this.sun.forEach((im, i) => {
      const u = ((t * 0.012 + i / 2) % 1) - 0.5;
      im.setPosition((cam.x * 0.85 + u * hx * 3) * WU, (cam.y * 0.85 - hy * 0.2 + Math.sin(t * 0.05 + i) * hy * 0.2) * WU)
        .setScale((big * 2 * WU) / BEAM.px, (big * 2.6 * WU) / BEAM.px).setRotation(0.35 + i * 0.1).setAlpha(0.22 * Math.sin((u + 0.5) * Math.PI));
    });
  }

  /** The frozen rim: crystal clusters round the drop's edge, pointing in; moved out as the drop grows. */
  private placeFrieze(R: number): void {
    if (!this.frieze) {
      this.frieze = Array.from({ length: FRIEZE_N }, (_, i) => {
        const im = this.scene.add.image(0, 0, FRIEZE_KEYS[i % 3]!).setOrigin(0.5, 1).setAlpha(0.95);
        this.layers.ground.add(im);
        return im;
      });
    }
    if (R === this.friezeR) return;
    this.friezeR = R;
    this.frieze.forEach((im, i) => {
      const a = (i / FRIEZE_N) * Math.PI * 2 + Math.sin(i * 2.3) * 0.02;
      const k = 0.65 + 0.35 * Math.abs(Math.sin(i * 1.7));
      im.setPosition(Math.cos(a) * R * 1.02 * WU, Math.sin(a) * R * 1.02 * WU).setRotation(a - Math.PI / 2).setScale((R * 0.085 * k * WU) / FRIEZE.w);
    });
  }

  private drawShafts(list: readonly ShaftView[], t: number): void {
    for (const s of list) {
      let o = this.shafts.get(s.id);
      if (!o) {
        const pool = this.scene.add.image(0, 0, POOL_KEY);
        const rays = [this.scene.add.image(0, 0, BEAM_KEY)];
        // the pool sits with the rays over the cells (the night's lamp, added under them, squares off a soft image below it)
        this.layers.air.add([pool, ...rays]);
        o = { pool, rays };
        this.shafts.set(s.id, o);
      }
      const k = s.strength;
      const breathe = 0.9 + 0.1 * Math.sin(t * 0.9 + s.id);
      o.pool.setPosition(s.x * WU, s.y * WU).setScale((s.r * 2.3 * WU) / BEAM.px).setAlpha(0.6 * k * breathe).setVisible(k > 0.01);
      o.rays.forEach((r, i) => {
        // two ray sheets slide across each other: light through moving ice
        const drift = Math.sin(t * (0.21 + i * 0.07) + s.id * 1.3 + i * 2) * s.r * 0.12;
        r.setPosition((s.x + drift) * WU, (s.y - drift * 0.6) * WU).setRotation(i * 0.22 + Math.sin(t * 0.13 + i) * 0.05)
          .setScale(((s.r * 2.1) * WU) / BEAM.px).setAlpha(0.5 * k * breathe).setVisible(k > 0.01);
      });
      // the shaft's warm rim, a faint pen circle so its edge (where the cold starts) can be judged
      if (k > 0.05) {
        this.g.lineStyle(Math.max(2, s.r * WU * 0.012), 0xb87a3c, 0.22 * k);
        this.g.strokeCircle(s.x * WU, s.y * WU, s.r * WU);
      }
    }
    this.prune(this.shafts, list, (o) => [o.pool, ...o.rays].forEach((im) => im.destroy()));
  }

  private drawIce(list: readonly IceView[], t: number): void {
    for (const c of list) {
      let o = this.ice.get(c.id);
      if (!o) {
        const tip = this.scene.add.image(0, 0, CRYSTAL_TIP_KEY).setOrigin(0, 0.5);
        this.layers.rocks.add(tip);
        o = { lengths: [], tip, spurs: [] };
        this.ice.set(c.id, o);
      }
      this.ghost(c, t);
      const pts = c.points;
      const dia = c.r * 2 * WU;
      const sy = dia / CRYSTAL.dia;
      let used = 0;
      let spurs = 0;
      let along = 0;
      const tipLen = Math.min(c.r * 2.4, polyLength(pts));
      // lay lengths along the polyline, leaving room for the tip at the end
      const total = polyLength(pts);
      const body = Math.max(0, total - tipLen);
      for (let i = 1; i < pts.length; i++) {
        const a = pts[i - 1]!;
        const b = pts[i]!;
        const l = Math.hypot(b.x - a.x, b.y - a.y);
        if (l < 1e-6) continue;
        const ux = (b.x - a.x) / l;
        const uy = (b.y - a.y) / l;
        const l0 = Math.max(0, Math.min(l, body - along));
        if (l0 > 0.01) {
          const im = o.lengths[used] ?? this.newImage(o.lengths, CRYSTAL_KEY);
          const ext = c.r * 0.4;
          im.setVisible(true).setPosition((a.x + ux * l0 * 0.5) * WU, (a.y + uy * l0 * 0.5) * WU).setRotation(Math.atan2(uy, ux))
            .setScale(((l0 + ext) * WU) / CRYSTAL.len, sy);
          used += 1;
          // spurs every few diameters along the grown body, alternate sides, swept forwards
          for (let d = Math.ceil(along / (c.r * 2 * SPUR_EVERY)) * c.r * 2 * SPUR_EVERY; d < along + l0; d += c.r * 2 * SPUR_EVERY) {
            if (d < c.r * 2) continue;
            const side = spurs % 2 ? 1 : -1;
            const px = a.x + ux * (d - along);
            const py = a.y + uy * (d - along);
            const sp = o.spurs[spurs] ?? this.newImage(o.spurs, SPUR_KEY, 0);
            sp.setVisible(true).setOrigin(0, 0.5).setPosition(px * WU, py * WU).setRotation(Math.atan2(uy, ux) + side * 1.05)
              .setScale((c.r * 1.9 * WU) / 96, (c.r * 0.9 * WU) / 40);
            spurs += 1;
          }
        }
        along += l;
      }
      for (let i = used; i < o.lengths.length; i++) o.lengths[i]!.setVisible(false);
      for (let i = spurs; i < o.spurs.length; i++) o.spurs[i]!.setVisible(false);
      // the tip: the last tipLen of the grown polyline, pointing along its last segment
      const end = pts[pts.length - 1];
      const prev = pts.length > 1 ? pts[pts.length - 2] : undefined;
      if (end && prev && total > 0.01) {
        const l = Math.hypot(end.x - prev.x, end.y - prev.y) || 1;
        const ux = (end.x - prev.x) / l;
        const uy = (end.y - prev.y) / l;
        const shimmer = c.grown < 1 ? 0.85 + 0.15 * Math.sin(t * 6 + c.id) : 1;
        o.tip.setVisible(true).setPosition((end.x - ux * tipLen) * WU, (end.y - uy * tipLen) * WU).setRotation(Math.atan2(uy, ux))
          .setScale((tipLen * WU) / CRYSTAL.tip, sy).setAlpha(shimmer);
      } else o.tip.setVisible(false);
    }
    this.prune(this.ice, list, (o) => [...o.lengths, ...o.spurs, o.tip].forEach((im) => im.destroy()));
  }

  /** Where the crystal will grow: a dotted ink line along the rest of `full`, beyond the grown tip. */
  private ghost(c: IceView, t: number): void {
    if (c.grown >= 0.999 || c.full.length < 2) return;
    const grownLen = polyLength(c.points);
    const step = c.r * 0.9;
    const pulse = 0.35 + 0.15 * Math.sin(t * 3 + c.id);
    let along = 0;
    for (let i = 1; i < c.full.length; i++) {
      const a = c.full[i - 1]!;
      const b = c.full[i]!;
      const l = Math.hypot(b.x - a.x, b.y - a.y);
      if (l < 1e-6) continue;
      for (let d = Math.ceil(Math.max(along, grownLen + step) / step) * step; d < along + l; d += step) {
        const u = (d - along) / l;
        this.g.fillStyle(0x6f93ad, pulse);
        this.g.fillCircle((a.x + (b.x - a.x) * u) * WU, (a.y + (b.y - a.y) * u) * WU, c.r * WU * 0.22);
      }
      along += l;
    }
    // the end of its path: a small ink tick across the line
    const e = c.full[c.full.length - 1]!;
    this.g.lineStyle(Math.max(2, c.r * WU * 0.12), INK, pulse);
    this.g.strokeCircle(e.x * WU, e.y * WU, c.r * WU * 0.45);
  }

  private newImage(pool: Phaser.GameObjects.Image[], key: string, at = -1): Phaser.GameObjects.Image {
    const im = this.scene.add.image(0, 0, key);
    if (at >= 0) this.layers.rocks.addAt(im, at);
    else this.layers.rocks.add(im);
    pool.push(im);
    return im;
  }

  /** Frost breath: out in the cold, cells on screen puff a little pale cloud from the mouth now and then. */
  private breath(view: SimView, t: number, dt: number, cam: DecorCam): void {
    const cold = view.cold ?? null;
    if (this.puffs.length === 0 && cold) {
      this.puffs = Array.from({ length: PUFFS }, () => {
        const im = this.scene.add.image(0, 0, PUFF_KEY).setVisible(false).setTint(0xe4f1fb);
        this.layers.air.add(im);
        return { im, x: 0, y: 0, vx: 0, vy: 0, life: 0, size: 1 };
      });
    }
    if (cold && t >= this.nextPuff) {
      this.nextPuff = t + 0.35;
      const hx = cam.cssW / 2 / cam.zoom;
      const hy = cam.cssH / 2 / cam.zoom;
      const onScreen = (c: CellView): boolean => Math.abs(c.x - cam.x) < hx && Math.abs(c.y - cam.y) < hy && c.focus !== 'below';
      const p = view.player;
      const candidates = [p, ...view.cells].filter((c) => onScreen(c) && !inShaft(view, c.x, c.y) && (c.id !== 0 || !cold.warm));
      // the player breathes about once a second, the others share the rest
      const who = Math.floor(t / 0.35) % 3 === 0 && candidates.includes(p) ? p : candidates[Math.floor(Math.random() * candidates.length)];
      if (who) this.emit(who);
    }
    for (const f of this.puffs) {
      if (f.life <= 0) continue;
      f.life -= dt;
      f.x += f.vx * dt;
      f.y += f.vy * dt;
      const u = 1 - Math.max(0, f.life) / 1.3;
      f.im.setVisible(f.life > 0).setPosition(f.x * WU, f.y * WU).setScale((f.size * (0.5 + u) * WU) / 128).setAlpha(0.7 * Math.sin(Math.min(1, u * 1.2) * Math.PI));
    }
  }

  private emit(c: CellView): void {
    const f = this.puffs.find((x) => x.life <= 0);
    if (!f) return;
    const mx = c.x + Math.cos(c.angle) * c.r * 1.05;
    const my = c.y + Math.sin(c.angle) * c.r * 1.05;
    Object.assign(f, { x: mx, y: my, vx: Math.cos(c.angle) * c.r * 0.6, vy: Math.sin(c.angle) * c.r * 0.6 - c.r * 0.25, life: 1.3, size: c.r * 0.9 });
    f.im.setRotation(Math.random() * 6);
  }

  private prune<T>(map: Map<number, T>, list: readonly { readonly id: number }[], kill: (o: T) => void): void {
    if (map.size === list.length && list.every((x) => map.has(x.id))) return;
    const ids = new Set(list.map((x) => x.id));
    for (const [id, o] of map) if (!ids.has(id)) {
      kill(o);
      map.delete(id);
    }
  }

  destroy(): void {
    this.frieze?.forEach((im) => im.destroy());
    this.sun?.forEach((im) => im.destroy());
    this.puffs.forEach((p) => p.im.destroy());
  }
}

export function polyLength(pts: readonly { x: number; y: number }[]): number {
  let l = 0;
  for (let i = 1; i < pts.length; i++) l += Math.hypot(pts[i]!.x - pts[i - 1]!.x, pts[i]!.y - pts[i - 1]!.y);
  return l;
}
