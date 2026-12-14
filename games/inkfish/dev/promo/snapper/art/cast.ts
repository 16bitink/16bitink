import fishNibbleUrl from './cut/fish-nibble.png?url';
import fishSwimUrl from './cut/fish-swim.png?url';
import heroOpenUrl from './cut/hero-open.png?url';
import heroShutUrl from './cut/hero-shut.png?url';
import manHipsUrl from './cut/man-hips.png?url';
import manWowUrl from './cut/man-wow.png?url';
import riverUrl from './cut/river.jpg?url';
import scaleUrl from './cut/scale.png?url';
import turtleSideUrl from './cut/turtle-side.png?url';
import { SHUT_OFFSET } from './geometry';

/**
 * The painted cast: cut-outs (art/cut.py) from two gpt-image sheets and a painted river bottom.
 * hero-open / hero-shut are the same alligator snapping turtle face-on, jaws wide (its painted lure inpainted
 * away: lure.ts draws one that wriggles) and snapped shut with a smug look; the river scenes are drawn in
 * hero-open's own pixels ("world" px, geometry.ts).
 */

export interface Cast {
  readonly heroOpen: HTMLImageElement;
  readonly heroShut: HTMLImageElement;
  readonly turtleSide: HTMLImageElement;
  readonly manHips: HTMLImageElement;
  readonly manWow: HTMLImageElement;
  readonly fishSwim: HTMLImageElement;
  readonly fishNibble: HTMLImageElement;
  readonly scale: HTMLImageElement;
  readonly river: HTMLImageElement;
}

async function loadImage(src: string): Promise<HTMLImageElement> {
  const img = new Image();
  img.src = src;
  await img.decode();
  return img;
}

export async function loadCast(): Promise<Cast> {
  const urls = [heroOpenUrl, heroShutUrl, turtleSideUrl, manHipsUrl, manWowUrl, fishSwimUrl, fishNibbleUrl, scaleUrl, riverUrl];
  const [heroOpen, heroShut, turtleSide, manHips, manWow, fishSwim, fishNibble, scale, river] = await Promise.all(urls.map(loadImage));
  return { heroOpen: heroOpen!, heroShut: heroShut!, turtleSide: turtleSide!, manHips: manHips!, manWow: manWow!, fishSwim: fishSwim!, fishNibble: fishNibble!, scale: scale!, river: river! };
}

/** The face-on turtle in world px (the caller has set the camera transform): open, or shut on the same body. */
export function drawHero(ctx: CanvasRenderingContext2D, cast: Cast, shut: boolean, bob: number): void {
  ctx.save();
  ctx.imageSmoothingQuality = 'high';
  if (shut) ctx.drawImage(cast.heroShut, SHUT_OFFSET.x, SHUT_OFFSET.y + bob);
  else ctx.drawImage(cast.heroOpen, 0, bob);
  ctx.restore();
}

export interface FishPose {
  readonly x: number;
  readonly y: number;
  /** Nose-to-tail length, in the units of the current transform. */
  readonly length: number;
  /** 1 facing left (as painted) .. -1 facing right; in between it is turning (squashed). */
  readonly facing: number;
  /** Tail swing, radians. */
  readonly beat: number;
  /** 0 the swimming pose .. 1 the nibbling pose (fins spread, mouth open), cross-faded. */
  readonly nibble: number;
  readonly alpha: number;
}

/** Where the tail joins the body, as a share of the painting's width from the nose. */
const JOINT = 0.6;

function drawFishImage(ctx: CanvasRenderingContext2D, img: HTMLImageElement, beat: number, alpha: number): void {
  const w = img.width;
  const h = img.height;
  const jx = -w / 2 + w * JOINT;
  ctx.globalAlpha = alpha;
  // The tail, swung about the joint, under the body.
  ctx.save();
  ctx.beginPath();
  ctx.rect(jx - 2, -h, w, 2 * h);
  ctx.clip();
  ctx.translate(jx, 0);
  ctx.rotate(beat);
  ctx.translate(-jx, 0);
  ctx.drawImage(img, -w / 2, -h / 2);
  ctx.restore();
  // The body and head, over it.
  ctx.save();
  ctx.beginPath();
  ctx.rect(-w, -h, w + jx + 8, 2 * h);
  ctx.clip();
  ctx.drawImage(img, -w / 2, -h / 2);
  ctx.restore();
}

/** A bluegill: two paintings (swimming, nibbling) cross-faded, its tail beating. */
export function drawFish(ctx: CanvasRenderingContext2D, cast: Cast, p: FishPose): void {
  if (p.alpha <= 0) return;
  ctx.save();
  ctx.imageSmoothingQuality = 'high';
  ctx.translate(p.x, p.y);
  const k = p.length / cast.fishSwim.width;
  ctx.scale(k * p.facing, k);
  if (p.nibble < 1) drawFishImage(ctx, cast.fishSwim, p.beat, p.alpha);
  if (p.nibble > 0) {
    // The nibbling painting is a little bigger on the sheet; drawn at the swimming one's length.
    const s = cast.fishSwim.width / cast.fishNibble.width;
    ctx.scale(s, s);
    drawFishImage(ctx, cast.fishNibble, p.beat, p.alpha * p.nibble);
  }
  ctx.restore();
}
