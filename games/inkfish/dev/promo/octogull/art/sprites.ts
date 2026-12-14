import doubters from './cut/doubters.png?url';
import grab from './cut/grab.png?url';
import gull from './cut/gull.png?url';
import harbour from './cut/harbour.png?url';
import hold from './cut/hold.png?url';
import photographer from './cut/photographer.png?url';
import rise from './cut/rise.png?url';
import snatch from './cut/snatch.png?url';

/**
 * The painted cut-outs (cut.py, from two generated sheets in raw/): the
 * octopus wrapped round the gull (frame 1), the octopus holding the gull up,
 * the gull floating, the octopus rising with an arm up, the harbour scene,
 * a gull snatching a man's sandwich, the woman with the long lens and the two
 * doubters. Positions below are in each cut-out's own pixels.
 */

const URLS = { grab, hold, gull, rise, harbour, snatch, photographer, doubters } as const;
export type ArtKey = keyof typeof URLS;
export type Art = Readonly<Record<ArtKey, HTMLImageElement>>;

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

/** grab.png: the row the sea's surface crosses (just under the octopus's eye, the gull's belly in the water). */
export const GRAB_WATER_ROW = 335;
/** grab.png: above this row there are only the gull's raised wings (its head starts below), so they can beat. */
export const GRAB_WING_ROW = 165;
/** gull.png: the floating gull's waterline. */
export const GULL_WATER_ROW = 262;
/** rise.png: the tip of the raised arm. */
export const RISE_TIP = { x: 742, y: 22 } as const;
/** hold.png: the row a held-up prize sits at the surface. */
export const HOLD_WATER_ROW = 420;

/**
 * Draws grab.png with its top-left at (x, y), `k` screen px per art px, the
 * wings beaten down by `flap` (1 as painted, lower = tips pulled down): the
 * rows above GRAB_WING_ROW are drawn as thin strips, each squeezed towards
 * that row, more the higher it is, so the wing bends at the wrist and the
 * seam below stays put.
 */
export function drawGrab(ctx: CanvasRenderingContext2D, img: HTMLImageElement, x: number, y: number, k: number, flap: number): void {
  const pivot = GRAB_WING_ROW;
  ctx.drawImage(img, 0, pivot, img.width, img.height - pivot, x, y + pivot * k, img.width * k, (img.height - pivot) * k);
  const STRIP = 3;
  const warp = (row: number): number => {
    const up = (pivot - row) / pivot;
    return pivot - (pivot - row) * (1 - (1 - flap) * up);
  };
  for (let row = 0; row < pivot; row += STRIP) {
    const h = Math.min(STRIP, pivot - row);
    const top = warp(row);
    const bottom = warp(row + h);
    ctx.drawImage(img, 0, row, img.width, h, x, y + top * k, img.width * k, (bottom - top) * k + 0.6);
  }
}
