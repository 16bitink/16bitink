import { ramp } from '../short';
import { drawBody, type BodyPose, type Pt, type Strip } from '../sprites';

/**
 * The skin over the swallowed piranha: the game's strip, stretched pale over
 * its deep body, the scale rows pulled apart into pale lines, the ridge
 * catching the light, and its red belly glowing faintly through.
 */

/** One place on the body: its spine point on screen, the way up, and its place along the fish. */
export interface SkinPlace {
  readonly a: number;
  readonly p: Pt;
  /** Unit vector to the lump's top, screen px per world unit included. */
  readonly up: Pt;
  readonly top: number;
  readonly bottom: number;
}

const STRETCHED = '220,216,132';
/** Where the fish is deepest, along it. */
const DEEPEST = 330;

/** Body places run from the rim back, so `a` falls along them. */
function placeAt(body: readonly SkinPlace[], a: number): SkinPlace | null {
  const first = body[0]!;
  const last = body[body.length - 1]!;
  if (a > first.a || a < last.a) return null;
  const i = Math.min(body.length - 1, Math.max(0, Math.round(((first.a - a) / (first.a - last.a)) * (body.length - 1))));
  return body[i]!;
}

function paleOver(ctx: CanvasRenderingContext2D, body: readonly SkinPlace[], zoom: number, alpha: number): void {
  // In strips across the body, each as pale as the skin there is stretched, over a soft edge top and bottom.
  for (let i = 0; i + 2 < body.length; i += 2) {
    const [s, e] = [body[i]!, body[i + 2]!];
    const stretch = (s.top + s.bottom) / 150 - 1;
    const pale = alpha * Math.min(0.46, 0.3 * Math.max(0, stretch));
    if (pale < 0.01) continue;
    const hi = { x: s.p.x + s.up.x * s.top, y: s.p.y + s.up.y * s.top };
    const lo = { x: s.p.x - s.up.x * s.bottom, y: s.p.y - s.up.y * s.bottom };
    const g = ctx.createLinearGradient(hi.x, hi.y, lo.x, lo.y);
    g.addColorStop(0, `rgba(${STRETCHED},${pale * 0.35})`);
    g.addColorStop(0.3, `rgba(${STRETCHED},${pale})`);
    g.addColorStop(0.65, `rgba(${STRETCHED},${pale * 0.8})`);
    g.addColorStop(1, `rgba(${STRETCHED},0)`);
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.moveTo(hi.x, hi.y);
    ctx.lineTo(e.p.x + e.up.x * e.top, e.p.y + e.up.y * e.top);
    ctx.lineTo(e.p.x - e.up.x * e.bottom, e.p.y - e.up.y * e.bottom);
    ctx.lineTo(lo.x, lo.y);
    ctx.closePath();
    ctx.fill();
  }
  // The ridge of the lump catches the light.
  const crown = placeAt(body, DEEPEST);
  if (!crown) return;
  const c = { x: crown.p.x + crown.up.x * crown.top * 0.62, y: crown.p.y + crown.up.y * crown.top * 0.62 };
  ctx.save();
  ctx.translate(c.x, c.y);
  ctx.rotate(Math.atan2(crown.up.y, crown.up.x) + Math.PI / 2);
  ctx.scale(1, 0.36);
  const r = 190 * zoom;
  const shine = ctx.createRadialGradient(0, 0, 0, 0, 0, r);
  shine.addColorStop(0, `rgba(255,252,222,${0.3 * alpha})`);
  shine.addColorStop(1, 'rgba(255,252,222,0)');
  ctx.fillStyle = shine;
  ctx.fillRect(-r, -r, 2 * r, 2 * r);
  ctx.restore();
}

/** The gaps between the scale rows, pulled wide: pale lines following the bulge, as far apart as it's stretched. */
function spreadRows(ctx: CanvasRenderingContext2D, body: readonly SkinPlace[], zoom: number, alpha: number): void {
  ctx.save();
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  for (const f of [-0.72, -0.4, -0.08, 0.24, 0.56]) {
    ctx.beginPath();
    let open = false;
    for (const s of body) {
      const stretch = Math.min(1, Math.max(0, (s.top + s.bottom) / 150 - 1.1) * 2);
      if (stretch <= 0.05) {
        open = false;
        continue;
      }
      const h = f > 0 ? f * s.top : f * s.bottom;
      const q = { x: s.p.x + s.up.x * h, y: s.p.y + s.up.y * h };
      if (open) ctx.lineTo(q.x, q.y);
      else ctx.moveTo(q.x, q.y);
      open = true;
    }
    ctx.strokeStyle = `rgba(236,232,180,${0.42 * alpha})`;
    ctx.lineWidth = 5 * zoom;
    ctx.stroke();
    ctx.strokeStyle = `rgba(40,44,14,${0.22 * alpha})`;
    ctx.lineWidth = 2 * zoom;
    ctx.stroke();
  }
  ctx.restore();
}

/** Its red-orange belly, one soft glow showing through the stretched skin low on the bulge. */
function bellyGlow(ctx: CanvasRenderingContext2D, body: readonly SkinPlace[], zoom: number, alpha: number): void {
  const at = placeAt(body, DEEPEST + 40);
  if (!at) return;
  const c = { x: at.p.x - at.up.x * at.bottom * 0.5, y: at.p.y - at.up.y * at.bottom * 0.5 };
  ctx.save();
  ctx.translate(c.x, c.y);
  ctx.rotate(Math.atan2(at.up.y, at.up.x) + Math.PI / 2);
  ctx.scale(1, 0.42);
  const r = 230 * zoom;
  const g = ctx.createRadialGradient(0, 0, 0, 0, 0, r);
  g.addColorStop(0, `rgba(236,104,52,${0.42 * alpha})`);
  g.addColorStop(0.55, `rgba(226,96,48,${0.2 * alpha})`);
  g.addColorStop(1, 'rgba(226,96,48,0)');
  ctx.fillStyle = g;
  ctx.fillRect(-r, -r, 2 * r, 2 * r);
  ctx.restore();
}

/** The body strip and, over a swallowed fish, its pale stretched skin; once it's down (`round`), the spread scale rows and its belly's glow. The caller has clipped to the body's outline. */
export function drawSkin(ctx: CanvasRenderingContext2D, strip: Strip, boil: number, pose: BodyPose, body: readonly SkinPlace[], size: number, zoom: number, round: number): void {
  drawBody(ctx, strip, boil, pose);
  const shown = body.filter((b) => b.a > 120 && b.a < 760);
  const alpha = ramp(size, 0.25, 0.8);
  if (shown.length < 8 || alpha <= 0) return;
  paleOver(ctx, shown, zoom, alpha);
  if (round <= 0) return;
  spreadRows(ctx, shown, zoom, alpha * round);
  bellyGlow(ctx, shown, zoom, alpha * round);
}
