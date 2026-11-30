import { drawOpenSpot, LEAF, openSpot } from './bossOpen';
import type Phaser from 'phaser';
import { FOOD_SIZE, ringKey } from '../art/foodArt';
import { UNIT_PX } from '../art/palette';
import { ensureTexture } from '../art/textures';
import type { SimView } from '../app/contract';
import { drawCell } from '../art/compose';
import { SPECIES } from '../design/species';

/**
 * Gene rings must never get lost. A carrier cell glows softly (a warm halo
 * under it, so it reads as treasure), and when the nearest ring is off the
 * screen an ink arrow sits at the screen edge pointing to it, with a small
 * ring in its crook. The edge margins keep it inside the play view, clear
 * of the laptop's corner buttons (the phone's HUD columns and stick are
 * outside the stage already).
 */
export const GLOW_KEY = 'fx-ring-glow';
const GLOW_PX = 128;
const INK = 0x1b1a1f;
/** Edge margin in CSS px; on laptops the bottom one clears the corner part buttons (phones keep them in the side column). */
const MARGIN = 40;
const LAPTOP_BOTTOM = 124;
/** Phones float the HUD over the water's sides (card + stick left, buttons right): the arrows stay inside them, CSS px. */
const PHONE_LEFT = 170;
const PHONE_RIGHT = 96;
const ARROW_CSS = 22;

/** A soft gold halo (radial wash, no outline), baked once. */
export function ensureGlow(scene: Phaser.Scene): void {
  ensureTexture(scene, GLOW_KEY, () => {
    const c = document.createElement('canvas');
    c.width = c.height = GLOW_PX;
    const ctx = c.getContext('2d', { willReadFrequently: true })!;
    const g = ctx.createRadialGradient(GLOW_PX / 2, GLOW_PX / 2, GLOW_PX * 0.12, GLOW_PX / 2, GLOW_PX / 2, GLOW_PX / 2);
    g.addColorStop(0, 'rgba(255, 226, 140, 0.75)');
    g.addColorStop(0.55, 'rgba(246, 214, 120, 0.32)');
    g.addColorStop(1, 'rgba(246, 214, 120, 0)');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, GLOW_PX, GLOW_PX);
    return c;
  });
}

/** Scale for the glow image so it spans `radiusPx` (world px) around a cell. */
export const glowScale = (radiusPx: number): number => (radiusPx * 2) / GLOW_PX;

export const ATTACK_GLOW_KEY = 'fx-attack-glow';

/**
 * The "you can attack it" aura round a mutation carrier: deep amber, strongest just outside the cell's
 * outline (drawn at ~2.2 cell radii, so the outline sits at 0.45), so it reads on the pale paper water.
 */
export function ensureAttackGlow(scene: Phaser.Scene): void {
  ensureTexture(scene, ATTACK_GLOW_KEY, () => {
    const c = document.createElement('canvas');
    c.width = c.height = GLOW_PX;
    const ctx = c.getContext('2d', { willReadFrequently: true })!;
    const g = ctx.createRadialGradient(GLOW_PX / 2, GLOW_PX / 2, 0, GLOW_PX / 2, GLOW_PX / 2, GLOW_PX / 2);
    g.addColorStop(0, 'rgba(255, 200, 70, 0.5)');
    g.addColorStop(0.44, 'rgba(244, 164, 28, 0.95)');
    g.addColorStop(0.62, 'rgba(248, 182, 52, 0.42)');
    g.addColorStop(1, 'rgba(248, 190, 70, 0)');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, GLOW_PX, GLOW_PX);
    return c;
  });
}

/** The nearest ring the player can take now: loose rings always, a carried one only when its cell is edible. */
export function nearestRing(view: SimView): { x: number; y: number } | null {
  const p = view.player;
  let best: { x: number; y: number } | null = null;
  let bestD = Infinity;
  const consider = (x: number, y: number): void => {
    const d = Math.hypot(x - p.x, y - p.y);
    if (d < bestD) {
      bestD = d;
      best = { x, y };
    }
  };
  for (const r of view.rings) consider(r.x, r.y);
  for (const c of view.cells) if (c.ring && c.edible && c.focus !== 'below') consider(c.x, c.y);
  return best;
}

export interface ScreenCam {
  /** World point (units) at the screen centre. */
  readonly x: number;
  readonly y: number;
  /** CSS px per world unit. */
  readonly zoom: number;
  readonly cssW: number;
  readonly cssH: number;
  /** Phone layout: the HUD sits in side columns outside the stage, so every edge gets the same margin. */
  readonly phone: boolean;
}

/**
 * Where the edge arrow goes for a target (world units), or null when the
 * target is on screen. Returns the arrow tip in world units and its angle.
 */
export function edgePoint(cam: ScreenCam, tx: number, ty: number): { x: number; y: number; angle: number } | null {
  const sx = (tx - cam.x) * cam.zoom;
  const sy = (ty - cam.y) * cam.zoom;
  const hw = cam.cssW / 2;
  const hh = cam.cssH / 2;
  if (sx > -hw && sx < hw && sy > -hh && sy < hh) return null;
  const angle = Math.atan2(sy, sx);
  // the inset box the arrow lives on, centred offsets in CSS px
  const m = Math.min(MARGIN, cam.cssW * 0.12, cam.cssH * 0.12);
  const left = -hw + (cam.phone ? Math.min(PHONE_LEFT, cam.cssW * 0.3) : m);
  const right = hw - (cam.phone ? Math.min(PHONE_RIGHT, cam.cssW * 0.2) : m);
  const top = -hh + m;
  const bottom = hh - (cam.phone ? m : Math.min(LAPTOP_BOTTOM, cam.cssH * 0.2));
  const dx = Math.cos(angle);
  const dy = Math.sin(angle);
  const kx = dx > 0 ? right / dx : dx < 0 ? left / dx : Infinity;
  const ky = dy > 0 ? bottom / dy : dy < 0 ? top / dy : Infinity;
  const k = Math.max(0, Math.min(kx, ky));
  return { x: cam.x + (dx * k) / cam.zoom, y: cam.y + (dy * k) / cam.zoom, angle };
}

