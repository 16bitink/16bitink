import { createRng } from '../../../src/logic/rng';
import { closed, type Draw, pt } from '../../../src/art/kit';
import type { Pt } from '../../../src/art/pen';
import type { SpriteArt } from '../../../src/art/types';
import { mix } from '../../../src/art/wash';
import { bilateral, ellipseAt, furEdge, glaze, skinWash } from '../../../src/art/critters/preyKit';
import { membraneOf, type Wing } from './batShape';

/**
 * The fruit bat's paint, from the series' fruit bat (boabats/fruitBat.ts,
 * after the game's bat): a lesser short-nosed fruit bat seen from the back,
 * nose at the origin facing +x. A warm brown body with a rusty-orange collar
 * over the shoulders, a dog-like head with a short muzzle and round nostrils,
 * small dark eyes with a catchlight, rounded ears rimmed pale, small feet
 * with five clawed toes and a narrow fringe of membrane between the legs.
 * The body is a baked sprite; the wings (thin, a little see-through, dark
 * brown membrane over long pale finger bones, a thumb claw at each wrist)
 * are painted live each frame, since they fold.
 */
export const BAT = {
  fur: '#7a5a42', furDeep: '#33241b', furLit: '#b48c68', collar: '#c0703a', collarLit: '#e09a5a',
  membrane: '#3a2620', membraneLit: '#c8784a', bone: '#c4a48a', ear: '#3e2c24', earRim: '#d9c4ae', earIn: '#8a5e4e',
  nose: '#3a2620', line: '#24170f',
} as const;

/** The coat lies back along the body; most hairs catch the light, a few are dark at their roots. */
const coat = { dir: (p: Pt) => Math.PI + p.y * 0.12, color: (_p: Pt, r: number) => (r < 0.55 ? BAT.furLit : r < 0.85 ? mix(BAT.fur, BAT.furLit, 0.4) : BAT.furDeep) };

/**
 * Fine fur, stroke by stroke straight onto the canvas (the pen's tapered
 * hairs come out as dots this short): each hair a soft curved line lying
 * back along the body, in the colour `tone` picks.
 */
function fur(d: Draw, shape: readonly Pt[], n: number, seed: number, len: number, width: number, tone: (r: number) => string, alpha: number): void {
  const { pen } = d;
  const { ctx } = pen;
  const rng = createRng(seed);
  const xs = shape.map((p) => p.x);
  const ys = shape.map((p) => p.y);
  const [x0, x1, y0, y1] = [Math.min(...xs), Math.max(...xs), Math.min(...ys), Math.max(...ys)];
  pen.clipped(shape, () => {
    ctx.save();
    ctx.lineCap = 'round';
    ctx.lineWidth = width;
    ctx.globalAlpha = alpha;
    for (let i = 0; i < n; i++) {
      const p = pt(x0 + rng() * (x1 - x0), y0 + rng() * (y1 - y0));
      const a = coat.dir(p) + (rng() - 0.5) * 0.5;
      const l = len * (0.6 + rng() * 0.8);
      const q = pt(p.x + Math.cos(a) * l, p.y + Math.sin(a) * l);
      const bend = (rng() - 0.5) * l * 0.5;
      ctx.strokeStyle = tone(rng());
      ctx.beginPath();
      ctx.moveTo(p.x, p.y);
      ctx.quadraticCurveTo((p.x + q.x) / 2 - Math.sin(a) * bend, (p.y + q.y) / 2 + Math.cos(a) * bend, q.x, q.y);
      ctx.stroke();
    }
    ctx.restore();
  });
}
const furTone = (r: number): string => (r < 0.45 ? BAT.furLit : r < 0.8 ? mix(BAT.fur, BAT.furLit, 0.5) : BAT.furDeep);

/** Small feet at the rump, seen from above: five toes with hooked claws (the wing's membrane runs to the ankle). */
function feet(d: Draw): void {
  const { pen } = d;
  for (const s of [-1, 1]) {
    const foot = ellipseAt(-18.2, s * 3.2, 1.2, 0.8, s * 0.5, 12);
    skinWash(d, foot, BAT.furDeep, '#1a120e');
    for (let i = 0; i < 5; i++) {
      const a = Math.PI + s * (0.25 - i * 0.17);
      const from = pt(-18.9 + Math.cos(a) * 0.2, s * 3.2 + (i - 2) * 0.32 * s);
      const to = pt(from.x + Math.cos(a) * 1.1, from.y + Math.sin(a) * 1.1);
      pen.hair([from, to, pt(to.x + 0.15, to.y + s * 0.3)], 0.2, d.ink, 0.95);
    }
  }
  // The narrow fringe of membrane between the legs, a stub of tail in it.
  const fringe = [pt(-16.6, -2.6), pt(-19.4, -1.6), pt(-20, 0), pt(-19.4, 1.6), pt(-16.6, 2.6)];
  pen.fill(fringe, BAT.membrane, 0.85);
  pen.stroke(fringe, 0.3, d.ink, 0.8, false);
  pen.hair([pt(-17.6, 0), pt(-19.2, 0)], 0.5, BAT.furDeep, 0.9);
}

