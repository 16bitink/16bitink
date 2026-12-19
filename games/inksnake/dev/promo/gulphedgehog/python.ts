import { PYTHON_ART } from '../../../src/art/chapters/jungleRivalsPython';
import { INK } from '../../../src/art/palette';
import { drawBody, drawBodyShadow, bakeSprite, bakeStrip, drawSprite, type Pt, type Sprite, type Strip } from '../sprites';
import { headD, HEAD0, type PyPose, pyPose, PY_SCALE, shake, tongue } from './story';

/** The African rock python: the game's rock python art (jungleRivalsPython.ts), its head from above and its body laid along a path that bends up out of the frame. */

export interface PythonCast {
  readonly strip: Strip;
  readonly heads: Readonly<Record<PyPose, Sprite>>;
  readonly tongue: Sprite;
}

export function bakePython(): PythonCast {
  const heads = (p: PyPose): Sprite => bakeSprite(PYTHON_ART.head, p, 7, 400);
  return {
    strip: bakeStrip(PYTHON_ART, 8, 23),
    heads: { shut: heads('shut'), open: heads('open'), strike: heads('strike') },
    tongue: bakeSprite(PYTHON_ART.tongue, 'flick', 8, 420),
  };
}

const STEP = 6;
const LENGTH = 2300;
const WIDTH = 24 * PY_SCALE;

/** The path's turn from heading west, radians, at `s` px behind the rest head: straight, then up and away. */
const turnAt = (s: number): number => 1.0 * smooth01((s - 20) / 420);
const smooth01 = (u: number): number => {
  const c = Math.max(0, Math.min(1, u));
  return c * c * (3 - 2 * c);
};

/** Points of the rest path at s = 0, STEP, … (heading west, then turning towards the top of the frame). */
const PATH: readonly Pt[] = (() => {
  const out: Pt[] = [HEAD0];
  for (let s = STEP; s <= LENGTH; s += STEP) {
    const q = out[out.length - 1]!;
    const a = Math.PI + turnAt(s - STEP / 2);
    out.push({ x: q.x + Math.cos(a) * STEP, y: q.y + Math.sin(a) * STEP });
  }
  return out;
})();

export interface PythonShape {
  readonly spine: readonly Pt[];
  readonly head: Pt;
  readonly angle: number;
}

/** The spine from the head (`headD` px forward of rest) back, with the head's shake carried down it. */
export function pythonShape(t: number): PythonShape {
  const d = headD(t);
  const sh = shake(t);
  const spine: Pt[] = [];
  const fwd = Math.max(0, Math.ceil(d / STEP));
  const back = Math.max(0, Math.ceil(-d / STEP));
  for (let k = fwd; k >= 1; k--) spine.push({ x: HEAD0.x + k * STEP, y: HEAD0.y });
  for (let i = back; i < PATH.length; i++) spine.push(PATH[i]!);
  // The first point sits exactly on the head's reach; the rest keeps its rhythm.
  const first = { x: HEAD0.x + d, y: HEAD0.y };
  const pts = [first, ...spine.slice(1)];
  const lat = 40 * sh;
  const shaken = pts.map((p, i) => {
    const run = i * STEP;
    return { x: p.x, y: p.y + lat * Math.exp(-run / 240) };
  });
  return { spine: shaken, head: shaken[0]!, angle: 0.32 * sh };
}

/** The body's shadow, run on under the head and softened so it has no hard end. */
export function drawPythonShadow(ctx: CanvasRenderingContext2D, s: PythonShape): void {
  const lead = Array.from({ length: 16 }, (_, i) => ({ x: s.head.x + (16 - i) * STEP, y: s.head.y }));
  const spine = [...lead, ...s.spine];
  ctx.save();
  ctx.filter = 'blur(7px)';
  drawBodyShadow(ctx, { spine, widths: spine.map(() => WIDTH), along: PY_SCALE }, WIDTH);
  ctx.restore();
}

/** The jaw bones' spines (head art units, the upper jaw's side; the lower is its mirror) and their widths, as jungleRivalsPython.ts has them. */
const JAWS: Readonly<Record<'open' | 'strike', { readonly spine: readonly Pt[]; readonly w0: number; readonly w1: number }>> = {
  open: { spine: [{ x: -7, y: 13.2 }, { x: 4, y: 20.4 }, { x: 20, y: 21.4 }, { x: 32, y: 13.2 }], w0: 4.2, w1: 1.8 },
  strike: { spine: [{ x: -4.5, y: 12.8 }, { x: 7, y: 16.4 }, { x: 19.5, y: 15.8 }, { x: 29.5, y: 8.6 }], w0: 4, w1: 1.7 },
};