const EUGLENA_KEY = 'fx-arrow-euglena';
const EUGLENA_PX = 96;

/** The nearest lost Euglena (chapter 4 escorts), or null. */
export function nearestLost(view: SimView): { x: number; y: number } | null {
  const p = view.player;
  let best: { x: number; y: number } | null = null;
  let bestD = Infinity;
  for (const c of view.cells) {
    if (c.species !== 'euglena' || c.act !== 'lost' || c.focus === 'below') continue;
    const d = Math.hypot(c.x - p.x, c.y - p.y);
    if (d < bestD) {
      bestD = d;
      best = { x: c.x, y: c.y };
    }
  }
  return best;
}

/** Draws (or hides) the edge arrows: to the nearest ring (a ring in its crook) and to a lost Euglena (a little Euglena). */
export class GoalPointer {
  private readonly g: Phaser.GameObjects.Graphics;
  private readonly icon: Phaser.GameObjects.Image;
  private readonly lostIcon: Phaser.GameObjects.Image;

  constructor(scene: Phaser.Scene, layer: Phaser.GameObjects.Container) {
    this.g = scene.add.graphics();
    this.icon = scene.add.image(0, 0, ringKey(0)).setVisible(false);
    ensureTexture(scene, EUGLENA_KEY, () => {
      const c = document.createElement('canvas');
      c.width = c.height = EUGLENA_PX;
      drawCell(c.getContext('2d', { willReadFrequently: true })!, SPECIES.euglena.design, { x: EUGLENA_PX / 2, y: EUGLENA_PX / 2, radius: EUGLENA_PX * 0.2, facing: -Math.PI / 4, time: 0.2 });
      return c;
    });
    this.lostIcon = scene.add.image(0, 0, EUGLENA_KEY).setVisible(false);
    layer.add([this.g, this.icon, this.lostIcon]);
  }

  update(view: SimView, cam: ScreenCam, t: number, frame: number): void {
    this.g.clear();
    this.bossOpen(view, cam, t);
    const lost = nearestLost(view);
    const lostAt = lost ? edgePoint(cam, lost.x, lost.y) : null;
    this.lostIcon.setVisible(lostAt !== null);
    if (lostAt) {
      const s = this.arrow(lostAt, cam, t + 1.3);
      const back = s * 1.3;
      this.lostIcon.setPosition(lostAt.x * UNIT_PX - Math.cos(lostAt.angle) * back, lostAt.y * UNIT_PX - Math.sin(lostAt.angle) * back).setScale((s * 1.5) / EUGLENA_PX);
    }
    const target = nearestRing(view);
    const at = target ? edgePoint(cam, target.x, target.y) : null;
    if (!at) {
      this.icon.setVisible(false);
      return;
    }
    const s = this.arrow(at, cam, t);
    const back = s * 1.25;
    this.icon.setVisible(true).setTexture(ringKey(frame))
      .setPosition(at.x * UNIT_PX - Math.cos(at.angle) * back, at.y * UNIT_PX - Math.sin(at.angle) * back)
      .setScale((s * 0.95) / (FOOD_SIZE.ring * UNIT_PX * 2));
  }

  /** The boss's open spot: the green ring on screen, a green edge arrow when it is off screen. */
  private bossOpen(view: SimView, cam: ScreenCam, t: number): void {
    const spot = openSpot(view.boss);
    if (!spot || !view.boss) return;
    const at = edgePoint(cam, spot.x, spot.y);
    if (!at) return drawOpenSpot(this.g, view.boss, spot, t);
    this.arrow(at, cam, t, LEAF);
  }

  /** The ink chevron at an edge point; returns its size (world px). */
  private arrow(at: { x: number; y: number; angle: number }, cam: ScreenCam, t: number, fill = 0xfffbf0): number {
    const k = UNIT_PX / cam.zoom; // world px per CSS px
    const bob = 1 + Math.sin(t * 4) * 0.06;
    const s = ARROW_CSS * k * bob;
    const x = at.x * UNIT_PX;
    const y = at.y * UNIT_PX;
    const a = at.angle;
    // a paper backing under the stroke so it reads on water and on glass alike
    for (const [w, col, alpha] of [[s * 0.42, fill === 0xfffbf0 ? 0xfffbf0 : INK, 0.85], [s * 0.2, fill === 0xfffbf0 ? INK : fill, 0.95]] as const) {
      this.g.lineStyle(w, col, alpha);
      this.g.beginPath();
      this.g.moveTo(x + Math.cos(a + 2.45) * s, y + Math.sin(a + 2.45) * s);
      this.g.lineTo(x, y);
      this.g.lineTo(x + Math.cos(a - 2.45) * s, y + Math.sin(a - 2.45) * s);
      this.g.strokePath();
    }
    return s;
  }
}
