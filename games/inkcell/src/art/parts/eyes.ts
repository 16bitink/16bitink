import { CYTO, PART_WASH, SHINE } from '../palette';
import { INK, type Pt } from '../pen';
import { ellipseU, LINE, pts, type PartArt, type PartKit } from './kit';

/**
 * Eyespots give cells their faces (as the menu painting's Speck): a dark
 * glossy pupil with two highlights. The drawing is centred on the eye (not
 * on the membrane: compose sets it EYE_INSET inside). Frames 0–2 are the open
 * boil, 3 half shut, 4 shut. `side` = which side of the axis it sits on, so
 * brows and lids go on the outer side and the light comes from the same way
 * on both eyes.
 */

export const EYE_FRAMES = { open: 3, half: 3, shut: 4, count: 5 } as const;
/** How far inside the membrane the eye centre sits, in eye radii past the radius itself. */
export const EYE_INSET = 1.4;
/** Pupil height / catalogue size. */
const PUPIL = { rx: 0.82, ry: 1 } as const;

const lidCurve = (k: PartKit, r: number, side: number, open: number): Pt[] =>
  Array.from({ length: 13 }, (_, i) => {
    const t = -1 + (i / 12) * 2;
    return k.p(t * r * 1.05, side * (r * (1 - 2 * open) - (1 - t * t) * r * 0.25 * (open > 0.5 ? -1 : 1)));
  });

function lid(k: PartKit, r: number, side: number, open: number): void {
  // Paper-coloured lid over the outer part of the eye, its edge inked.
  const edge = lidCurve(k, r, side, open);
  const cap = [...edge, k.p(r * 1.2, side * r * 1.3), k.p(-r * 1.2, side * r * 1.3)];
  k.pen.clipped(ellipseU(k, 0, 0, r * PUPIL.rx * 1.08, r * 1.08, 28), () => {
    k.pen.fill(cap, CYTO, 1);
    k.pen.fill(cap, PART_WASH.flesh.wash, 0.4);
    k.pen.hatch(cap, 1.6, 0.3, 0.4, { alpha: 0.4 });
  });
  k.pen.stroke(edge, LINE.detail * 1.4, INK, 1, false);
}

function brow(k: PartKit, r: number, side: number): void {
  const lift = side * r * 1.45;
  if (k.look === 'brave') {
    // Level, firm brow, a touch lower on the inner end: determined.
    k.pen.stroke(pts(k, [[-r * 0.95, lift * 1.05], [0, lift * 1.0], [r * 0.95, lift * 0.92]]), LINE.detail * 2.2, INK);
  } else if (k.look === 'grumpy') {
    k.pen.stroke(pts(k, [[-r * 0.9, lift * 1.15], [r * 0.2, lift * 0.95], [r * 1.0, lift * 0.55]]), LINE.detail * 2, INK);
  } else if (k.look === 'worried') {
    k.pen.stroke(pts(k, [[-r * 0.9, lift * 0.85], [0, lift * 1.05], [r * 0.95, lift * 1.3]]), LINE.detail * 1.5, INK);
  }
}

/** Four-point star highlight (starry eyes). */
function star(k: PartKit, x: number, y: number, r: number): void {
  const c = k.p(x, y);
  const arm = k.u(r);
  const body = [{ x: c.x, y: c.y - arm }, { x: c.x + arm * 0.26, y: c.y - arm * 0.26 }, { x: c.x + arm, y: c.y }, { x: c.x + arm * 0.26, y: c.y + arm * 0.26 }, { x: c.x, y: c.y + arm }, { x: c.x - arm * 0.26, y: c.y + arm * 0.26 }, { x: c.x - arm, y: c.y }, { x: c.x - arm * 0.26, y: c.y - arm * 0.26 }];
  k.pen.fill(body, SHINE, 1);
}

/** A tiny three-point crown sitting on the membrane side of the eye (outward is forward and to the side). */
function crown(k: PartKit, r: number, side: number): void {
  const ox = 0.85;
  const oy = side * 0.53;
  // Base centre 1.05 r out; the base runs along the tangent (-oy, ox).
  const at = (up: number, across: number): Pt => k.p(ox * (r * 1.05 + up * r) - oy * across * r, oy * (r * 1.05 + up * r) + ox * across * r);
  const shape = [at(0, -0.7), at(0.78, -0.72), at(0.34, -0.36), at(0.95, 0), at(0.34, 0.36), at(0.78, 0.72), at(0, 0.7)];
  k.pen.fill(shape, PART_WASH.gold.wash, 1);
  k.pen.closed(shape, LINE.detail * 1.2, INK);
  k.pen.hair([at(0.22, -0.62), at(0.22, 0.62)], LINE.hair * 1.2, PART_WASH.gold.deep, 0.9);
  for (const [u, a] of [[0.78, -0.72], [0.95, 0], [0.78, 0.72]] as const) {
    const c = at(u, a);
    k.pen.dot(c.x, c.y, k.u(r * 0.1), SHINE, 0.95);
  }
}

