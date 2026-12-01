import { drawSprite, type Pt, type Sprite } from '../sprites';
import { GROUND, type MeerkatPose, RIGS } from './meerkatBody';
import type { HeadPose } from './meerkatHead';
import type { ScorpionPose } from './scorpion';

/**
 * Placing the animals on screen. A meerkat is its body sprite with the head
 * drawn on at the rig's neck, standing on `at` (the ground under the body's
 * origin), facing right unless mirrored. A pup is the same animal smaller,
 * its head drawn bigger for its size (`headK`).
 */
export interface MeerkatSprites {
  readonly body: Readonly<Record<MeerkatPose, Sprite>>;
  /** The pup's own bodies (rounder, fluffier), for the poses a pup takes. */
  readonly pupBody: Readonly<Partial<Record<MeerkatPose, Sprite>>>;
  readonly head: Readonly<Record<HeadPose, Sprite>>;
  readonly scorpion: Readonly<Record<ScorpionPose, Sprite>>;
}

export interface MeerkatPlace {
  readonly at: Pt;
  readonly scale: number;
  readonly body: MeerkatPose;
  readonly head: HeadPose;
  /** Extra head turn about the nape (radians, + = nose down). */
  readonly nod?: number;
  /** The whole animal turned about `at` (radians). */
  readonly roll?: number;
  readonly mirror?: boolean;
  /** The head's size against the body's (1 adult; a pup's is bigger). */
  readonly headK?: number;
  readonly alpha?: number;
  /** A pup: its own fluffier body and baby head. */
  readonly pup?: boolean;
}

/** The pup's head for a grown-up's head pose. */
const pupHead = (h: HeadPose): HeadPose => (h === 'wide' ? 'pupWide' : h === 'chomp' || h === 'bite' ? 'pupChomp' : h.startsWith('pup') ? h : 'pupShut');

/** The head as painted, against the body: a little bigger than drawn. */
const HEAD_K = 1.12;

/** Screen point of a body-art point under a placement. */
export function meerkatPoint(p: MeerkatPlace, art: Pt): Pt {
  const k = p.scale;
  const x = art.x * k * (p.mirror ? -1 : 1);
  const y = (art.y - GROUND) * k;
  const r = p.roll ?? 0;
  return { x: p.at.x + x * Math.cos(r) - y * Math.sin(r), y: p.at.y + x * Math.sin(r) + y * Math.cos(r) };
}

/** The angle a direction drawn at `a` in the art takes on screen. */
export const screenAngle = (p: MeerkatPlace, a: number): number => (p.roll ?? 0) + (p.mirror ? Math.PI - a : a);

/** Screen point of a head-art point (its origin at the nape). */
export function headPoint(p: MeerkatPlace, art: Pt): Pt {
  const neck = RIGS[p.body].neck;
  const origin = meerkatPoint(p, neck);
  const a = screenAngle(p, neck.tilt + (p.nod ?? 0));
  const k = p.scale * (p.headK ?? 1) * HEAD_K;
  const x = art.x * k;
  const y = art.y * k * (p.mirror ? -1 : 1);
  return { x: origin.x + x * Math.cos(a) - y * Math.sin(a), y: origin.y + x * Math.sin(a) + y * Math.cos(a) };
}

export function drawMeerkat(ctx: CanvasRenderingContext2D, s: MeerkatSprites, boil: number, p: MeerkatPlace, part: 'all' | 'body' | 'head' = 'all'): void {
  const flip = p.mirror ? -1 : 1;
  const roll = p.roll ?? 0;
  if (part !== 'head') {
    const o = meerkatPoint(p, { x: 0, y: 0 });
    drawSprite(ctx, (p.pup ? s.pupBody[p.body] : undefined) ?? s.body[p.body], boil, { x: o.x, y: o.y, scale: p.scale, rotation: roll + (p.mirror ? Math.PI : 0), flip, alpha: p.alpha });
  }
  if (part !== 'body') {
    const neck = RIGS[p.body].neck;
    const o = meerkatPoint(p, neck);
    drawSprite(ctx, s.head[p.pup ? pupHead(p.head) : p.head], boil, { x: o.x, y: o.y, scale: p.scale * (p.headK ?? 1) * HEAD_K, rotation: screenAngle(p, neck.tilt + (p.nod ?? 0)), flip, alpha: p.alpha });
  }
}

export interface ScorpionPlace {
  /** Where the body's middle sits. */
  readonly at: Pt;
  readonly scale: number;
  readonly pose: ScorpionPose;
  readonly rotation?: number;
  /** Face left. */
  readonly mirror?: boolean;
  readonly alpha?: number;
}

export function drawScorpion(ctx: CanvasRenderingContext2D, s: MeerkatSprites, boil: number, p: ScorpionPlace): void {
  const r = p.rotation ?? 0;
  drawSprite(ctx, s.scorpion[p.pose], boil, { x: p.at.x, y: p.at.y, scale: p.scale, rotation: p.mirror ? Math.PI - r : r, flip: p.mirror ? -1 : 1, alpha: p.alpha });
}

/** Screen point of a scorpion-art point. */
export function scorpionPoint(p: ScorpionPlace, art: Pt): Pt {
  const r = p.mirror ? Math.PI - (p.rotation ?? 0) : p.rotation ?? 0;
  const x = art.x * p.scale;
  const y = art.y * p.scale * (p.mirror ? -1 : 1);
  return { x: p.at.x + x * Math.cos(r) - y * Math.sin(r), y: p.at.y + x * Math.sin(r) + y * Math.cos(r) };
}

/** A soft contact shadow on the sand under something. */
export function shadow(ctx: CanvasRenderingContext2D, x: number, y: number, rx: number, ry: number, alpha = 0.35): void {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(1, ry / rx);
  const g = ctx.createRadialGradient(0, 0, 0, 0, 0, rx);
  g.addColorStop(0, `rgba(70,28,12,${alpha})`);
  g.addColorStop(1, 'rgba(70,28,12,0)');
  ctx.fillStyle = g;
  ctx.fillRect(-rx, -rx, rx * 2, rx * 2);
  ctx.restore();
}
