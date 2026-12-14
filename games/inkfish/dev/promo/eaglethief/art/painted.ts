import eagleFish from './cut/eagle-fish.png?url';
import eaglePerch from './cut/eagle-perch.png?url';
import eagleReach from './cut/eagle-reach.png?url';
import fish from './cut/fish.png?url';
import ospreyCry from './cut/osprey-cry.png?url';
import ospreyFish from './cut/osprey-fish.png?url';

/**
 * The painted birds and the fish: cut-outs (art/cut.py) from two generated sheets (art/raw/duel-c.png and
 * poses-b.png, gpt-image-2.5-sunburst), pen-and-ink with watercolour washes like ../../foodchain/art/.
 *
 * - eagle-fish: a bald eagle flying right, wings up, a silver mullet gripped in its yellow talons (frame 1).
 * - osprey-cry: an osprey flying LEFT, wings flared, beak wide open (outraged), talons empty.
 * - osprey-fish: an osprey flying right, wings in a shallow V, a fish carried head-forward in both feet.
 * - eagle-reach: a bald eagle swooping right, talons thrown forward and open.
 * - eagle-perch: a bald eagle perched on a branch, chest out, facing right.
 * - fish: one silvery fish, curved, facing right.
 */

export type ArtKey = 'eagleFish' | 'ospreyCry' | 'ospreyFish' | 'eagleReach' | 'eaglePerch' | 'fish';
export type PaintedArt = Readonly<Record<ArtKey, HTMLImageElement>>;

const URLS: Readonly<Record<ArtKey, string>> = { eagleFish, ospreyCry, ospreyFish, eagleReach, eaglePerch, fish };

/**
 * Spots on each cut-out (px of the cut-out), measured from the PNGs: `c` the body's middle (what a pose places),
 * and points the story aims at.
 */
export const SPOTS = {
  eagleFish: { c: { x: 290, y: 430 }, head: { x: 470, y: 385 }, fish: { x: 225, y: 590 } },
  ospreyCry: { c: { x: 200, y: 380 }, head: { x: 55, y: 360 }, feet: { x: 100, y: 490 } },
  ospreyFish: { c: { x: 220, y: 190 }, head: { x: 340, y: 195 }, fish: { x: 200, y: 285 } },
  eagleReach: { c: { x: 270, y: 200 }, head: { x: 390, y: 190 }, talons: { x: 420, y: 285 } },
  eaglePerch: { c: { x: 140, y: 200 }, head: { x: 175, y: 30 }, chest: { x: 165, y: 130 } },
  fish: { c: { x: 210, y: 108 } },
} as const;

async function loadImage(src: string): Promise<HTMLImageElement> {
  const img = new Image();
  img.src = src;
  await img.decode();
  return img;
}

export async function loadPainted(): Promise<PaintedArt> {
  const keys = Object.keys(URLS) as ArtKey[];
  const imgs = await Promise.all(keys.map((k) => loadImage(URLS[k])));
  return Object.fromEntries(keys.map((k, i) => [k, imgs[i]!])) as Record<ArtKey, HTMLImageElement>;
}

export interface Placed {
  /** Screen point where the cut-out's centre spot lands. */
  readonly x: number;
  readonly y: number;
  /** Screen px per cut-out px. */
  readonly k: number;
  /** Radians, about the centre spot. */
  readonly a?: number;
  /** Mirrored left-right (about the centre spot). */
  readonly flip?: boolean;
  readonly alpha?: number;
  /** A vertical squash for a wingbeat feel: 1 = none. */
  readonly sy?: number;
}

/** Draws a cut-out with its centre spot at (x, y). */
export function drawPainted(ctx: CanvasRenderingContext2D, art: PaintedArt, key: ArtKey, p: Placed): void {
  const img = art[key];
  const c = SPOTS[key].c;
  const alpha = p.alpha ?? 1;
  if (alpha <= 0.002) return;
  ctx.save();
  ctx.globalAlpha *= alpha;
  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = 'high';
  ctx.translate(p.x, p.y);
  if (p.a) ctx.rotate(p.a);
  ctx.scale(p.k * (p.flip ? -1 : 1), p.k * (p.sy ?? 1));
  ctx.drawImage(img, -c.x, -c.y);
  ctx.restore();
}

/** A cut-out spot to the screen, for a placement. */
export function spotOnScreen(key: ArtKey, p: Placed, spot: { readonly x: number; readonly y: number }): { x: number; y: number } {
  const c = SPOTS[key].c;
  const dx = (spot.x - c.x) * p.k * (p.flip ? -1 : 1);
  const dy = (spot.y - c.y) * p.k * (p.sy ?? 1);
  const a = p.a ?? 0;
  return { x: p.x + dx * Math.cos(a) - dy * Math.sin(a), y: p.y + dx * Math.sin(a) + dy * Math.cos(a) };
}