/** The glowing eye: a soft halo behind, a pale iris with a small dark core. */
function glowing(k: PartKit, r: number, ex: number): void {
  const c = k.p(0, 0);
  const g = k.ctx.createRadialGradient(c.x, c.y, k.u(r * 0.5), c.x, c.y, k.u(r * 1.85));
  g.addColorStop(0, 'rgba(190,255,232,0.95)');
  g.addColorStop(1, 'rgba(206,252,236,0)');
  k.ctx.fillStyle = g;
  k.ctx.fillRect(c.x - k.u(r * 1.8), c.y - k.u(r * 1.8), k.u(r * 3.6), k.u(r * 3.6));
  const iris = ellipseU(k, 0, 0, ex, r * PUPIL.ry, 30);
  k.pen.fill(iris, '#e6fbf3', 1);
  k.pen.closed(iris, LINE.detail, INK);
  const core = ellipseU(k, r * 0.08, 0, ex * 0.5, r * 0.6, 22);
  k.pen.fill(core, '#2d4a52', 1);
  const hl = k.p(ex * 0.3, -r * 0.42);
  k.pen.dot(hl.x, hl.y, k.u(r * 0.26), SHINE, 0.95);
}

export const eyespotArt: PartArt = {
  frames: EYE_FRAMES.count,
  fps: 8,
  layer: 'over',
  box: (_t, size) => ({ back: size * 1.9, front: size * 1.9, half: size * 2.1 }),
  draw(k) {
    const r = k.size;
    const side = k.side;
    const ex = r * PUPIL.rx;
    if (k.tier >= 2) {
      // Pigment cup (stigma) behind the eye, the real eyespot's red shade.
      const cup = ellipseU(k, -r * 0.3, side * r * 0.12, ex * 0.95, r * 0.9, 30);
      k.pen.fill(cup, PART_WASH.pigment.wash, 0.42);
      k.pen.stipple(cup, 70, () => 0.5, 0.45, PART_WASH.pigment.deep);
      k.pen.closed(cup, LINE.hair * 1.3, PART_WASH.pigment.deep);
    }
    if (k.tier === 3) k.pen.closed(ellipseU(k, 0, 0, ex * 1.32, r * 1.3, 30), LINE.hair, INK);
    const pupil = ellipseU(k, 0, 0, ex, r * PUPIL.ry, 30);
    if (k.frame === EYE_FRAMES.shut) {
      // Shut: a happy curved lash line.
      k.pen.stroke(lidCurve(k, r * 0.9, side, 0.5), LINE.detail * 1.6, INK, 1, false);
      brow(k, r, side);
      if (k.look === 'crown') crown(k, r, side);
      return;
    }
    if (k.look === 'glowing') glowing(k, r, ex);
    else {
      k.pen.fill(pupil, '#26222c', 1);
      k.pen.closed(pupil, LINE.detail, INK);
    }
    // Highlights from the upper front, the same on both eyes.
    if (k.look === 'starry') star(k, ex * 0.28, -r * 0.4, r * 0.5);
    else if (k.look !== 'glowing') {
      const hl = k.p(ex * 0.3, -r * 0.42);
      k.pen.dot(hl.x, hl.y, k.u(r * 0.34), SHINE, 0.95);
    }
    const hl2 = k.p(-ex * 0.35, r * 0.4);
    k.pen.dot(hl2.x, hl2.y, k.u(r * 0.13), SHINE, 0.8);
    if (k.tier === 3) {
      const hl3 = k.p(ex * 0.55, r * 0.1);
      k.pen.dot(hl3.x, hl3.y, k.u(r * 0.08), SHINE, 0.8);
    }
    if (k.frame === EYE_FRAMES.half) lid(k, r, side, 0.5);
    else if (k.look === 'sleepy') lid(k, r, side, 0.38);
    else if (k.look === 'brave') lid(k, r, side, 0.3); // the determined squint
    brow(k, r, side);
    if (k.look === 'crown') crown(k, r, side);
  },
};
