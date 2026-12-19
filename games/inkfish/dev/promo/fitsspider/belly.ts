import { bottomAt, C, topAt, xAt } from '../../../src/art/fish/kit';
import { ANATOMY } from '../../../src/art/fish/registry';
import type { Pose } from '../chain';
import { drawSwimmer, pointOn, type SwimLook } from '../gape/swimmer';
import { ramp, VIDEO } from '../short';
import type { Sprite } from '../sprites';
import { HIPS, LEG_SEGS, paintCrab, type CrabPose, type LegAngles } from './crab';

/**
 * The swallowed spider crab in Fang's belly (as gulplobster/belly.ts shows
 * its lobster): folded up, seen through the stretched skin, its leg
 * knuckles pushing little bumps out of his outline. It squirms after the
 * gulp and settles.
 */

interface Pt {
  readonly x: number;
  readonly y: number;
}

/** How strongly the crab shows through the skin. */
const SHOW = 0.62;
/** The folded crab's extent, crab units (shell plus folded knees), and its centre. */
const FIT = { w: 104, h: 122, cx: 0, cy: 0 } as const;
/** Fang's skin: top, belly, outline (sampled from his drawing). */
const SKIN_TOP = '#8597c1';
const SKIN_BELLY = '#d6d9e0';
const SKIN_INK = '#1f3f8a';
/** A knuckle showing through the bump: the crab's wash. */
const KNUCKLE_TINT = '#c4692f';
/** Each leg's angle off the crab's front, folded (degrees), and how its joints fold back. */
const FOLD_THETA = [35, 66, 100, 136] as const;
const FOLD_TURN = [0, 50, 165, 190] as const;
/** The legs whose knuckles push out of his outline: [leg, side]. */
const KNUCKLES: readonly (readonly [number, 0 | 1])[] = [[1, 0], [2, 0], [1, 1], [2, 1], [3, 1]];
const DEG = Math.PI / 180;

export interface BellyLayers {
  readonly paint: CanvasRenderingContext2D;
  readonly mask: CanvasRenderingContext2D;
}

export function makeBellyLayers(): BellyLayers {
  const make = (): CanvasRenderingContext2D => {
    const c = document.createElement('canvas');
    c.width = VIDEO.width;
    c.height = VIDEO.height;
    return c.getContext('2d')!;
  };
  return { paint: make(), mask: make() };
}

/** How hard the crab still squirms, `since` s after the gulp: 1 .. a slow 0.25. */
export const squirm = (since: number): number => 1 - 0.75 * ramp(since, 0.6, 5.5);

/** A folded leg's angles, with a squirm wiggle. */
function foldedLeg(side: 0 | 1, leg: number, wiggle: number): LegAngles {
  const s = side === 0 ? -1 : 1;
  const theta = FOLD_THETA[leg]! + wiggle;
  return FOLD_TURN.map((d) => s * (theta + d) * DEG) as unknown as LegAngles;
}

/** The crab folded up in his belly: legs knotted round the shell, claws tucked, eyes wide. */
export function foldedCrab(since: number): CrabPose {
  const q = squirm(since);
  const wig = (side: number, leg: number): number => 9 * q * Math.sin(2 * Math.PI * 1.3 * since + leg * 1.7 + side * 2.3);
  const legs = ([0, 1] as const).map((side) => [0, 1, 2, 3].map((leg) => foldedLeg(side, leg, wig(side, leg))));
  const arm = (side: 0 | 1): { a0: number; a1: number; open: number } => {
    const s = side === 0 ? -1 : 1;
    return { a0: s * 20 * DEG, a1: -s * 150 * DEG, open: 0.2 + 0.3 * q * (0.5 + 0.5 * Math.sin(2 * Math.PI * 1.7 * since + side)) };
  };
  return { legs, arms: [arm(0), arm(1)], eyes: 1.4 };
}

