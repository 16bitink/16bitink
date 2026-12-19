import { INK } from '../../../src/art/palette';
import { PYTHON_ART } from '../../../src/art/chapters/jungleRivalsPython';
import { SNAKE_W } from '../../../src/art/types';
import { bakeSprite, bakeStrip, boilAt, drawBody, drawBodyShadow, drawSprite, type Pt, type Sprite, type Strip } from '../sprites';
import { lerp, ramp } from '../short';
import { badgerHalf, BD_K, headPose, headTurn, type HeadPose, insAt, LANE_Y, LIP_REST, lipAt, NOSE_A, PY_K, tongue, wriggleAt } from './story';

/**
 * The African rock python, from above, by the game's own rock python art
 * (chapters/jungleRivalsPython.ts): the strip along a track on the sand, its
 * head's three poses (shut, strike, open) on the front. The head is set by
 * its lip, so a change of pose never moves the mouth.
 */

/** Where each pose's lip (the snout or the jaws' far rim) is in front of the head's origin, art units. */
const LIP_ART: Readonly<Record<HeadPose, number>> = { shut: 24, strike: 30.7, open: 33.6 };
/** Behind the head's origin the head sprite is cropped from here (art units): past the skull, where the neck is the body's own. */
const CROP_ART = -15;
export const PY_W = SNAKE_W * PY_K;

export interface PythonCast {
  readonly strip: Strip;
  readonly head: Readonly<Record<HeadPose, Sprite>>;
  readonly tongue: Sprite;
}

export function bakePython(): PythonCast {
  return {
    strip: bakeStrip(PYTHON_ART, 5, 23),
    head: { shut: bakeSprite(PYTHON_ART.head, 'shut', 5, 301), strike: bakeSprite(PYTHON_ART.head, 'strike', 5, 302), open: bakeSprite(PYTHON_ART.head, 'open', 5, 303) },
    tongue: bakeSprite(PYTHON_ART.tongue, 'flick', 5, 304),
  };
}

// ---------------------------------------------------------------- the track

const STEP = 4;
const TRACK_LEN = 3000;
/** The coils' radius, px: the neck runs back a little, loops down and round below the lane, runs right, and loops down again. */
const COIL = { lead: 70, radius: 125, run: 430 } as const;

/**
 * The track the python lies on: straight along the lane in front of its
 * rest head (a < 0), then, behind (a > 0), an S of coils in the lower
 * half of the frame and off down to the left. The body follows it, so the
 * head's advance slides the coils on, as a real snake's.
 */
const TRACK: readonly Pt[] = (() => {
  const x0 = LIP_REST - LIP_ART.shut * PY_K;
  const pts: Pt[] = [];
  let p: Pt = { x: x0, y: LANE_Y };
  let phi = Math.PI;
  pts.push(p);
  const arc = (a: number): number => {
    const first = COIL.lead + COIL.radius * Math.PI;
    const second = first + COIL.run + COIL.radius * Math.PI;
    if (a < COIL.lead) return Math.PI;
    if (a < first) return Math.PI - (a - COIL.lead) / COIL.radius;
    if (a < first + COIL.run) return 0;
    if (a < second) return (a - first - COIL.run) / COIL.radius;
    return Math.PI;
  };
  for (let a = 0; a < TRACK_LEN; a += STEP) {
    phi = arc(a + STEP / 2);
    p = { x: p.x + Math.cos(phi) * STEP, y: p.y + Math.sin(phi) * STEP };
    pts.push(p);
  }
  return pts;
})();
export const HEAD_X0 = LIP_REST - LIP_ART.shut * PY_K;

/** The track's point `a` px behind the rest head (negative: ahead of it, on the lane). */
function trackAt(a: number): Pt {
  if (a <= 0) return { x: HEAD_X0 - a, y: LANE_Y };
  const f = Math.min(a, TRACK_LEN - STEP) / STEP;
  const i = Math.floor(f);
  const [p, q] = [TRACK[i]!, TRACK[i + 1]!];
  return { x: lerp(p.x, q.x, f - i), y: lerp(p.y, q.y, f - i) };
}

// ---------------------------------------------------------------- the lump

