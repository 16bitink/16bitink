import { EGG_PAINT } from '../../../src/art/chapters/savannaSnakePaint';
import { drawBody, type BodyPose, type Pt, type Strip } from '../sprites';
import { NECK_W } from './story';

/**
 * The skin stretched over the egg: the game's strip, and where the body is
 * pulled wider than its own girth the scales part, small keeled islands in
 * their rows (the back's chevrons and the flank bars still on them) over the
 * pale skin between, as a real egg-eater's neck round an egg.
 */

/** One place on the body: its spine point on screen, the way up (a unit, times screen px per world unit), how far behind the tip it is, and its half widths (world). */
export interface SkinPlace {
  readonly d: number;
  readonly p: Pt;
  readonly up: Pt;
  readonly top: number;
  readonly bottom: number;
}

const E = EGG_PAINT;
const BARE = '232,221,203';
/** Scale rows round the side we see, and a scale's size along and across (world units, as on the slim neck). */
const ROWS = 9;
const SCALE_ALONG = 18;
const HALF_LONG = 9;
const HALF_WIDE = 6.4;
/** The back's chevrons and the flank bars repeat this often along the body (world units). */
const MARK_PERIOD = 150;

/** How far the skin is pulled here, 0 its own girth .. 1 well stretched. */
const stretchOf = (s: SkinPlace): number => Math.max(0, Math.min(1, ((s.top + s.bottom) / NECK_W - 1.12) / 0.9));

function scaleColour(d: number, f: number, k: number): string {
  const phase = (((d / MARK_PERIOD) % 1) + 1) % 1;
  if (f > 0.86) return '#e9e1cf';
  if (f < 0.5 && Math.abs(phase - 0.5 + (0.5 - f) * 0.35) < 0.16) return k % 3 ? E.mark : E.markLit;
  if (f > 0.62 && f < 0.8 && Math.abs(((phase + 0.5) % 1) - 0.5) < 0.07) return E.mark;
  return ['#9c8b72', '#a39176', '#8f8371', '#a8865e'][k % 4]!;
}

function drawScale(ctx: CanvasRenderingContext2D, c: Pt, fwd: Pt, up: Pt, zoom: number, colour: string, alpha: number): void {
  const f = { x: fwd.x * HALF_LONG, y: fwd.y * HALF_LONG };
  const u = { x: up.x * HALF_WIDE, y: up.y * HALF_WIDE };
  ctx.globalAlpha = alpha;
  ctx.fillStyle = colour;
  ctx.beginPath();
  ctx.moveTo(c.x + f.x, c.y + f.y);
  ctx.lineTo(c.x + u.x * 0.9, c.y + u.y * 0.9);
  ctx.lineTo(c.x - f.x, c.y - f.y);
  ctx.lineTo(c.x - u.x * 0.9, c.y - u.y * 0.9);
  ctx.closePath();
  ctx.fill();
  ctx.lineWidth = 0.9 * zoom;
  ctx.strokeStyle = 'rgba(29,20,13,0.55)';
  ctx.stroke();
  // The keel down its middle catches the light.
  ctx.lineWidth = 0.8 * zoom;
  ctx.strokeStyle = 'rgba(244,236,214,0.5)';
  ctx.beginPath();
  ctx.moveTo(c.x + f.x * 0.7, c.y + f.y * 0.7);
  ctx.lineTo(c.x - f.x * 0.5, c.y - f.y * 0.5);
  ctx.stroke();
}

/** The pale skin between the parted scales, in bands across the body. */
function paleBands(ctx: CanvasRenderingContext2D, body: readonly SkinPlace[], alpha: number): void {
  for (let i = 0; i + 2 < body.length; i += 2) {
    const [s, e] = [body[i]!, body[i + 2]!];
    const pale = alpha * Math.min(0.92, 1.1 * stretchOf(s));
    if (pale < 0.01) continue;
    const hi = { x: s.p.x + s.up.x * s.top, y: s.p.y + s.up.y * s.top };
    const lo = { x: s.p.x - s.up.x * s.bottom, y: s.p.y - s.up.y * s.bottom };
    const g = ctx.createLinearGradient(hi.x, hi.y, lo.x, lo.y);
    g.addColorStop(0, `rgba(${BARE},${pale * 0.75})`);
    g.addColorStop(0.35, `rgba(${BARE},${pale})`);
    g.addColorStop(0.8, `rgba(${BARE},${pale * 0.9})`);
    g.addColorStop(1, `rgba(200,186,166,${pale * 0.8})`);
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.moveTo(hi.x, hi.y);
    ctx.lineTo(e.p.x + e.up.x * e.top, e.p.y + e.up.y * e.top);
    ctx.lineTo(e.p.x - e.up.x * e.bottom, e.p.y - e.up.y * e.bottom);
    ctx.lineTo(lo.x, lo.y);
    ctx.closePath();
    ctx.fill();
  }
}

/** The scales in their rows, spaced out round the swelling. */
function partedScales(ctx: CanvasRenderingContext2D, body: readonly SkinPlace[], zoom: number, alpha: number): void {
  const step = body.length > 1 ? Math.abs(body[1]!.d - body[0]!.d) : 4;
  const every = Math.max(1, Math.round(SCALE_ALONG / step));
  ctx.save();
  ctx.lineJoin = 'round';
  for (let i = 0; i + 1 < body.length; i += 1) {
    const s = body[i]!;
    const col = Math.round(s.d / step);
    const k = stretchOf(s) * alpha;
    if (k < 0.02) continue;
    const len = Math.hypot(s.up.x, s.up.y) || 1;
    const up = { x: s.up.x / len, y: s.up.y / len };
    const fwd = { x: up.y, y: -up.x };
    for (let j = 0; j < ROWS; j++) {
      // Rows stagger: each takes every `every`th place, offset by half on odd rows.
      if ((col + (j % 2) * Math.floor(every / 2)) % every !== 0) continue;
      const f = (j + 0.5) / ROWS;
      const h = s.top - f * (s.top + s.bottom);
      const c = { x: s.p.x + s.up.x * h, y: s.p.y + s.up.y * h };
      drawScale(ctx, c, { x: fwd.x * zoom, y: fwd.y * zoom }, { x: up.x * zoom, y: up.y * zoom }, zoom, scaleColour(s.d, f, col + j), Math.min(1, k * 1.4));
    }
  }
  ctx.restore();
}

/** The body strip and, wherever it is stretched, its parted scales over pale skin. The caller has clipped to the body's outline. */
export function drawSkin(ctx: CanvasRenderingContext2D, strip: Strip, boil: number, pose: BodyPose, body: readonly SkinPlace[], zoom: number, alpha: number): void {
  drawBody(ctx, strip, boil, pose);
  if (alpha <= 0 || !body.some((s) => stretchOf(s) > 0)) return;
  ctx.save();
  paleBands(ctx, body, alpha);
  partedScales(ctx, body, zoom, alpha);
  ctx.restore();
}
