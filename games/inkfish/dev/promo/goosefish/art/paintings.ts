import type { Pt } from '../../../../src/art/pen';
import binoculars from './cut/binoculars.png?url';
import boat from './cut/boat.png?url';
import dkFloat from './cut/dk-float.png?url';
import dkFly from './cut/dk-fly.png?url';
import dkSurprised from './cut/dk-surprised.png?url';
import dkSwim from './cut/dk-swim.png?url';
import grumpy from './cut/grumpy.png?url';
import gulp from './cut/gulp.png?url';
import haulers from './cut/haulers.png?url';
import holder from './cut/holder.png?url';
import lunge from './cut/lunge.png?url';
import rest from './cut/rest.png?url';

/**
 * The short's painted figures: cut-outs (art/cut.py) from four generated
 * paintings (art/raw/, gpt-image-2.5-sunburst on a transparent background):
 * the goosefish gulping a dovekie (frame 1), four more goosefish poses, four
 * dovekies, the gillnet boat and the fishermen. Each has an anchor in its own
 * pixels (the point placed on screen) so the story can pose it by that point.
 */

export type ArtKey =
  | 'gulp' | 'rest' | 'lunge' | 'grumpy' | 'binoculars'
  | 'dkFloat' | 'dkFly' | 'dkSurprised' | 'dkSwim'
  | 'boat' | 'haulers' | 'holder';

interface Spec {
  readonly url: string;
  /** Cut-out px: the point placed at a pose's x, y (and turned about). */
  readonly anchor: Pt;
}

/** Cut-out sizes (px): gulp 2039x1529, rest 1089x438, lunge 872x823, grumpy 996x611, binoculars 879x575, dkFloat 842x390, dkFly 872x744, dkSurprised 804x769, dkSwim 946x531, boat 1522x576, haulers 1171x919, holder 725x925. */
export const SPECS: Readonly<Record<ArtKey, Spec>> = {
  // The gape's centre, between the lips (the dovekie's breast sits just below it).
  gulp: { url: gulp, anchor: { x: 840, y: 700 } },
  // The middle of the body's underside, where it lies on the seabed.
  rest: { url: rest, anchor: { x: 560, y: 400 } },
  // The middle of the open mouth (the gape opens up and to the right).
  lunge: { url: lunge, anchor: { x: 740, y: 230 } },
  // The middle of the shut mouth.
  grumpy: { url: grumpy, anchor: { x: 590, y: 370 } },
  // Between the binoculars' two lenses.
  binoculars: { url: binoculars, anchor: { x: 440, y: 125 } },
  // The waterline under the belly.
  dkFloat: { url: dkFloat, anchor: { x: 430, y: 330 } },
  dkFly: { url: dkFly, anchor: { x: 520, y: 540 } },
  // Between the feet.
  dkSurprised: { url: dkSurprised, anchor: { x: 330, y: 760 } },
  dkSwim: { url: dkSwim, anchor: { x: 600, y: 330 } },
  // The waterline at mid-hull.
  boat: { url: boat, anchor: { x: 760, y: 540 } },
  // Between the two pairs of boots.
  haulers: { url: haulers, anchor: { x: 560, y: 900 } },
  // Between the boots.
  holder: { url: holder, anchor: { x: 330, y: 910 } },
};

/** Where the turn-to-face-up of the lunge is: the gape faces about 30° above the image's +x. */
export const LUNGE_FACE = -Math.PI / 6;

export type Paintings = Readonly<Record<ArtKey, HTMLImageElement>>;

async function loadImage(src: string): Promise<HTMLImageElement> {
  const img = new Image();
  img.src = src;
  await img.decode();
  return img;
}

export async function loadPaintings(): Promise<Paintings> {
  const keys = Object.keys(SPECS) as ArtKey[];
  const imgs = await Promise.all(keys.map((k) => loadImage(SPECS[k].url)));
  return Object.fromEntries(keys.map((k, i) => [k, imgs[i]!])) as Paintings;
}

export interface Placed {
  readonly key: ArtKey;
  /** Screen point for the anchor. */
  readonly x: number;
  readonly y: number;
  /** Screen px per cut-out px. */
  readonly k: number;
  /** Radians about the anchor (positive: clockwise). */
  readonly rot?: number;
  /** Mirrored left-right about the anchor. */
  readonly flip?: boolean;
  readonly alpha?: number;
  /** Squash: vertical scale over horizontal (1 = none). */
  readonly squash?: number;
}

export function drawPainting(ctx: CanvasRenderingContext2D, art: Paintings, p: Placed): void {
  const img = art[p.key];
  const a = SPECS[p.key].anchor;
  ctx.save();
  ctx.globalAlpha *= p.alpha ?? 1;
  ctx.translate(p.x, p.y);
  if (p.rot) ctx.rotate(p.rot);
  const sy = p.squash ?? 1;
  ctx.scale(p.k * (p.flip ? -1 : 1) / Math.sqrt(sy), p.k * Math.sqrt(sy));
  ctx.imageSmoothingQuality = 'high';
  ctx.drawImage(img, -a.x, -a.y);
  ctx.restore();
}

/** A point given in a painting's own px, on screen. */
export function paintingPoint(p: Placed, q: Pt): Pt {
  const a = SPECS[p.key].anchor;
  const sy = p.squash ?? 1;
  const dx = (q.x - a.x) * p.k * (p.flip ? -1 : 1) / Math.sqrt(sy);
  const dy = (q.y - a.y) * p.k * Math.sqrt(sy);
  const [c, s] = [Math.cos(p.rot ?? 0), Math.sin(p.rot ?? 0)];
  return { x: p.x + dx * c - dy * s, y: p.y + dx * s + dy * c };
}