/** The badger inside is this much of its width where it shows under the skin, and the skin's thickness, px. */
const LUMP = 1.15;
const SKIN = 12;
/** Distance behind the head's origin where the bulge starts to ease in. */
const EASE_FROM = -CROP_ART * PY_K + 14;
const EASE_LEN = 100;
/** Hidden under the head, the badger lies deeper than the lips say: its broad shoulders show right behind the skull (art units). */
const DEEPER = 26;

/** The body's width at `d` px behind the head's origin, with the badger `ins` px inside the lips: its shape under the skin. */
function widthAt(d: number, ins: number, lip: number, wriggle: number, t: number): number {
  const behindLip = d + lip;
  const a = (ins - behindLip) / BD_K + DEEPER;
  if (ins <= 0 || a <= 0 || a > 67) return PY_W;
  const shape = (2 * badgerHalf(a) * BD_K * LUMP + SKIN) * (1 + wriggle * 0.07 * Math.sin(t * 34 + d * 0.02));
  const ease = ramp(d, EASE_FROM, EASE_FROM + EASE_LEN);
  return Math.max(PY_W, lerp(PY_W, shape, ease));
}

// ---------------------------------------------------------------- one frame

export interface PythonLay {
  readonly spine: readonly Pt[];
  readonly widths: readonly number[];
  readonly origin: Pt;
  readonly heading: number;
  readonly pose: HeadPose;
  /** How much the jaws are stretched across round the badger, 1 = as drawn. */
  readonly widen: number;
}

/** The python at time t: its spine from the head's origin back, its widths, the head's place. */
export function pythonAt(t: number): PythonLay {
  const pose = headPose(t);
  const lip = lipAt(t);
  const originX = lip - LIP_ART[pose] * PY_K;
  const advance = originX - HEAD_X0;
  const ins = insAt(t);
  const wr = wriggleAt(t);
  // The coil gathers (the head sinks back along the track) as the python rears to strike.
  const spine: Pt[] = [];
  const widths: number[] = [];
  const sway = 6 * wr * Math.sin(t * 29);
  for (let d = 0; d <= 1700; d += STEP) {
    const p = trackAt(d - advance);
    spine.push({ x: p.x, y: p.y + sway * Math.min(1, d / 200) * (d < 700 ? 1 : 0) });
    widths.push(widthAt(d, ins, lip - originX, wr, t));
  }
  const ahead = spine[0]!;
  const back = spine[4]!;
  const heading = Math.atan2(ahead.y - back.y, ahead.x - back.x) + headTurn(t);
  return { spine, widths, origin: ahead, heading, pose, widen: 1 + 0.3 * ramp(ins, 60, 260) };
}

/** The edges of the body between spine indices, left then right (the body is straight at the head). */
function edgesOf(lay: PythonLay, from: number, to: number): { left: Pt[]; right: Pt[] } {
  const left: Pt[] = [];
  const right: Pt[] = [];
  for (let i = from; i <= to; i++) {
    const a = lay.spine[Math.max(0, i - 1)]!;
    const c = lay.spine[Math.min(lay.spine.length - 1, i + 1)]!;
    const len = Math.hypot(a.x - c.x, a.y - c.y) || 1;
    const [nx, ny] = [-(a.y - c.y) / len, (a.x - c.x) / len];
    const h = lay.widths[i]! / 2;
    const p = lay.spine[i]!;
    left.push({ x: p.x + nx * h, y: p.y + ny * h });
    right.push({ x: p.x - nx * h, y: p.y - ny * h });
  }
  return { left, right };
}

