import boatRow from './art/cut/boat-row.png?url';
import boatSail from './art/cut/boat-sail.png?url';
import book from './art/cut/book.png?url';
import journal from './art/cut/journal.png?url';
import mate from './art/cut/mate.png?url';
import melville from './art/cut/melville.png?url';
import ship from './art/cut/ship.png?url';
import whaleDive from './art/cut/whale-dive.png?url';
import whaleFront from './art/cut/whale-front.png?url';
import whaleRam from './art/cut/whale-ram.png?url';
import whaleSwim from './art/cut/whale-swim.png?url';
import wreck from './art/cut/wreck.png?url';

/**
 * The painted cut-outs (art/cut.py, from generated pen-and-ink-and-watercolour
 * sheets in art/raw/), and the points on them the short places by (cut-out px).
 */

const URLS = { boatRow, boatSail, book, journal, mate, melville, ship, whaleDive, whaleFront, whaleRam, whaleSwim, wreck } as const;
export type ArtKey = keyof typeof URLS;
export type Art = Readonly<Record<ArtKey, HTMLImageElement>>;

/** Anchor points (cut-out px). */
export const POINTS = {
  /** The ship's stem where it meets the waterline (the green copper starts at row 352). */
  shipStem: { x: 140, y: 352 },
  shipWaterRow: 352,
  /** The ram pose: the middle of the flat front of the head; the eye. */
  ramHead: { x: 578, y: 70 },
  ramEye: { x: 434, y: 131 },
  /** The wreck's smashed bow (the dark hole), and its waterline at the hull's middle. */
  wreckHole: { x: 100, y: 285 },
  wreckMid: { x: 300, y: 370 },
  /** The boats' waterline (the hull's lowest strake). */
  boatRowWater: 128,
  boatSailWater: 222,
  /** The front-on whale: the waterline across its jaw. */
  frontWater: 262,
} as const;

async function loadImage(src: string): Promise<HTMLImageElement> {
  const img = new Image();
  img.src = src;
  await img.decode();
  return img;
}

export async function loadArt(): Promise<Art> {
  const keys = Object.keys(URLS) as ArtKey[];
  const imgs = await Promise.all(keys.map((k) => loadImage(URLS[k])));
  return Object.fromEntries(keys.map((k, i) => [k, imgs[i]!])) as Record<ArtKey, HTMLImageElement>;
}

export interface Placement {
  /** The cut-out point that lands on (x, y). */
  readonly ax: number;
  readonly ay: number;
  readonly x: number;
  readonly y: number;
  readonly scale: number;
  /** Radians, about the anchor. */
  readonly rot?: number;
  readonly flip?: boolean;
  readonly alpha?: number;
}

/** Draws a cut-out with its anchor at (x, y), scaled and turned about it. */
export function drawCut(ctx: CanvasRenderingContext2D, img: HTMLImageElement, p: Placement): void {
  ctx.save();
  ctx.globalAlpha *= p.alpha ?? 1;
  ctx.translate(p.x, p.y);
  ctx.rotate(p.rot ?? 0);
  ctx.scale(p.flip ? -p.scale : p.scale, p.scale);
  ctx.imageSmoothingQuality = 'high';
  ctx.drawImage(img, -p.ax, -p.ay);
  ctx.restore();
}

/** Applies a placement's transform (so callers can draw in cut-out px). */
export function enter(ctx: CanvasRenderingContext2D, p: Placement): void {
  ctx.translate(p.x, p.y);
  ctx.rotate(p.rot ?? 0);
  ctx.scale(p.flip ? -p.scale : p.scale, p.scale);
  ctx.translate(-p.ax, -p.ay);
}

/** Where a cut-out point lands on screen under a placement. */
export function toScreen(p: Placement, q: { readonly x: number; readonly y: number }): { x: number; y: number } {
  const s = p.flip ? -p.scale : p.scale;
  const lx = (q.x - p.ax) * s;
  const ly = (q.y - p.ay) * p.scale;
  const c = Math.cos(p.rot ?? 0);
  const n = Math.sin(p.rot ?? 0);
  return { x: p.x + lx * c - ly * n, y: p.y + lx * n + ly * c };
}
