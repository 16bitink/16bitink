import { makeCanvas, Pen, type Pt } from '../../../../src/art/pen';
import { drawEel } from '../../eelescape/eelArt';
import { alongTrack } from '../../eelescape/geom';
import { makeBed, type RiverArt } from '../../eelescape/river';
import { BEHIND_GILL, CHIN, EEL_HALF, EEL_LEN, EXIT, HINGE, JAW_TOP, SNOUT, SWALLOW, swung, UPPER_LIP } from '../../eelescape/shape';
import { drawBodySprite, drawEye, drawGillGap, drawJawSprite, drawMouthInside, jawSwing, makeSleeperSprites } from '../../eelescape/sleeperArt';
import { drawRays, drawWater, makeSheet, type Rgb } from '../../eelescape/water';
import { lerp, ramp } from '../../short';
import { H, W } from '../contract';

/**
 * The river of the "eel escaped a fish's stomach" short (dev/promo/eelescape),
 * wide: the dark sleeper's head and its eel, posed by hand: how open the jaws
 * are, how far the eel is swallowed or how far its tail is out of the gills,
 * and the fish's eye.
 */

export interface Look {
  readonly x: number;
  readonly y: number;
  readonly zoom: number;
}
/** Where the look's point lands: the middle of what the gauge leaves free. */
export const AT: Pt = { x: 1110, y: 540 };
export const onScreen = (v: Look, p: Pt): Pt => ({ x: AT.x + (p.x - v.x) * v.zoom, y: AT.y + (p.y - v.y) * v.zoom });
export const mixLook = (a: Look, b: Look, u: number): Look => ({ x: lerp(a.x, b.x, u), y: lerp(a.y, b.y, u), zoom: a.zoom * (b.zoom / a.zoom) ** u });

export interface FishPose {
  /** The jaws, 0 shut .. 1 wide. */
  readonly open: number;
  /** The eel's head along the way in (0 at the lips); null when there's none. */
  readonly eelIn: number | null;
  /** The eel's tail out of the gill slit, px; null when there's none. */
  readonly eelOut: number | null;
  /** The pupil 0 .. 1, where it looks (-1 ahead .. 1 back), the lid 0 .. 1. */
  readonly pupil: number;
  readonly look: number;
  readonly lid: number;
}
export const CALM: FishPose = { open: 0, eelIn: null, eelOut: null, pupil: 0.7, look: -1, lid: 0 };

const TOP: Rgb = [92, 110, 62];
const MID: Rgb = [48, 62, 36];
const BOTTOM: Rgb = [22, 26, 15];

let art: RiverArt | undefined;
let sheet: HTMLCanvasElement | undefined;
const theArt = (): RiverArt => (art ??= { fish: makeSleeperSprites(), bed: makeBed() });
export const theSheet = (): HTMLCanvasElement => (sheet ??= makeSheet());

/** Fills the wide frame with something the shorts paint 1080×1920. */
export function stretched(ctx: CanvasRenderingContext2D, paint: () => void): void {
  ctx.save();
  ctx.scale(W / 1080, H / 1920);
  paint();
  ctx.restore();
}

export function drawRiverWater(ctx: CanvasRenderingContext2D, t: number): void {
  stretched(ctx, () => {
    drawWater(ctx, theSheet(), TOP, MID, BOTTOM);
    drawRays(ctx, t, 1.5);
  });
}

