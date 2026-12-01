import { pt } from '../../../src/art/kit';
import type { Pt } from '../../../src/art/pen';
import { type Art, canvas } from './art';

/**
 * The common warthog, painted (art/cut, from one generated sheet), side on, facing right, animated as a cut-out:
 *
 *   walking   the body (head and mane on it, no legs or tail) over four leg pieces, each turned at its hip or
 *             shoulder, diagonal pairs together; the body bobs; the thin tufted tail held straight up
 *   the drop  the body sinks and the legs fold under it, the hooves staying on the ground
 *   the flop  the painted lying pose (on its belly, legs tucked, eyes shut in a smiling squint) takes over as the
 *             body settles the last way down with a little squash (and the short's dust puff)
 *   lying     breathing (a slow swell of the flank), the near ear flicking back, the tail swishing along the ground
 *
 * Its own units are the lying cut-out's pixels, with (0, 0) on the ground under the middle of it (ORIGIN).
 */

export interface HogPose {
  /** The walk: its phase (radians) and how much of it (0 still .. 1 walking). */
  readonly gait: number;
  readonly stride: number;
  /** The legs folding and the body sinking (0 .. 1), then the flop into the lying pose (0 .. 1). */
  readonly drop: number;
  readonly lie: number;
  /** The tail: 0 hanging .. 1 straight up (walking). */
  readonly tail: number;
  /** The near ear's flick back (0 .. 1). */
  readonly ear: number;
  /** The flank's rise and fall (−1 .. 1). */
  readonly breath: number;
  /** The tail's swish (radians). */
  readonly swish: number;
}

export const STANDING: HogPose = { gait: 0, stride: 0, drop: 0, lie: 0, tail: 0, ear: 0, breath: 0, swish: 0 };
export const LYING: HogPose = { ...STANDING, drop: 1, lie: 1 };

/** The lying cut-out's pixel that is the warthog's (0, 0). */
const ORIGIN = pt(465, 490);
/** The body cut-out's top when standing (hog units), and how far it sinks as the legs fold. */
const BODY_TOP = -683;
const BODY_DROP = 169;
/** How far the body sinks on during the flop, so it meets the lying pose's back. */
const SETTLE = 44;

/** The nibbling mongoose's feet (hog x) that put its nose on each tick, NaN where it never reaches. */
export const TICK_FEET: readonly number[] = [245, 215, NaN, 275, NaN, NaN, 232].map((x) => x - 465);

const fromLying = (q: Pt): Pt => pt(q.x - ORIGIN.x, q.y - ORIGIN.y);

/** The swell of the breath, about the ground under the middle (hog units). */
export const breathe = (p: HogPose, q: Pt): Pt => pt(q.x * (1 + 0.004 * p.breath), q.y * (1 + 0.014 * p.breath));

// ---------------------------------------------------------------- landmarks (lying pose)

/** The top of the back (the mane's tips) along the lying pose, lying-cut-out px, rump to neck. */
const BACK: readonly Pt[] = [
  pt(40, 284), pt(80, 241), pt(120, 211), pt(160, 198), pt(200, 191), pt(240, 185), pt(280, 179), pt(320, 168),
  pt(360, 151), pt(400, 120), pt(440, 93), pt(480, 76), pt(520, 56), pt(560, 48), pt(600, 42),
];
/** How far a mongoose's feet sink into the mane. */
const SINK = 16;

function backY(x: number): number {
  const i = Math.max(0, Math.min(BACK.length - 2, BACK.findIndex((q) => q.x > x) - 1));
  const a = BACK[i]!;
  const b = BACK[i + 1]!;
  const u = Math.max(0, Math.min(1, (x - a.x) / (b.x - a.x)));
  return a.y + (b.y - a.y) * u;
}

/** Where a foot stands on the lying warthog's back at hog x, and the back's slope there (radians, + nose down). */
export function onBack(x: number): { readonly at: Pt; readonly slope: number } {
  const lx = x + ORIGIN.x;
  const at = fromLying(pt(lx, backY(lx) + SINK));
  const slope = Math.atan2(backY(lx + 40) - backY(lx - 40), 80);
  return { at, slope };
}

/** The eye and the snout's tip (hog units, lying, before the breath). */
export const HOG_EYE = fromLying(pt(692, 160));
export const HOG_SNOUT = fromLying(pt(905, 320));

/**
 * The ticks, tiny dark specks on the back and flank (hog units, lying). 0, 3 and 1 are where the nibbling mongoose's nose
 * lands when it stands at TICK_FEET[i] (shots.ts); TICKS[6] is frame 1's, at its nose in the grooming picture.
 */
export const TICKS: readonly Pt[] = [
  pt(363, 177), pt(333, 181), pt(205, 262), pt(392, 167), pt(540, 182), pt(270, 300), pt(350, 180),
].map(fromLying);

