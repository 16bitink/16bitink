import { PYTHON_ART } from '../../../src/art/chapters/jungleRivalsPython';
import { SNAKE_W } from '../../../src/art/types';
import { lerp, ramp } from '../short';
import { bakeSprite, bakeStrip, boilAt, drawBody, drawBodyShadow, drawSprite, type Pt, type Sprite, type Strip } from '../sprites';
import { gape, headPose, type HeadPose, inside, lunge, tongue, travelled } from './story';

/** The reticulated python, from above: head near the middle of the frame facing down, the body going up, round to the right and down. */

/** Screen px per art unit for the python, and for the water monitor (drawn heavier across, see monitorDraw.ts). */
export const SP = 3.4;
export const SM = 8.2;
export const HEAD_AT: Pt = { x: 540, y: 600 };
const BASE = SNAKE_W * SP;
/** The strip starts at the head's centre, under its faded neck. */
const NECK_BACK = 0;
/** Where the lump begins, px behind the spine's start: just behind the skull. */
const LUMP_FRONT = 150;
/** The lizard's length is packed to this share inside the body. */
const PACK = 0.95;

export interface PythonCast {
  readonly strip: Strip;
  readonly heads: Readonly<Record<HeadPose, Sprite>>;
  readonly tongue: Sprite;
}

export function bakePython(): PythonCast {
  const heads = { shut: bakeSprite(PYTHON_ART.head, 'shut', 5, 300), open: bakeSprite(PYTHON_ART.head, 'open', 5, 310), strike: bakeSprite(PYTHON_ART.head, 'strike', 5, 320) };
  return { strip: bakeStrip(PYTHON_ART, 5), heads, tongue: bakeSprite(PYTHON_ART.tongue, 'flick', 5, 330) };
}

/** The body's centre line from the head: up, round the top right, down the right of the frame and off. */
const SPINE_KEYS: readonly Pt[] = [
  { x: 540, y: HEAD_AT.y - NECK_BACK }, { x: 540, y: 470 }, { x: 565, y: 345 }, { x: 650, y: 262 }, { x: 790, y: 240 }, { x: 860, y: 290 }, { x: 886, y: 400 },
  { x: 886, y: 560 }, { x: 886, y: 760 }, { x: 890, y: 960 }, { x: 960, y: 1060 }, { x: 1120, y: 1130 }, { x: 1400, y: 1160 }, { x: 1900, y: 1160 }, { x: 2600, y: 1160 },
];
const STEP = 8;

function catmull(p0: Pt, p1: Pt, p2: Pt, p3: Pt, u: number): Pt {
  const f = (a: number, b: number, c: number, d: number): number => 0.5 * (2 * b + (-a + c) * u + (2 * a - 5 * b + 4 * c - d) * u * u + (-a + 3 * b - 3 * c + d) * u * u * u);
  return { x: f(p0.x, p1.x, p2.x, p3.x), y: f(p0.y, p1.y, p2.y, p3.y) };
}

/** The spine sampled every STEP px of length, built once. */
export const SPINE: readonly Pt[] = (() => {
  const dense: Pt[] = [];
  for (let i = 0; i + 1 < SPINE_KEYS.length; i++) {
    const [a, b, c, d] = [SPINE_KEYS[Math.max(0, i - 1)]!, SPINE_KEYS[i]!, SPINE_KEYS[i + 1]!, SPINE_KEYS[Math.min(SPINE_KEYS.length - 1, i + 2)]!];
    for (let k = 0; k < 40; k++) dense.push(catmull(a, b, c, d, k / 40));
  }
  dense.push(SPINE_KEYS[SPINE_KEYS.length - 1]!);
  const out: Pt[] = [dense[0]!];
  let carry = 0;
  for (let i = 1; i < dense.length; i++) {
    let [a, b] = [dense[i - 1]!, dense[i]!];
    let seg = Math.hypot(b.x - a.x, b.y - a.y);
    while (carry + seg >= STEP) {
      const u = (STEP - carry) / seg;
      a = { x: a.x + (b.x - a.x) * u, y: a.y + (b.y - a.y) * u };
      out.push(a);
      seg = Math.hypot(b.x - a.x, b.y - a.y);
      carry = 0;
    }
    carry += seg;
  }
  return out;
})();

const smooth01 = (u: number): number => ramp(u, 0, 1);
const hump = (a: number, at: number, w: number): number => Math.exp(-(((a - at) / w) ** 2));

/**
 * The body's width, in neck widths, where the lizard lies at `a` art units
 * from its nose: a long fat sausage with the shoulders, then the hips
 * standing out where the legs fold in, the thick tail tapering behind.
 */