function ears(d: Draw): void {
  const { pen } = d;
  for (const s of [-1, 1]) {
    const ear = ellipseAt(-5.4, s * 3.0, 2.1, 1.25, s * 0.62, 16);
    skinWash(d, ear, BAT.ear, '#1a120e');
    pen.clipped(ear, () => glaze(d, -5.2, s * 2.9, 1.2, 0.6, s * 0.62, BAT.earIn, 0.6));
    pen.stroke(closed(ear), 0.34, BAT.earRim, 0.85, false);
    pen.stroke(closed(ear), 0.18, d.ink, 0.9, false);
  }
}

function trunk(d: Draw): void {
  const { pen } = d;
  // Broad at the shoulders where the wings join, a narrower waist, round hips.
  const body = bilateral([pt(-5.8, 0), pt(-6.4, 2.6), pt(-7.6, 3.9), pt(-9.4, 4.3), pt(-11.6, 3.8), pt(-13.6, 3.3), pt(-15.6, 3.3), pt(-17.4, 2.6), pt(-18.5, 1.3), pt(-18.8, 0)]);
  skinWash(d, body, BAT.fur, BAT.furDeep, { at: pt(-10, -1.6), r: 4 }, 0.35);
  pen.clipped(body, () => {
    // The rusty mantle over the shoulders, lit on its top; the darker rump; a soft sheen down the spine.
    glaze(d, -8.2, 0, 3.6, 4.6, 0, BAT.collar, 0.8);
    glaze(d, -7.8, -1.4, 2.2, 2.2, 0, BAT.collarLit, 0.55);
    glaze(d, -12.5, -0.6, 4.6, 1.2, 0, BAT.furLit, 0.3);
    glaze(d, -17, 0.6, 2.6, 3, 0, BAT.furDeep, 0.4);
  });
  fur(d, body, 900, 8611, 0.9, 0.11, furTone, 0.5);
  fur(d, body, 260, 8615, 0.7, 0.08, () => '#f0d2a8', 0.35);
  pen.clipped(body, () => pen.crescent(body, pt(-0.5, -0.9), () => pen.fill(body, BAT.furDeep, 0.28)));
  furEdge(d, body, 0.32, 8621, 2, 0.45, 0.8);
}

/** The head from above: a short dog-like muzzle, the brow and crown furred, small dark eyes either side, round nostrils at the tip. */
function head(d: Draw): void {
  const { pen } = d;
  const shape = bilateral([pt(0.5, 0), pt(0.36, 0.42), pt(-0.2, 0.82), pt(-1.2, 1.22), pt(-2.4, 1.8), pt(-3.6, 2.5), pt(-4.9, 2.9), pt(-6.2, 2.8), pt(-7.0, 2.0), pt(-7.4, 0)]);
  skinWash(d, shape, BAT.fur, BAT.furDeep, { at: pt(-4.4, -0.8), r: 2.4 }, 0.4);
  pen.clipped(shape, () => {
    // The muzzle darker and short-furred, the brow lit.
    glaze(d, -0.4, 0, 1.8, 1.0, 0, BAT.furDeep, 0.6);
    glaze(d, -4.6, 0, 1.8, 1.4, 0, BAT.furLit, 0.35);
  });
  fur(d, shape, 320, 8631, 0.6, 0.09, furTone, 0.5);
  furEdge(d, shape, 0.34, 8641, 2, 0.35);
  // The muzzle's line, the round nostrils.
  pen.hair([pt(-0.5, 0), pt(-2, 0)], 0.16, d.ink, 0.4);
  for (const s of [-1, 1]) pen.fill(ellipseAt(0.15, s * 0.28, 0.2, 0.15, 0, 10), BAT.nose, 1);
  for (const s of [-1, 1]) {
    // Small, dark, glossy eyes (no whites), a lid's shade over the top, one catchlight.
    const c = pt(-2.8, s * 1.75);
    pen.fill(ellipseAt(c.x, c.y, 0.62, 0.5, 0, 14), BAT.furDeep, 0.9);
    pen.fill(ellipseAt(c.x, c.y, 0.46, 0.38, 0, 14), '#0b0807', 1);
    pen.fill(ellipseAt(c.x, c.y - s * 0.14, 0.46, 0.17, 0, 12), '#2a1d16', 0.55);
    pen.fill(ellipseAt(c.x + 0.14, c.y - s * 0.1, 0.1, 0.08, 0, 8), '#f0e6d4', 0.9);
  }
}

