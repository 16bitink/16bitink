import Phaser from 'phaser';
import { MARKER, MARKER_TICK_KEY, markerKey, MOTE_KEY, MOTE_PX, ROCK, ROCK_SHADOW_KEY, rockKey } from '../art/ch2/ch2Art';
import { COLUMN_KEY, SHIMMER_KEY, VENT, VENT_KEY } from '../art/ch3/ch3Art';
import { ICEBALL, ICEBALL_SHINE_KEY, iceBallKey } from '../art/ch4/ch4Art';
import { FX_KEYS, FX_PX } from '../art/world/fxArt';
import { LIGHT_KEYS, lightScale } from '../art/world/lightArt';
import { UNIT_PX } from '../art/palette';
import type { HazardView, LaneView, MarkerView, RockView, SimView } from '../sim/types';
import { GLOW_KEY, glowScale } from './goalPointer';

/**
 * The paid chapters' scenery in the play scene (world px, WU per world unit):
 * sand grains (pen-drawn boulders on soft shadows), vent plumes (a crusted
 * mouth, a warm glow that breathes calm → flickers on warn → blazes on
 * burst, rising heat shimmer), bubble columns (a pale band and pooled
 * bubbles running a → b, brighter once ridden), shell markers (numbered,
 * the next one bobbing in a dashed ring, ticked when reached) and the
 * tide's drift lines (a pool of pen strokes carried by the flow round the
 * camera). Everything is pooled and only moved per frame.
 */
const WU = UNIT_PX;
const flicker0 = (t: number): number => 0.5 + 0.5 * Math.sin(t * 30);
const MOTES = 80;
const BOIL_FPS = 8;
const INK = 0x1b1a1f;

export interface DecorLayers {
  /** Under food: shadows, vent mouths, column bands, markers. */
  readonly ground: Phaser.GameObjects.Container;
  /** Between food and cells: the grains. */
  readonly rocks: Phaser.GameObjects.Container;
  /** Over cells: heat glow and shimmer, bubbles, drift lines. */
  readonly air: Phaser.GameObjects.Container;
}

export interface DecorCam {
  readonly x: number;
  readonly y: number;
  /** CSS px per world unit. */
  readonly zoom: number;
  readonly cssW: number;
  readonly cssH: number;
}

interface RockObj { shadow: Phaser.GameObjects.Image; rock: Phaser.GameObjects.Image; shine?: Phaser.GameObjects.Image }
interface VentObj { mouths: Phaser.GameObjects.Image[]; glows: Phaser.GameObjects.Image[]; shimmer: Phaser.GameObjects.Image[]; anchors: { x: number; y: number }[] }
interface Bubble { u: number; l: number; s: number; k: number }
interface LaneObj { band: Phaser.GameObjects.Image; bubbles: Phaser.GameObjects.Image[]; state: Bubble[] }
interface MarkerObj { shell: Phaser.GameObjects.Image; tick: Phaser.GameObjects.Image; glow: Phaser.GameObjects.Image }
interface Mote { x: number; y: number; k: number; im: Phaser.GameObjects.Image }

export class WorldDecor {
  private readonly rocks = new Map<number, RockObj>();
  private readonly vents = new Map<number, VentObj>();
  private readonly lanes = new Map<number, LaneObj>();
  private readonly markers = new Map<number, MarkerObj>();
  private motes: Mote[] = [];
  private motesOn = false;
  private readonly g: Phaser.GameObjects.Graphics;

  constructor(private readonly scene: Phaser.Scene, private readonly layers: DecorLayers) {
    this.g = scene.add.graphics();
    layers.ground.add(this.g);
  }

  update(view: SimView, t: number, dt: number, cam: DecorCam): void {
    this.g.clear();
    const boil = Math.floor(t * BOIL_FPS) % 3;
    this.drawRocks(view.rocks ?? [], boil);
    this.drawVents(view.hazards ?? [], t);
    this.drawLanes(view.lanes ?? [], dt, view.player.r);
    this.drawMarkers(view.markers ?? [], t);
    this.drawMotes(view, dt, cam);
  }