function packedWidth(a: number): number {
  const m = 1.55 + 0.9 * hump(a, 28, 8) + 1.1 * hump(a, 46, 9) + 0.4 * (1 - smooth01((a - 40) / 60));
  return BASE * m * (0.9 + 0.1 * smooth01((a - 4) / 14));
}

/** How wide the body is at each spine point: its own, swollen where the lizard lies inside. */
export function bodyWidths(t: number): number[] {
  const ins = inside(t);
  const away = travelled(t);
  const widths = SPINE.map((_, i) => {
    const d = i * STEP;
    if (ins <= 0) return BASE;
    // Back along the lump: the nose is deepest, the tail nearest the head.
    const a = ins - (d - LUMP_FRONT - away) / (SM * PACK);
    if (a < 0 || a > ins) return BASE;
    const nose = smooth01(a / 9) * (1 - smooth01((a - 100) / 16));
    return lerp(BASE, packedWidth(a), nose);
  });
  // Soften with a box blur, twice, so the swelling runs into the body like skin.
  const blur = (src: readonly number[]): number[] =>
    src.map((_, i) => {
      let sum = 0;
      for (let k = -5; k <= 5; k++) sum += src[Math.min(src.length - 1, Math.max(0, i + k))]!;
      return sum / 11;
    });
  return blur(blur(widths));
}

/** The belly shading and a highlight along a swollen stretch: soft strokes down its sides, so the lump reads round. */
function shadeLump(ctx: CanvasRenderingContext2D, widths: readonly number[]): void {
  ctx.save();
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  const side = (sign: number, shift: number, wk: number, colour: string, alpha: number): void => {
    for (let i = 1; i + 1 < SPINE.length; i++) {
      const w = widths[i]!;
      const swell = (w - BASE) / BASE;
      if (swell < 0.12) continue;
      const [p, q] = [SPINE[i - 1]!, SPINE[i + 1]!];
      const len = Math.hypot(q.x - p.x, q.y - p.y) || 1;
      const raw = { x: -(q.y - p.y) / len, y: (q.x - p.x) / len };
      // `sign` 1 is the side facing down and right, away from the light.
      const flip = (raw.x + raw.y >= 0 ? 1 : -1) * sign;
      const n = { x: raw.x * flip, y: raw.y * flip };
      const c = SPINE[i]!;
      const o = (w / 2) * shift;
      const r = SPINE[i + 1]!;
      const [nx, ny] = [c.x + n.x * o, c.y + n.y * o];
      ctx.strokeStyle = colour;
      ctx.globalAlpha = Math.min(1, swell * 1.4) * alpha;
      ctx.lineWidth = (w / 2) * wk;
      ctx.beginPath();
      ctx.moveTo(nx, ny);
      ctx.lineTo(r.x + n.x * o, r.y + n.y * o);
      ctx.stroke();
    }
  };
  side(1, 0.6, 0.36, '#2c1a10', 0.22);
  side(-1, 0.62, 0.3, '#fff2d0', 0.12);
  ctx.restore();
}

/** The head: stretched across by the gape, facing down, lunging with the heaves. */
export function drawHeadSprite(ctx: CanvasRenderingContext2D, cast: PythonCast, t: number): void {
  ctx.save();
  ctx.translate(HEAD_AT.x, HEAD_AT.y + lunge(t));
  ctx.rotate(Math.PI / 2);
  ctx.scale(1, gape(t));
  drawSprite(ctx, cast.heads[headPose(t)], boilAt(t), { x: 0, y: 0, scale: SP });
  ctx.restore();
}

export function drawPython(ctx: CanvasRenderingContext2D, cast: PythonCast, t: number): void {
  const boil = boilAt(t);
  const widths = bodyWidths(t);
  const pose: { spine: readonly Pt[]; widths: readonly number[]; along: number } = { spine: SPINE, widths, along: SP };
  drawBodyShadow(ctx, pose, BASE);
  drawBody(ctx, cast.strip, boil, pose);
  shadeLump(ctx, widths);
  ctx.save();
  ctx.translate(HEAD_AT.x, HEAD_AT.y + lunge(t));
  ctx.rotate(Math.PI / 2);
  const flick = tongue(t);
  if (flick > 0 && headPose(t) === 'shut') drawSprite(ctx, cast.tongue, boil, { x: PYTHON_ART.snout * SP, y: 0, scale: SP * (0.5 + 0.5 * flick) });
  // Soft shadow of the head on the mud.
  ctx.globalAlpha = 0.18;
  ctx.fillStyle = '#1b1008';
  ctx.beginPath();
  ctx.ellipse(8, 11, 28 * SP, 18 * SP * gape(t), 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
  drawHeadSprite(ctx, cast, t);
}

/** The mouth, in head-local art units: the lizard slips between the lips (x from `backX` to `frontX`), the jaws wrapping over its sides. */
export const MOUTH = { backX: 4, frontX: 26, halfWidth: 30 } as const;