// ---------------------------------------------------------------- the legs

interface LegSpec {
  readonly key: 'hog-fore-near' | 'hog-fore-far' | 'hog-hind-near' | 'hog-hind-far';
  /** Where the leg turns, in the body cut-out's pixels. */
  readonly pivot: Pt;
  readonly near: boolean;
  /** Folding: forelegs tuck their hooves back (+1), hind legs forward (−1). */
  readonly fold: 1 | -1;
  readonly phase: number;
}

const LEGS: readonly LegSpec[] = [
  { key: 'hog-hind-far', pivot: pt(198, 356), near: false, fold: -1, phase: 0 },
  { key: 'hog-fore-far', pivot: pt(448, 357), near: false, fold: 1, phase: Math.PI },
  { key: 'hog-hind-near', pivot: pt(150, 339), near: true, fold: -1, phase: Math.PI },
  { key: 'hog-fore-near', pivot: pt(488, 350), near: true, fold: 1, phase: 0 },
];
/** A leg piece turns about this far down it (of its height); its hoof is at the bottom. */
const LEG_PIVOT = 0.15;
const SWING = 0.3;

const FEATHERED = new WeakMap<HTMLImageElement, HTMLCanvasElement>();

/** A near leg with its top faded, so it comes out of the body's painted haunch or shoulder with no seam. */
function feathered(img: HTMLImageElement): HTMLCanvasElement {
  const hit = FEATHERED.get(img);
  if (hit) return hit;
  const [c, ctx] = canvas(img.width, img.height);
  ctx.drawImage(img, 0, 0);
  const g = ctx.createLinearGradient(0, img.height * 0.08, 0, img.height * 0.32);
  g.addColorStop(0, 'rgba(0,0,0,0)');
  g.addColorStop(1, 'rgba(0,0,0,1)');
  ctx.globalCompositeOperation = 'destination-in';
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, c.width, c.height);
  FEATHERED.set(img, c);
  return c;
}

function drawLeg(ctx: CanvasRenderingContext2D, art: Art, s: LegSpec, p: HogPose, top: number, over: boolean): void {
  const img = art[s.key];
  const at = pt(s.pivot.x - ORIGIN.x, top + s.pivot.y);
  const phase = p.gait + s.phase;
  const swing = -SWING * p.stride * Math.sin(phase);
  // Folding, the knees bend a little and the leg tucks up under the sinking body.
  const angle = swing + s.fold * 0.45 * p.drop;
  const len = img.height * (1 - LEG_PIVOT);
  // The hoof stays on the ground: the leg shortens along its length as the body sinks; the swinging leg lifts a little.
  const reach = Math.min(1.04, Math.max(0.2, -at.y / (len * Math.cos(angle))));
  const k = reach * (1 - 0.1 * p.stride * Math.max(0, Math.cos(phase)));
  ctx.save();
  ctx.translate(at.x, at.y);
  ctx.rotate(angle);
  ctx.scale(1, k);
  ctx.drawImage(over ? feathered(img) : img, -img.width / 2, -img.height * LEG_PIVOT);
  ctx.restore();
}

// ---------------------------------------------------------------- the tail

/** The tail piece's root (its thin end, at the bottom), and where it grows from in each pose. */
const TAIL_ROOT = pt(40, 398);
const TAIL_K = 0.72;
const TAIL_ON_BODY = pt(26, 268);
const TAIL_ON_LYING = pt(44, 300);

function drawTail(ctx: CanvasRenderingContext2D, art: Art, root: Pt, angle: number, k = TAIL_K): void {
  ctx.save();
  ctx.translate(root.x, root.y);
  ctx.rotate(angle);
  ctx.scale(k, k);
  ctx.drawImage(art['hog-tail'], -TAIL_ROOT.x, -TAIL_ROOT.y);
  ctx.restore();
}

// ---------------------------------------------------------------- ticks