  private drawRocks(list: readonly RockView[], boil: number): void {
    for (const r of list) {
      let o = this.rocks.get(r.id);
      if (!o) {
        const shadow = this.scene.add.image(0, 0, ROCK_SHADOW_KEY);
        const rock = this.scene.add.image(0, 0, rockKey(r.kind, r.id, 0)).setRotation((r.id * 1.7) % (Math.PI * 2));
        this.layers.ground.add(shadow);
        this.layers.rocks.add(rock);
        o = { shadow, rock };
        if (r.kind === 'ice') {
          o.shine = this.scene.add.image(0, 0, ICEBALL_SHINE_KEY);
          this.layers.rocks.add(o.shine);
        }
        this.rocks.set(r.id, o);
      }
      if (r.kind === 'ice') {
        // an ice bubble: a glass sphere whose trapped air turns as it rolls, under a shine that stays put
        const k = (r.r * WU) / ICEBALL.r;
        o.shadow.setPosition((r.x + r.r * 0.1) * WU, (r.y + r.r * 0.18) * WU).setScale(((r.r * WU) / ROCK.r) * 1.1).setAlpha(0.7);
        o.rock.setPosition(r.x * WU, r.y * WU).setScale(k).setTexture(iceBallKey(boil + r.id)).setRotation((r.id * 1.7) % (Math.PI * 2) + (r.spin ?? 0));
        o.shine?.setPosition(r.x * WU, r.y * WU).setScale(k);
        continue;
      }
      const s = (r.r * WU) / ROCK.r;
      o.shadow.setPosition((r.x + r.r * 0.14) * WU, (r.y + r.r * 0.22) * WU).setScale(s * 1.18);
      o.rock.setPosition(r.x * WU, r.y * WU).setScale(s).setTexture(rockKey(r.kind, r.id, (boil + r.id) % 3));
    }
    this.prune(this.rocks, list, (o) => {
      o.shadow.destroy();
      o.rock.destroy();
      o.shine?.destroy();
    });
  }

  /** Vent anchors: the zone's centre, or points every ~r along a polyline zone. */
  private anchorsOf(h: HazardView): { x: number; y: number }[] {
    if (!h.points || h.points.length < 2) return [{ x: h.x, y: h.y }];
    const out: { x: number; y: number }[] = [];
    for (let i = 1; i < h.points.length; i++) {
      const a = h.points[i - 1]!;
      const b = h.points[i]!;
      const n = Math.max(1, Math.round(Math.hypot(b.x - a.x, b.y - a.y) / (h.r * 1.2)));
      for (let k = i === 1 ? 0 : 1; k <= n; k++) out.push({ x: a.x + ((b.x - a.x) * k) / n, y: a.y + ((b.y - a.y) * k) / n });
    }
    return out;
  }

  private drawVents(list: readonly HazardView[], t: number): void {
    for (const h of list) {
      let o = this.vents.get(h.id);
      if (!o) {
        const anchors = this.anchorsOf(h);
        const mouths = anchors.map((_, i) => this.scene.add.image(0, 0, VENT_KEY).setRotation(i * 1.3 + h.id));
        const glows = anchors.map(() => this.scene.add.image(0, 0, LIGHT_KEYS.heat));
        const shimmer = anchors.flatMap(() => [0, 1, 2].map(() => this.scene.add.image(0, 0, SHIMMER_KEY).setOrigin(0.5, 1)));
        this.layers.ground.add([...glows, ...mouths]);
        this.layers.air.add(shimmer);
        o = { mouths, glows, shimmer, anchors };
        this.vents.set(h.id, o);
      }
      const warn = h.phase === 'warn';
      const burst = h.phase === 'burst';
      const cold = h.kind === 'cold';
      // the zone that hurts: a faint dashed madder rim (the blast's reach while it bursts)
      const rim = h.r * (burst ? 1 + 0.8 * Math.min(1, h.t * 3) : 1);
      for (const a of o.anchors.length > 1 ? [] : o.anchors) this.dashed(a.x, a.y, rim, t * (warn ? 1.6 : 0.3), cold ? 0x456793 : 0x9a4430, burst ? 0.7 : warn ? 0.4 + 0.3 * flicker0(t) : 0.3);
      o.anchors.forEach((a, i) => {
        const jig = warn ? Math.sin(t * 70 + i) * h.r * 0.04 * h.t : 0;
        const mouthR = h.r * (o.anchors.length > 1 ? 0.32 : 0.46);
        o.mouths[i]!.setPosition((a.x + jig) * WU, a.y * WU).setScale((mouthR * WU) / VENT.r).setVisible(!cold);
        const breathe = 0.5 + 0.5 * Math.sin(t * 1.6 + h.id + i);
        const flicker = warn ? 0.5 + 0.5 * Math.sin(t * 30 + i * 2) : 0;
        const reach = burst ? 1.4 + 1.2 * Math.sin(Math.min(1, h.t) * Math.PI) : warn ? 1.15 + 0.35 * h.t : 1.1;
        const alpha = burst ? 1 : warn ? 0.6 + 0.3 * flicker * h.t : 0.45 + 0.35 * h.heat + 0.1 * breathe;
        o.glows[i]!.setPosition(a.x * WU, a.y * WU).setScale(lightScale(h.r * reach * WU)).setAlpha(alpha).setTint(cold ? 0x6fb0ff : burst ? 0xffd080 : 0xffffff);
        for (let k = 0; k < 3; k++) {
          const u = (t * (burst ? 1.4 : 0.55) + k / 3 + i * 0.29) % 1;
          o.shimmer[i * 3 + k]!.setPosition((a.x + (k - 1) * h.r * 0.32 + Math.sin(t * 2 + k) * h.r * 0.05) * WU, (a.y + h.r * 0.2 - u * h.r * 1.1) * WU)
            .setScale((h.r * WU * 0.5) / 72, (h.r * WU * (0.7 + 0.6 * u)) / 200)
            .setAlpha(Math.sin(u * Math.PI) * (burst ? 0.95 : 0.25 + 0.5 * h.heat))
            .setVisible(!cold);
        }
      });
    }
    this.prune(this.vents, list, (o) => [...o.mouths, ...o.glows, ...o.shimmer].forEach((im) => im.destroy()));
  }

