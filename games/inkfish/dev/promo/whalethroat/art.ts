import { LUNGE, type Pose } from './story';

/**
 * The painted cut-outs (art/cut.py keys them out of the generated sheets in art/raw) and how they are drawn:
 * the lunging blue whale (its pouch squashable for the gulp), the shut blue whale, the sperm whale, the divers
 * and swimmers, a krill and a pointing hand.
 */

const URLS = import.meta.glob('./art/cut/*.png', { eager: true, query: '?url', import: 'default' }) as Record<string, string>;

export type Art = Readonly<Record<string, HTMLImageElement>>;

async function loadImage(src: string): Promise<HTMLImageElement> {
  const img = new Image();
  img.src = src;
  await img.decode();
  return img;
}

export async function loadArt(): Promise<Art> {
  const entries = await Promise.all(
    Object.entries(URLS).map(async ([path, url]) => [path.replace(/^.*\/(.*)\.png$/, '$1'), await loadImage(url)] as const),
  );
  return Object.fromEntries(entries);
}

export function pick(art: Art, key: string): HTMLImageElement {
  const img = art[key];
  if (!img) throw new Error(`whalethroat: no cut-out "${key}"`);
  return img;
}

/** Into a pose: image px from here on. */
export function enterPose(ctx: CanvasRenderingContext2D, p: Pose): void {
  ctx.translate(p.sx, p.sy);
  ctx.rotate(p.rot);
  ctx.scale(p.k, p.k);
  ctx.translate(-p.at.x, -p.at.y);
}

/** A cut-out centred on (x, y), its long side `len` px, turned by `rot`, mirrored if `flip`, squashed along x by `squashX`. */
export function drawCut(
  ctx: CanvasRenderingContext2D, img: HTMLImageElement, x: number, y: number, len: number, rot = 0, flip = false, squashX = 1, alpha = 1,
): void {
  if (alpha <= 0.005) return;
  const k = len / Math.max(img.width, img.height);
  ctx.save();
  ctx.globalAlpha *= alpha;
  ctx.translate(x, y);
  ctx.rotate(rot);
  ctx.scale((flip ? -k : k) * squashX, k);
  ctx.drawImage(img, -img.width / 2, -img.height / 2);
  ctx.restore();
}

/** The lower lip's y at image x (linear between LUNGE.lowerLip's points; flat past the ends). */
export function lipY(x: number): number {
  const pts = LUNGE.lowerLip;
  if (x <= pts[0]!.x) return pts[0]!.y;
  for (let i = 1; i < pts.length; i++) {
    const a = pts[i - 1]!;
    const b = pts[i]!;
    if (x <= b.x) return a.y + ((b.y - a.y) * (x - a.x)) / (b.x - a.x);
  }
  return pts[pts.length - 1]!.y;
}

/** Where the pouch's squash starts (image x), and the column width of the warp. */
const POUCH_FROM = 880;
const STRIP = 3;
/** The seam between body and pouch left of the mouth corner: from the corner down-left to the belly. */
const seamY = (x: number): number => (x >= LUNGE.corner.x ? lipY(x) : LUNGE.corner.y + ((LUNGE.corner.x - x) / (LUNGE.corner.x - POUCH_FROM)) * 130);

/**
 * The lunging blue whale in image px. `pouch` 1 draws the painting as it is (the pouch ballooned); less squashes
 * everything below the lower lip toward it, column by column, most in the middle of the pouch and not at all
 * where it meets the belly, so the throat seems to fill as the whale gulps.
 */
export function drawLunge(ctx: CanvasRenderingContext2D, img: HTMLImageElement, pouch: number): void {
  if (pouch >= 0.999) {
    ctx.drawImage(img, 0, 0);
    return;
  }
  ctx.drawImage(img, 0, 0, POUCH_FROM, img.height, 0, 0, POUCH_FROM, img.height);
  for (let x = POUCH_FROM; x < img.width; x += STRIP) {
    const w = Math.min(STRIP, img.width - x);
    const u = (x - POUCH_FROM) / (LUNGE.corner.x + 250 - POUCH_FROM);
    const bump = u >= 1 ? 1 : u * u * (3 - 2 * u);
    const s = 1 - (1 - pouch) * bump;
    const top = Math.round(seamY(x));
    ctx.drawImage(img, x, 0, w, top, x, 0, w, top);
    ctx.drawImage(img, x, top, w, img.height - top, x, top, w + 0.6, (img.height - top) * s);
  }
}

/**
 * The lower jaw and the pouch drawn again over anything in the mouth, so swimmers there sit inside it: their legs
 * go behind the lower lip.
 */
export function drawLowerJawOver(ctx: CanvasRenderingContext2D, img: HTMLImageElement): void {
  ctx.save();
  ctx.beginPath();
  const pts = LUNGE.lowerLip;
  ctx.moveTo(pts[0]!.x, pts[0]!.y + 4);
  for (const p of pts) ctx.lineTo(p.x, p.y + 2);
  ctx.lineTo(img.width, pts[pts.length - 1]!.y + 2);
  ctx.lineTo(img.width, img.height);
  ctx.lineTo(pts[0]!.x, img.height);
  ctx.closePath();
  ctx.clip();
  ctx.drawImage(img, 0, 0);
  ctx.restore();
}