/** Silt drifting by, nearer specks bigger. */
export function drawSilt(ctx: CanvasRenderingContext2D, t: number): void {
  ctx.save();
  ctx.fillStyle = '#e8e2ba';
  for (let i = 0; i < 90; i++) {
    const depth = 0.35 + ((i * 37) % 65) / 100;
    const x = (((i * 217 - t * 26 * depth) % (W + 60)) + W + 60) % (W + 60);
    const y = (((i * 131 + t * 9 * depth) % (H + 40)) + H + 40) % (H + 40);
    ctx.globalAlpha = 0.12 + 0.22 * depth;
    ctx.beginPath();
    ctx.arc(x, y + 10 * Math.sin(t * 0.7 + i), 1.2 + 3 * depth, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

function clipTo(ctx: CanvasRenderingContext2D, pts: readonly Pt[]): void {
  ctx.beginPath();
  pts.forEach((p, i) => (i ? ctx.lineTo(p.x, p.y) : ctx.moveTo(p.x, p.y)));
  ctx.closePath();
  ctx.clip();
}

function drawFish(ctx: CanvasRenderingContext2D, p: FishPose, t: number, boil: number): void {
  const swing = (q: Pt): Pt => swung(q, p.open);
  const pen = new Pen(ctx, 5000 + boil * 977, 1.1);
  const seed = 6100 + boil * 131;
  const inWave = (s: number): number => (s < 0 ? 58 * Math.min(1, -s / 260) : s < 230 ? 5 * (1 - s / 230) : 0) * Math.sin(s / 105 + t * 12);
  const outWave = (s: number): number => 30 * Math.min(1, Math.max(0, s) / 160) * Math.sin(s / 80 + t * 11);
  const goingIn = p.eelIn === null ? null : alongTrack(SWALLOW, p.eelIn, p.eelIn - EEL_LEN, 60, inWave);
  // Shut, the lips don't quite meet: dark between them, never the river behind.
  pen.fill([...UPPER_LIP, HINGE, ...JAW_TOP.map(swing).reverse()], '#1c0c0a', 1);
  drawMouthInside(ctx, pen, swing, p.open);
  if (goingIn) drawEel(ctx, goingIn, EEL_HALF, seed);
  drawBodySprite(ctx, theArt().fish, boil);
  drawEye(pen, p.pupil, p.look, p.lid);
  if (p.eelOut !== null && p.eelOut > -15) {
    ctx.save();
    clipTo(ctx, BEHIND_GILL);
    drawGillGap(pen, Math.min(1, (p.eelOut + 15) / 60) * (1 - ramp(p.eelOut, EEL_LEN, EEL_LEN + 200)));
    drawEel(ctx, alongTrack(EXIT, p.eelOut - EEL_LEN, p.eelOut, 60, outWave), EEL_HALF, seed);
    ctx.restore();
  }
  ctx.save();
  jawSwing(ctx, p.open);
  drawJawSprite(ctx, theArt().fish, boil);
  ctx.restore();
  if (!goingIn) return;
  // What's still outside the mouth is in front of the lips.
  const chin = swing(CHIN);
  ctx.save();
  clipTo(ctx, [{ x: SNOUT.x, y: -3000 }, SNOUT, chin, { x: chin.x, y: 5000 }, { x: -5000, y: 5000 }, { x: -5000, y: -3000 }]);
  drawEel(ctx, goingIn, EEL_HALF, seed);
  ctx.restore();
}

export function drawRiverWide(ctx: CanvasRenderingContext2D, v: Look, p: FishPose | null, t: number, extra?: () => void): void {
  const boil = Math.floor(t * 8) % 3;
  drawRiverWater(ctx, t);
  ctx.save();
  ctx.translate(AT.x, AT.y);
  ctx.scale(v.zoom, v.zoom);
  ctx.translate(-v.x, -v.y);
  const bed = theArt().bed;
  ctx.drawImage(bed[boil % bed.length]!, -500, 1180);
  if (p) {
    ctx.fillStyle = 'rgba(6,5,3,0.4)';
    ctx.beginPath();
    ctx.ellipse(950, 1268, 700, 52, 0, 0, Math.PI * 2);
    ctx.fill();
    drawFish(ctx, p, t, boil);
  }
  extra?.();
  ctx.restore();
  drawSilt(ctx, t);
}

let tank: ReturnType<typeof makeCanvas> | undefined;
/** The river wide shot as a picture, for the lab's tank. */
export function tankPicture(v: Look, p: FishPose, t: number): HTMLCanvasElement {
  tank ??= makeCanvas(W, H);
  tank.ctx.setTransform(1, 0, 0, 1, 0, 0);
  drawRiverWide(tank.ctx, v, p, t);
  return tank.canvas;
}