function catmull(pts: readonly Pt[], per = 10): Pt[] {
  const out: Pt[] = [];
  for (let i = 0; i < pts.length - 1; i++) {
    const [p0, p1, p2, p3] = [pts[Math.max(0, i - 1)]!, pts[i]!, pts[i + 1]!, pts[Math.min(pts.length - 1, i + 2)]!];
    for (let k = 0; k < per; k++) {
      const u = k / per;
      const f = (a: number, b: number, c: number, d: number): number => 0.5 * (2 * b + (-a + c) * u + (2 * a - 5 * b + 4 * c - d) * u * u + (-a + 3 * b - 3 * c + d) * u * u * u);
      out.push({ x: f(p0.x, p1.x, p2.x, p3.x), y: f(p0.y, p1.y, p2.y, p3.y) });
    }
  }
  out.push(pts[pts.length - 1]!);
  return out;
}

/** Each jaw as a polygon (art units), a little wider than its bone. */
function jawPolygons(pose: 'open' | 'strike'): Pt[][] {
  const j = JAWS[pose];
  const line = catmull(j.spine);
  return [1, -1].map((side) => {
    const n = line.length;
    const edge = (sign: number): Pt[] => line.map((p, i) => {
      const a = line[Math.max(0, i - 1)]!;
      const b = line[Math.min(n - 1, i + 1)]!;
      const len = Math.hypot(b.x - a.x, b.y - a.y) || 1;
      const half = (j.w0 + (j.w1 - j.w0) * (i / (n - 1))) / 2 + 1.1;
      return { x: p.x + (-(b.y - a.y) / len) * half * sign, y: (p.y + ((b.x - a.x) / len) * half * sign) };
    });
    const [e1, e2] = [edge(1), edge(-1)];
    return [...e1, ...[...e2].reverse()].map((p) => ({ x: p.x, y: p.y * side }));
  });
}

/** The jaws drawn again over whatever is in the mouth: the bones and lips wrap over it. */
export function drawJawsOver(ctx: CanvasRenderingContext2D, cast: PythonCast, t: number, boil: number, s: PythonShape): void {
  const pose = pyPose(t);
  if (pose === 'shut') return;
  ctx.save();
  ctx.translate(s.head.x, s.head.y);
  ctx.rotate(s.angle);
  ctx.scale(PY_SCALE, PY_SCALE);
  ctx.beginPath();
  for (const poly of jawPolygons(pose)) {
    poly.forEach((p, i) => (i === 0 ? ctx.moveTo(p.x, p.y) : ctx.lineTo(p.x, p.y)));
    ctx.closePath();
  }
  ctx.clip();
  drawSprite(ctx, cast.heads[pose], boil, { x: 0, y: 0, scale: 1 });
  ctx.restore();
}

export function drawPythonBody(ctx: CanvasRenderingContext2D, cast: PythonCast, t: number, boil: number, s: PythonShape): void {
  drawBody(ctx, cast.strip, boil, { spine: s.spine, widths: s.spine.map(() => WIDTH), along: PY_SCALE, offset: -headD(t) / PY_SCALE });
}

/** The tongue (mouth shut only), then the head. */
export function drawPythonHead(ctx: CanvasRenderingContext2D, cast: PythonCast, t: number, boil: number, s: PythonShape): void {
  const pose = pyPose(t);
  const out = pose === 'shut' ? tongue(t) : 0;
  const dir = { x: Math.cos(s.angle), y: Math.sin(s.angle) };
  if (out > 0) {
    const reach = PYTHON_ART.snout * PY_SCALE - (1 - out) * 15 * PY_SCALE;
    drawSprite(ctx, cast.tongue, boil, { x: s.head.x + dir.x * reach, y: s.head.y + dir.y * reach, scale: PY_SCALE * 0.95, rotation: s.angle });
  }
  drawSprite(ctx, cast.heads[pose], boil, { x: s.head.x, y: s.head.y, scale: PY_SCALE, rotation: s.angle });
  void INK;
}