function drawTicks(ctx: CanvasRenderingContext2D, ticks: readonly number[], dy: number): void {
  TICKS.forEach((q, i) => {
    const k = ticks[i] ?? 0;
    if (k <= 0.01) return;
    ctx.save();
    ctx.globalAlpha *= k;
    ctx.fillStyle = '#24150e';
    ctx.beginPath();
    ctx.ellipse(q.x, q.y + dy, 3.8, 3, -0.3, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = 'rgba(160,120,100,0.7)';
    ctx.beginPath();
    ctx.arc(q.x - 1, q.y + dy - 1, 1, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  });
}

// ---------------------------------------------------------------- the standing rig

function drawRig(ctx: CanvasRenderingContext2D, art: Art, p: HogPose, ticks: readonly number[]): void {
  // It has settled all the way before the lying pose fades in, so the two drawings stand in the same place.
  const top = BODY_TOP + BODY_DROP * p.drop + SETTLE * Math.min(1, p.lie / 0.25) - 6 * p.stride * Math.cos(2 * p.gait);
  const hang = -2.85;
  const up = -0.3;
  const tailAngle = hang + (up - hang) * p.tail + 0.12 * p.stride * Math.sin(2 * p.gait) + p.swish;
  drawTail(ctx, art, pt(TAIL_ON_BODY.x - ORIGIN.x, top + TAIL_ON_BODY.y), tailAngle);
  // Far legs behind the body; near legs over it, sliding behind it as they fold, so the sinking belly hides them.
  LEGS.filter((s) => !s.near).forEach((s) => drawLeg(ctx, art, s, p, top, false));
  LEGS.filter((s) => s.near).forEach((s) => drawLeg(ctx, art, s, p, top, false));
  ctx.drawImage(art['hog-body'], -ORIGIN.x, top);
  const fade = Math.max(0, Math.min(1, (p.drop - 0.3) / 0.6));
  const front = 1 - fade * fade * (3 - 2 * fade);
  if (front > 0) {
    ctx.save();
    ctx.globalAlpha *= front;
    LEGS.filter((s) => s.near).forEach((s) => drawLeg(ctx, art, s, p, top, true));
    ctx.restore();
  }
  // The body cut-out's back sits about 8 px above the lying pose's: the ticks ride along with it.
  drawTicks(ctx, ticks, top + ORIGIN.y - 8);
}

// ---------------------------------------------------------------- the lying pose

/** The near ear's tip: everything of it above EAR_CUT, turned about EAR_PIVOT; faded into the head below the cut. */
const EAR = { x0: 554, x1: 648, cut: 78, fade: 106 } as const;
const EAR_PIVOT = pt(610, 104);

interface LyingParts {
  readonly base: HTMLCanvasElement;
  readonly tip: HTMLCanvasElement;
}
const LYING_PARTS = new WeakMap<HTMLImageElement, LyingParts>();

function lyingParts(img: HTMLImageElement): LyingParts {
  const hit = LYING_PARTS.get(img);
  if (hit) return hit;
  const [base, b] = canvas(img.width, img.height);
  b.drawImage(img, 0, 0);
  b.clearRect(EAR.x0, 0, EAR.x1 - EAR.x0, EAR.cut);
  const [tip, t] = canvas(img.width, img.height);
  t.drawImage(img, 0, 0);
  t.globalCompositeOperation = 'destination-in';
  const g = t.createLinearGradient(0, EAR.cut, 0, EAR.fade);
  g.addColorStop(0, 'rgba(0,0,0,1)');
  g.addColorStop(1, 'rgba(0,0,0,0)');
  t.fillStyle = g;
  // destination-in clears everything outside the ear's box too.
  t.fillRect(EAR.x0, 0, EAR.x1 - EAR.x0, EAR.fade);
  const parts = { base, tip };
  LYING_PARTS.set(img, parts);
  return parts;
}

function drawLying(ctx: CanvasRenderingContext2D, art: Art, p: HogPose, ticks: readonly number[]): void {
  const { base, tip } = lyingParts(art['hog-lie']);
  ctx.save();
  // Landing: a little squash as the weight settles.
  const land = p.lie > 0.5 ? Math.sin((Math.PI * (p.lie - 0.5)) / 0.5) : 0;
  ctx.scale(1 + 0.02 * land, 1 - 0.05 * land);
  ctx.scale(1 + 0.004 * p.breath, 1 + 0.014 * p.breath);
  // The tail droops off the rump, its tuft on the ground, swishing.
  drawTail(ctx, art, fromLying(TAIL_ON_LYING), -2.55 + p.swish, 0.55);
  ctx.drawImage(base, -ORIGIN.x, -ORIGIN.y);
  const pivot = fromLying(EAR_PIVOT);
  ctx.save();
  ctx.translate(pivot.x, pivot.y);
  ctx.rotate(-0.45 * p.ear);
  ctx.drawImage(tip, -EAR_PIVOT.x, -EAR_PIVOT.y);
  ctx.restore();
  drawTicks(ctx, ticks, 0);
  ctx.restore();
}

/** The whole warthog in its own units, the ground at y 0. `ticks` is each tick's presence (0 picked .. 1 there). */
export function drawHog(ctx: CanvasRenderingContext2D, art: Art, p: HogPose, ticks: readonly number[] = []): void {
  const settle = Math.max(0, Math.min(1, (p.lie - 0.25) / 0.5));
  const lieAlpha = settle * settle * (3 - 2 * settle);
  if (lieAlpha > 0) {
    ctx.save();
    ctx.globalAlpha *= lieAlpha;
    drawLying(ctx, art, p, ticks);
    ctx.restore();
  }
  if (lieAlpha < 1) {
    ctx.save();
    ctx.globalAlpha *= 1 - lieAlpha;
    drawRig(ctx, art, p, ticks);
    ctx.restore();
  }
}
