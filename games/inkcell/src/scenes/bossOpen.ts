import type Phaser from 'phaser';
import { UNIT_PX } from '../art/palette';
import type { BossView } from '../sim/types';

/**
 * The "attack here, now" mark, one rule for every boss: while (and only
 * while) the boss can be damaged, a pulsing green ink ring sits on the exact
 * spot the sim takes damage on, with a small green chevron pointing at it
 * from outside. Nothing green when it cannot be hurt.
 */
const WU = UNIT_PX;
const INK = 0x1b1a1f;
/** A fresh leaf green; the ink outline keeps it readable on dark water. */
export const LEAF = 0x7be04a;

export interface OpenSpot { readonly x: number; readonly y: number; readonly r: number }

/** The circle the sim takes damage on right now, or null (nothing to bite/shock). */
export function openSpot(b: BossView | null): OpenSpot | null {
  if (!b || b.focus === 'below') return null;
  if (b.kind === 'mossy') return b.pose === 'slurping' ? { x: b.x, y: b.y, r: b.r } : null;
  return b.weak ?? null;
}

/** The hint for the first time a boss opens, or null. */
export function openHint(b: BossView | null): string | null {
  if (!openSpot(b)) return null;
  return b!.kind === 'mossy' ? 'Shock it now!' : 'Bite the green spot!';
}

/** Draws the ring and the pointing chevron (world px) when the spot is on screen. */
export function drawOpenSpot(g: Phaser.GameObjects.Graphics, b: BossView, spot: OpenSpot, t: number): void {
  const x = spot.x * WU;
  const y = spot.y * WU;
  const r = Math.max(spot.r * WU, 16);
  const pulse = 1 + 0.07 * Math.sin(t * 6);
  const w = Math.max(4, r * 0.12);
  // outer dashed ring, slowly turning, ink under green
  const dashes = 14;
  const R = r * 1.1 * pulse;
  for (const [lw, col, al] of [[w + 4, INK, 0.9], [w, LEAF, 1]] as const) {
    g.lineStyle(lw, col, al);
    for (let i = 0; i < dashes; i++) {
      const a0 = (i / dashes) * Math.PI * 2 + t * 0.6;
      g.beginPath();
      g.arc(x, y, R, a0, a0 + (Math.PI * 2 / dashes) * 0.62, false);
      g.strokePath();
    }
  }
  // inner thin solid ring, ink-outlined
  g.lineStyle(Math.max(3, w * 0.55) + 3, INK, 0.75);
  g.strokeCircle(x, y, r * 0.8);
  g.lineStyle(Math.max(2, w * 0.55), LEAF, 0.95);
  g.strokeCircle(x, y, r * 0.8);
  // the chevron from outside, away from the boss's middle (above when the spot is its middle)
  const away = Math.hypot(spot.x - b.x, spot.y - b.y) > b.r * 0.2 ? Math.atan2(spot.y - b.y, spot.x - b.x) : -Math.PI / 2;
  const s = Math.max(r * 0.55, 18);
  const d = R + w + s * (0.5 + 0.18 * Math.sin(t * 6));
  chevron(g, x + Math.cos(away) * d, y + Math.sin(away) * d, away + Math.PI, s);
}

/** A green ink chevron whose tip is at (x, y), pointing along `a`... drawn as a V behind the tip. */
function chevron(g: Phaser.GameObjects.Graphics, x: number, y: number, a: number, s: number): void {
  for (const [w, col, al] of [[Math.max(6, s * 0.5), INK, 0.9], [Math.max(3, s * 0.3), LEAF, 1]] as const) {
    g.lineStyle(w, col, al);
    g.beginPath();
    g.moveTo(x - Math.cos(a - 0.6) * s, y - Math.sin(a - 0.6) * s);
    g.lineTo(x, y);
    g.lineTo(x - Math.cos(a + 0.6) * s, y - Math.sin(a + 0.6) * s);
    g.strokePath();
  }
}