/** A folded leg's knuckle (its knee), crab units. */
function kneeOf(side: 0 | 1, leg: number, pose: CrabPose): Pt {
  const h = HIPS[leg]!;
  const a = pose.legs[side]![leg]!;
  const hip = { x: h.x, y: side === 0 ? -h.y : h.y };
  return {
    x: hip.x + LEG_SEGS[0]! * Math.cos(a[0]) + LEG_SEGS[1]! * Math.cos(a[1]),
    y: hip.y + LEG_SEGS[0]! * Math.sin(a[0]) + LEG_SEGS[1]! * Math.sin(a[1]),
  };
}

/** Where the belly is on screen: its centre, his body's direction, and half its length and height. */
interface BellyFrame {
  readonly centre: Pt;
  readonly angle: number;
  readonly long: number;
  readonly half: number;
  /** Screen px per texture px along the body. */
  readonly k: number;
  readonly cx: number;
}

function bellyFrame(viper: Sprite, you: Pose, look: SwimLook): BellyFrame | null {
  const b = look.belly;
  if (!b) return null;
  const a = ANATOMY.viperfish;
  const x0 = xAt(a, b.at + b.width * 0.36);
  const x1 = xAt(a, b.at - b.width * 0.36);
  const cx = (x0 + x1) / 2;
  const rx = Math.abs(x1 - x0) / 2;
  const cy = C + a.hh * 0.08;
  const ry = a.hh * 0.8;
  const at = (x: number, y: number): Pt => pointOn(viper, you, look, { x, y });
  const top = at(cx, cy - ry);
  const bottom = at(cx, cy + ry);
  const front = at(cx + rx, cy);
  const back = at(cx - rx, cy);
  return {
    centre: at(cx, cy),
    angle: Math.atan2(front.y - back.y, front.x - back.x),
    long: Math.hypot(front.x - back.x, front.y - back.y) / 2,
    half: Math.hypot(bottom.x - top.x, bottom.y - top.y) / 2,
    k: you.length / (2 * a.hl),
    cx,
  };
}

/** The crab's frame in the belly: screen px per crab unit, and a slow settle-in roll. */
function crabScale(fr: BellyFrame): number {
  return 0.98 * Math.min((2 * fr.long) / FIT.w, (2 * fr.half) / FIT.h);
}
const roll = (since: number): number => 0.22 * squirm(since) * Math.sin(2 * Math.PI * 0.7 * since) - 0.08;

/** The swallowed crab, seen through his stretched skin with a sheen over it, cut to his silhouette. */
export function drawBellyCrab(
  ctx: CanvasRenderingContext2D, layers: BellyLayers, viper: Sprite, you: Pose, look: SwimLook, since: number, boil: number, seed: number, fade: number,
): void {
  const fr = bellyFrame(viper, you, look);
  if (!fr || fade <= 0.01) return;
  const { paint, mask } = layers;
  mask.setTransform(1, 0, 0, 1, 0, 0);
  mask.clearRect(0, 0, VIDEO.width, VIDEO.height);
  drawSwimmer(mask, viper, you, boil, { ...look, part: 'body' });

  paint.clearRect(0, 0, VIDEO.width, VIDEO.height);
  paint.save();
  paint.translate(fr.centre.x, fr.centre.y);
  paint.rotate(fr.angle + roll(since));
  const kc = crabScale(fr);
  paint.scale(kc, kc);
  paint.translate(-FIT.cx, -FIT.cy);
  paintCrab(paint, foldedCrab(since), seed);
  paint.restore();
  cut(paint, mask, fr.centre, fr.angle, fr.long * 1.12, fr.half * 1.1);
  ctx.save();
  ctx.globalAlpha = SHOW * fade;
  ctx.drawImage(paint.canvas, 0, 0);
  ctx.restore();

  // The stretched skin's sheen over it, high on the belly.
  paint.clearRect(0, 0, VIDEO.width, VIDEO.height);
  const up = { x: Math.sin(fr.angle), y: -Math.cos(fr.angle) };
  const lit = { x: fr.centre.x + up.x * fr.half * 0.55, y: fr.centre.y + up.y * fr.half * 0.55 };
  const g = paint.createRadialGradient(lit.x, lit.y, 0, lit.x, lit.y, fr.half * 1.2);
  g.addColorStop(0, 'rgba(232,240,255,0.5)');
  g.addColorStop(0.5, 'rgba(232,240,255,0.14)');
  g.addColorStop(1, 'rgba(232,240,255,0)');
  paint.fillStyle = g;
  paint.fillRect(0, 0, VIDEO.width, VIDEO.height);
  cut(paint, mask, fr.centre, fr.angle, fr.long * 1.12, fr.half * 1.1);
  ctx.save();
  ctx.globalAlpha = 0.45 * fade;
  ctx.drawImage(paint.canvas, 0, 0);
  ctx.restore();
}