  private dashed(x: number, y: number, r: number, spin: number, color: number, alpha: number): void {
    const n = 30;
    this.g.lineStyle(Math.max(2, r * WU * 0.03), color, alpha);
    for (let i = 0; i < n; i++) {
      const a0 = (i / n) * Math.PI * 2 + spin;
      this.g.beginPath();
      this.g.arc(x * WU, y * WU, r * WU, a0, a0 + ((Math.PI * 2) / n) * 0.55);
      this.g.strokePath();
    }
  }

  private drawLanes(list: readonly LaneView[], dt: number, playerR: number): void {
    for (const l of list) {
      const len = Math.hypot(l.b.x - l.a.x, l.b.y - l.a.y) || 1;
      let o = this.lanes.get(l.id);
      if (!o) {
        const n = Math.max(10, Math.min(30, Math.round((len / l.r) * 2.2)));
        const band = this.scene.add.image(0, 0, COLUMN_KEY);
        const bubbles = Array.from({ length: n }, () => this.scene.add.image(0, 0, FX_KEYS.bubble));
        const state = Array.from({ length: n }, (_, i) => ({ u: (i + Math.random() * 0.8) / n, l: Math.random() * 2 - 1, s: 0.5 + Math.random() * 0.7, k: 0.75 + Math.random() * 0.5 }));
        this.layers.ground.add(band);
        this.layers.air.add(bubbles);
        o = { band, bubbles, state };
        this.lanes.set(l.id, o);
      }
      const ux = (l.b.x - l.a.x) / len;
      const uy = (l.b.y - l.a.y) / len;
      o.band.setPosition(((l.a.x + l.b.x) / 2) * WU, ((l.a.y + l.b.y) / 2) * WU).setRotation(Math.atan2(uy, ux))
        .setDisplaySize(len * WU, l.r * 2 * WU).setAlpha(l.ridden ? 0.55 : 0.38);
      const speed = l.speed > 0 ? l.speed : playerR * 6;
      o.state.forEach((b, i) => {
        b.u += ((speed * b.k) / len) * dt;
        if (b.u >= 1) {
          b.u -= 1;
          b.l = Math.random() * 2 - 1;
        }
        const side = b.l * l.r * 0.78 * Math.sqrt(1 - b.u * 0.2);
        const x = l.a.x + (l.b.x - l.a.x) * b.u - uy * side;
        const y = l.a.y + (l.b.y - l.a.y) * b.u + ux * side;
        // bubbles grow a little as they rise
        const r = l.r * 0.16 * b.s * (0.8 + 0.4 * b.u);
        o.bubbles[i]!.setPosition(x * WU, y * WU).setScale((r * WU) / (FX_PX * 0.31))
          .setAlpha(Math.min(1, b.u * 8, (1 - b.u) * 6) * (l.ridden ? 0.95 : 0.75));
      });
      // a chevron at the top end: which way the column carries
      const tx = l.b.x * WU;
      const ty = l.b.y * WU;
      const s = l.r * WU * 0.45;
      const ang = Math.atan2(uy, ux);
      this.g.lineStyle(Math.max(2, s * 0.14), INK, 0.45);
      this.g.beginPath();
      this.g.moveTo(tx - Math.cos(ang - 0.6) * s, ty - Math.sin(ang - 0.6) * s);
      this.g.lineTo(tx, ty);
      this.g.lineTo(tx - Math.cos(ang + 0.6) * s, ty - Math.sin(ang + 0.6) * s);
      this.g.strokePath();
    }
    this.prune(this.lanes, list, (o) => {
      o.band.destroy();
      o.bubbles.forEach((b) => b.destroy());
    });
  }