/** Belly shading over the swollen part: lit along the top, deep along the underside, so the lump reads as round. */
function drawLumpShading(ctx: CanvasRenderingContext2D, lay: PythonLay): void {
  const swollen = lay.widths.map((w, i) => (w > PY_W + 8 ? i : -1)).filter((i) => i >= 0);
  if (swollen.length < 4) return;
  const [first, last] = [swollen[0]!, swollen[swollen.length - 1]!];
  const biggest = Math.max(...lay.widths) - PY_W;
  const { left, right } = edgesOf(lay, first, last);
  const outline = [...left, ...[...right].reverse()];
  const ys = outline.map((p) => p.y);
  const [top, bottom] = [Math.min(...ys), Math.max(...ys)];
  const g = ctx.createLinearGradient(0, top, 0, bottom);
  g.addColorStop(0, 'rgba(255,240,196,0.30)');
  g.addColorStop(0.35, 'rgba(255,240,196,0)');
  g.addColorStop(0.65, 'rgba(70,32,12,0)');
  g.addColorStop(1, 'rgba(70,32,12,0.46)');
  ctx.save();
  ctx.globalAlpha = ramp(biggest, 0, 50);
  ctx.beginPath();
  outline.forEach((p, i) => (i === 0 ? ctx.moveTo(p.x, p.y) : ctx.lineTo(p.x, p.y)));
  ctx.closePath();
  ctx.fillStyle = g;
  ctx.fill();
  ctx.lineJoin = 'round';
  ctx.lineWidth = 3.2;
  ctx.strokeStyle = INK;
  for (const side of [left, right]) {
    ctx.beginPath();
    side.forEach((p, i) => (i === 0 ? ctx.moveTo(p.x, p.y) : ctx.lineTo(p.x, p.y)));
    ctx.stroke();
  }
  ctx.restore();
}

/** The python's soft shadow on the sand, with a rounded nose out under the head so it never ends in a flat edge. */
export function drawPythonShadow(ctx: CanvasRenderingContext2D, lay: PythonLay): void {
  const n = 30;
  const [ux, uy] = [Math.cos(lay.heading), Math.sin(lay.heading)];
  const nose = Array.from({ length: n }, (_, i) => {
    const s = (n - i) * STEP;
    const k = 1 - s / (n * STEP);
    return { p: { x: lay.spine[0]!.x + ux * s, y: lay.spine[0]!.y + uy * s }, w: PY_W * Math.sqrt(Math.max(0, 1 - (1 - k) ** 2)) };
  });
  drawBodyShadow(ctx, { spine: [...nose.map((q) => q.p), ...lay.spine], widths: [...nose.map((q) => q.w), ...lay.widths], along: PY_K }, PY_W);
}

export function drawPythonBody(ctx: CanvasRenderingContext2D, cast: PythonCast, lay: PythonLay, boil: number): void {
  drawBody(ctx, cast.strip, boil, { spine: lay.spine, widths: lay.widths, along: PY_K });
  drawLumpShading(ctx, lay);
}

/** The head, its back cropped at the neck, set on the lay's origin by its lip. */
export function drawPythonHead(ctx: CanvasRenderingContext2D, cast: PythonCast, lay: PythonLay, boil: number, t: number): void {
  const sprite = cast.head[lay.pose];
  const canvas = sprite.frames[boil % sprite.frames.length]!;
  const half = canvas.width / 2;
  const cropPx = half + CROP_ART * sprite.res;
  ctx.save();
  ctx.translate(lay.origin.x, lay.origin.y);
  ctx.rotate(lay.heading);
  const k = PY_K / sprite.res;
  ctx.drawImage(canvas, cropPx, 0, canvas.width - cropPx, canvas.height, CROP_ART * PY_K, -half * k * lay.widen, (canvas.width - cropPx) * k, canvas.height * k * lay.widen);
  ctx.restore();
  const flick = lay.pose === 'shut' ? tongue(t) : 0;
  if (flick > 0) {
    const root = { x: lay.origin.x + Math.cos(lay.heading) * LIP_ART.shut * PY_K, y: lay.origin.y + Math.sin(lay.heading) * LIP_ART.shut * PY_K };
    drawSprite(ctx, cast.tongue, boil, { x: root.x, y: root.y, scale: PY_K * (0.4 + 0.6 * flick), rotation: lay.heading });
  }
}

/** The lip's position and heading, for effects. */
export const lipPoint = (lay: PythonLay): Pt => ({
  x: lay.origin.x + Math.cos(lay.heading) * LIP_ART[lay.pose] * PY_K,
  y: lay.origin.y + Math.sin(lay.heading) * LIP_ART[lay.pose] * PY_K,
});
export { boilAt, NOSE_A };