/** The knuckles pushing his skin out: little round bumps on his outline over the crab's knees, throbbing as it squirms. */
export function drawKnuckles(ctx: CanvasRenderingContext2D, viper: Sprite, you: Pose, look: SwimLook, since: number, fade: number): void {
  const fr = bellyFrame(viper, you, look);
  if (!fr || fade <= 0.01) return;
  const a = ANATOMY.viperfish;
  const pose = foldedCrab(since);
  const kc = crabScale(fr);
  const turn = roll(since);
  const q = squirm(since);
  const r0 = 0.03 * you.length;
  ctx.save();
  KNUCKLES.forEach(([leg, side], i) => {
    const knee = kneeOf(side, leg, pose);
    // The knee's place along his body (texture px), then his outline there.
    const along = (knee.x * Math.cos(turn) - knee.y * Math.sin(turn)) * kc;
    const tex = fr.cx + along / fr.k;
    const t = (C + a.hl - tex) / (2 * a.hl);
    const edge = pointOn(viper, you, look, { x: tex, y: side === 0 ? topAt(a, t) : bottomAt(a, t) });
    const n = side === 0 ? { x: Math.sin(fr.angle), y: -Math.cos(fr.angle) } : { x: -Math.sin(fr.angle), y: Math.cos(fr.angle) };
    const push = 0.75 + 0.25 * q * Math.sin(2 * Math.PI * 1.3 * since + i * 1.9);
    const r = r0 * push * fade;
    if (r < 2) return;
    const c = { x: edge.x - n.x * r * 0.3, y: edge.y - n.y * r * 0.3 };
    const out = Math.atan2(n.y, n.x);
    const spread = Math.acos(0.3) + 0.15;
    ctx.fillStyle = side === 0 ? SKIN_TOP : SKIN_BELLY;
    ctx.beginPath();
    ctx.arc(c.x, c.y, r, 0, 2 * Math.PI);
    ctx.fill();
    // The knuckle itself, a faint orange through the skin.
    ctx.globalAlpha = 0.45;
    ctx.fillStyle = KNUCKLE_TINT;
    ctx.beginPath();
    ctx.arc(c.x + n.x * r * 0.15, c.y + n.y * r * 0.15, r * 0.6, 0, 2 * Math.PI);
    ctx.fill();
    ctx.globalAlpha = 1;
    ctx.strokeStyle = SKIN_INK;
    ctx.lineCap = 'round';
    ctx.lineWidth = 0.022 * you.length;
    ctx.beginPath();
    ctx.arc(c.x, c.y, r, out - spread, out + spread);
    ctx.stroke();
  });
  ctx.restore();
}

/** Keeps only what lies inside him and the belly, softly faded at the belly's edge. */
function cut(paint: CanvasRenderingContext2D, mask: CanvasRenderingContext2D, centre: Pt, angle: number, rx: number, ry: number): void {
  paint.save();
  paint.globalCompositeOperation = 'destination-in';
  paint.drawImage(mask.canvas, 0, 0);
  paint.translate(centre.x, centre.y);
  paint.rotate(angle);
  paint.scale(rx, ry);
  const g = paint.createRadialGradient(0, 0, 0, 0, 0, 1);
  g.addColorStop(0, 'rgba(0,0,0,1)');
  g.addColorStop(0.8, 'rgba(0,0,0,1)');
  g.addColorStop(1, 'rgba(0,0,0,0)');
  paint.fillStyle = g;
  paint.fillRect(-2, -2, 4, 4);
  paint.restore();
}
