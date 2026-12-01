import { drawBody, type BodyPose, type Pt, type Strip } from '../sprites';
import { NECK_W } from './story';

/**
 * The skin over the swallowed tokay: the game's strip, stretched. The
 * flying snake's scales sit on black skin, so where the body swells round
 * the meal they spread apart and the black between them widens (the
 * stretch darkens), and the smooth, tight skin catches a long sharp light
 * along the top of the lump.
 */

/** One place on the body: its spine point on screen, the way up, and its place along the gecko. */
export interface SkinPlace {
  readonly a: number;
  readonly p: Pt;
  /** Unit vector to the top side, screen px per world unit included. */
  readonly up: Pt;
  readonly top: number;
  readonly bottom: number;
}

/** Where the lip is along the gecko while the jaws are round it, and how much of one there is (1 .. 0). */
export interface LipFade {
  readonly a: number;
  readonly alpha: number;
}

const stretchOf = (s: SkinPlace): number => Math.max(0, (s.top + s.bottom) / NECK_W - 1);

function quad(ctx: CanvasRenderingContext2D, s: SkinPlace, e: SkinPlace, fs: number, fe: number, gs: number, ge: number): void {
  ctx.beginPath();
  ctx.moveTo(s.p.x + s.up.x * s.top * fs, s.p.y + s.up.y * s.top * fs);
  ctx.lineTo(e.p.x + e.up.x * e.top * fe, e.p.y + e.up.y * e.top * fe);
  ctx.lineTo(e.p.x - e.up.x * e.bottom * ge, e.p.y - e.up.y * e.bottom * ge);
  ctx.lineTo(s.p.x - s.up.x * s.bottom * gs, s.p.y - s.up.y * s.bottom * gs);
  ctx.closePath();
}

/** The body strip and, over a swallowed gecko, its darkened stretch and the light along the lump. The caller has clipped to the body's outline. */
export function drawSkin(ctx: CanvasRenderingContext2D, strip: Strip, boil: number, pose: BodyPose, body: readonly SkinPlace[], size: number, zoom: number, lip: LipFade): void {
  drawBody(ctx, strip, boil, pose);
  if (size <= 0.05) return;
  ctx.save();
  const shown = (a: number): number => 1 - lip.alpha * (1 - Math.min(1, Math.max(0, (lip.a - a - 10) / 120)));
  for (let i = 0; i + 2 < body.length; i += 2) {
    const [s, e] = [body[i]!, body[i + 2]!];
    const k = Math.min(1, stretchOf(s) * 0.8) * shown(s.a);
    if (k < 0.02) continue;
    ctx.fillStyle = `rgba(6,9,8,${0.5 * k})`;
    quad(ctx, s, e, 1, 1, 1, 1);
    ctx.fill();
    // The tight skin's light: a sharp band along the top of the lump, and a softer one under it.
    ctx.fillStyle = `rgba(214,236,170,${0.22 * k})`;
    quad(ctx, s, e, 0.86, 0.86, -0.3, -0.3);
    ctx.fill();
    ctx.fillStyle = `rgba(255,255,236,${0.5 * k})`;
    quad(ctx, s, e, 0.8, 0.8, -0.66, -0.66);
    ctx.fill();
  }
  ctx.restore();
  void zoom;
}