function drawBody(d: Draw): void {
  feet(d);
  trunk(d);
  ears(d);
  head(d);
}

export const BAT_BODY: SpriteArt<'body'> = { frame: 44, res: 18, poses: ['body'], draw: (d) => drawBody(d) };

/**
 * One wing, live: the membrane (a little see-through, glowing warm between
 * the fingers where the light comes through), its fine elastic fibres, the
 * long pale finger bones with a knuckle each, the thumb's hooked claw.
 * `warp` bends the membrane into the snake's lips where they hold it.
 */
export function drawWing(d: Draw, w: Wing, side: number, warp: (p: Pt) => Pt): void {
  const { pen } = d;
  // Bent point by point, so a line crossing the lips is gathered into them along its length, not just at its ends.
  const bend = (pts: readonly Pt[]): Pt[] => dense(pts, 0.4).map(warp);
  const shape = bend(membraneOf(w));
  const [sh, wr, d3, d4, d5, ft] = [w.shoulder, w.wrist, w.d3, w.d4, w.d5, w.foot].map(warp) as [Pt, Pt, Pt, Pt, Pt, Pt];
  pen.fill(shape, BAT.membrane, 0.86);
  pen.clipped(shape, () => {
    for (const [a, b] of [[d3, d4], [d4, d5], [wr, d3]] as const) {
      const c = pt((a.x + b.x + wr.x) / 3, (a.y + b.y + wr.y) / 3);
      glaze(d, c.x, c.y, 6.4, 3.8, Math.atan2(b.y - a.y, b.x - a.x), BAT.membraneLit, 0.42);
    }
    glaze(d, (sh.x + ft.x) / 2, (sh.y + ft.y) / 2, 4, 2.4, 0, '#140d0a', 0.5);
    const rng = createRng(9601 + side);
    for (let i = 0; i < 12; i++) {
      const t = 0.14 + i * 0.065;
      const tip = [d3, d4, d5][i % 3]!;
      const a = pt(sh.x - 1.6 + rng(), sh.y);
      pen.hair([pt(a.x + (tip.x - a.x) * t, a.y + (tip.y - a.y) * t), pt(a.x + (tip.x - a.x) * (t + 0.2), a.y + (tip.y - a.y) * (t + 0.2))], 0.12, BAT.membraneLit, 0.35);
    }
  });
  pen.stroke(closed(shape), 0.36, d.ink, 0.9, false);
  const bone = (pts: Pt[], wd: number): void => {
    const bent = bend(pts);
    pen.hair(bent, wd + 0.26, d.ink, 0.85);
    pen.hair(bent, wd, BAT.bone, 0.95);
  };
  bone([w.shoulder, w.elbow, w.wrist], 0.72);
  for (const tip of [w.d3, w.d4, w.d5]) {
    const mid = pt(w.wrist.x + (tip.x - w.wrist.x) * 0.55, w.wrist.y + (tip.y - w.wrist.y) * 0.55);
    bone([w.wrist, mid, tip], 0.4);
    const knuckle = warp(mid);
    pen.dot(knuckle.x, knuckle.y, 0.32, BAT.bone, 0.95);
  }
  // The thumb: a short digit off the wrist ending in a hooked claw.
  const thumb = pt(wr.x + 2.1, wr.y - side * 0.5);
  pen.hair([wr, thumb], 0.55, d.ink, 0.9);
  pen.hair([wr, thumb], 0.38, BAT.bone, 0.95);
  pen.hair([thumb, pt(thumb.x + 0.8, thumb.y - side * 0.05), pt(thumb.x + 1.0, thumb.y + side * 0.7)], 0.4, d.ink, 1);
  pen.fill(ellipseAt(sh.x + 0.4, sh.y * 0.9, 1.3, 1.1, 0, 12), BAT.fur, 0.9);
}

/** Points every ~`step` along a polyline. */
function dense(pts: readonly Pt[], step: number): Pt[] {
  const out: Pt[] = [pts[0]!];
  for (let i = 1; i < pts.length; i++) {
    const [a, b] = [pts[i - 1]!, pts[i]!];
    const n = Math.max(1, Math.ceil(Math.hypot(b.x - a.x, b.y - a.y) / step));
    for (let k = 1; k <= n; k++) out.push(pt(a.x + ((b.x - a.x) * k) / n, a.y + ((b.y - a.y) * k) / n));
  }
  return out;
}

/** The bat's silhouette for its shadow on the floor: both wings and the body. */
export function silhouette(wings: readonly Wing[]): Pt[][] {
  return [...wings.map((w) => membraneOf(w)), bilateral([pt(0.3, 0), pt(-3, 2.4), pt(-6, 3), pt(-10, 4), pt(-15, 3.4), pt(-18.6, 0)])];
}