  private drawMarkers(list: readonly MarkerView[], t: number): void {
    for (const m of list) {
      let o = this.markers.get(m.id);
      if (!o) {
        const glow = this.scene.add.image(0, 0, GLOW_KEY);
        const shell = this.scene.add.image(0, 0, markerKey(m.index + 1));
        const tick = this.scene.add.image(0, 0, MARKER_TICK_KEY);
        this.layers.ground.add([glow, shell, tick]);
        o = { shell, tick, glow };
        this.markers.set(m.id, o);
      }
      const next = m.state === 'next';
      const done = m.state === 'done';
      const shellR = Math.min(m.r * 0.62, m.r);
      const bob = next ? Math.sin(t * 3 + m.id) * 0.06 : 0;
      o.shell.setPosition(m.x * WU, (m.y - bob * m.r) * WU).setScale(((shellR * WU) / MARKER.r) * (1 + bob)).setAlpha(done ? 0.55 : next ? 1 : 0.7)
        .setTint(done ? 0xcfc6b0 : 0xffffff);
      o.tick.setVisible(done).setPosition((m.x + shellR * 0.55) * WU, (m.y - shellR * 0.45) * WU).setScale((shellR * WU * 0.8) / 96);
      o.glow.setVisible(next).setPosition(m.x * WU, m.y * WU).setScale(glowScale(m.r * WU * 0.9)).setAlpha(0.6 + 0.3 * Math.sin(t * 3));
      if (next) {
        // the dashed ring: the place to reach, slowly turning
        const n = 26;
        this.g.lineStyle(Math.max(2, m.r * WU * 0.035), INK, 0.55);
        for (let i = 0; i < n; i += 1) {
          const a0 = (i / n) * Math.PI * 2 + t * 0.4;
          const a1 = a0 + (Math.PI * 2) / n * 0.55;
          this.g.beginPath();
          this.g.arc(m.x * WU, m.y * WU, m.r * WU, a0, a1);
          this.g.strokePath();
        }
      }
    }
    this.prune(this.markers, list, (o) => {
      o.shell.destroy();
      o.tick.destroy();
      o.glow.destroy();
    });
  }

  /** Drift lines carried by the current round the camera; hidden when there is none. */
  private drawMotes(view: SimView, dt: number, cam: DecorCam): void {
    const cur = view.current ?? null;
    if (!cur) {
      if (this.motesOn) for (const m of this.motes) m.im.setVisible(false);
      this.motesOn = false;
      return;
    }
    const hx = cam.cssW / 2 / cam.zoom;
    const hy = cam.cssH / 2 / cam.zoom;
    const margin = Math.max(hx, hy) * 0.15;
    if (this.motes.length === 0) {
      this.motes = Array.from({ length: MOTES }, () => {
        const im = this.scene.add.image(0, 0, MOTE_KEY).setOrigin(1, 0.5);
        this.layers.air.add(im);
        return { x: cam.x + (Math.random() * 2 - 1) * (hx + margin), y: cam.y + (Math.random() * 2 - 1) * (hy + margin), k: 0.6 + Math.random() * 0.8, im };
      });
    }
    this.motesOn = true;
    const mag = Math.hypot(cur.x, cur.y);
    const ang = Math.atan2(cur.y, cur.x);
    const strength = Math.min(1, Math.abs(cur.strength));
    const css = 20 / cam.zoom; // a stroke ~20 CSS px long at full flow
    const w = 2 * (hx + margin);
    const h = 2 * (hy + margin);
    const dropR = view.drop.r;
    for (const m of this.motes) {
      m.x += cur.x * m.k * dt + Math.sin(m.y * 0.05 + m.k * 9) * 0.6 * dt;
      m.y += cur.y * m.k * dt + Math.cos(m.x * 0.05 + m.k * 7) * 0.6 * dt;
      if (m.x < cam.x - hx - margin) m.x += w;
      else if (m.x > cam.x + hx + margin) m.x -= w;
      if (m.y < cam.y - hy - margin) m.y += h;
      else if (m.y > cam.y + hy + margin) m.y -= h;
      const inside = Math.hypot(m.x, m.y) < dropR * 0.98;
      const len = css * m.k * (0.35 + 0.9 * strength);
      m.im.setVisible(inside && mag > 0.01).setPosition(m.x * WU, m.y * WU).setRotation(ang)
        .setScale((len * WU) / MOTE_PX, ((css * 0.32) * WU) / 20).setAlpha((0.1 + 0.35 * strength) * (0.6 + 0.4 * m.k));
    }
  }

  private prune<T>(map: Map<number, T>, list: readonly { readonly id: number }[], kill: (o: T) => void): void {
    if (map.size === list.length && list.every((x) => map.has(x.id))) return;
    const ids = new Set(list.map((x) => x.id));
    for (const [id, o] of map) if (!ids.has(id)) {
      kill(o);
      map.delete(id);
    }
  }
}
