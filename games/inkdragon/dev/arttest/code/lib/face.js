// Faces: the appeal lives here. Big glossy eyes (layered iris, lid shadow, two highlights,
// a heavy upper lid with a flick), a small shiny nose, a soft "w" mouth.
import { hex, mix, rgba } from './core.js';
import { ellipsePts, fillPoly, hair, INK, inkLine } from './ink.js';

/**
 * An eye at (x, y) px, radius r px. squash < 1 narrows it (the far eye in 3/4 view).
 * pupil: 'slit' (cat), 'round', 'bar' (toad). look: pupil offset (-1..1) towards the front.
 */
export function drawEye(ctx, x, y, r, o = {}) {
  const { squash = 1, iris = '#e0a03a', pupil = 'round', tilt = -0.08, line = 1, look = 0.25, lid = 0.18 } = o;
  const rx = r * squash;
  const ry = r * (o.tall ?? 0.95);
  const shape = ellipsePts(x, y, rx, ry, tilt, 48);
  const ir = hex(iris);
  // Iris: a light centre, a deeper rim.
  const g = ctx.createRadialGradient(x + rx * 0.15, y + ry * 0.25, r * 0.05, x, y, r * 1.05);
  g.addColorStop(0, rgba(mix(ir, [255, 246, 200], 0.55)));
  g.addColorStop(0.55, rgba(ir));
  g.addColorStop(1, rgba(mix(ir, [60, 30, 10], 0.55)));
  fillPoly(ctx, shape, g);
  ctx.save();
  ctx.beginPath();
  shape.forEach((p, i) => (i ? ctx.lineTo(p.x, p.y) : ctx.moveTo(p.x, p.y)));
  ctx.closePath();
  ctx.clip();
  // Radial iris fibres.
  for (let k = 0; k < 26; k++) {
    const a = (k / 26) * Math.PI * 2;
    hair(ctx, x + Math.cos(a) * r * 0.42, y + Math.sin(a) * r * 0.42, a, r * 0.5, 0.6 * line, mix(ir, [70, 35, 10], 0.6), 0.35);
  }
  // Pupil.
  const px = x + rx * look;
  const py = y + ry * 0.05;
  const pupilShape = pupil === 'slit'
    ? ellipsePts(px, py, rx * 0.3, ry * 0.68, 0, 32)
    : pupil === 'bar'
      ? ellipsePts(px, py, rx * 0.6, ry * 0.3, 0, 32)
      : ellipsePts(px, py, rx * 0.5, ry * 0.52, 0, 32);
  fillPoly(ctx, pupilShape, rgba(INK));
  // The upper lid casts a shadow over the top of the eye.
  const sh = ctx.createLinearGradient(x, y - ry, x, y + ry * 0.2);
  sh.addColorStop(0, 'rgba(30,20,30,0.55)');
  sh.addColorStop(lid * 2, 'rgba(30,20,30,0.18)');
  sh.addColorStop(1, 'rgba(30,20,30,0)');
  ctx.fillStyle = sh;
  ctx.fillRect(x - rx * 1.2, y - ry * 1.2, rx * 2.4, ry * 1.4);
  // Rim darkening.
  inkLine(ctx, shape, { closed: true, width: r * 0.16, alpha: 0.22, color: mix(ir, [40, 20, 10], 0.7), wobble: 0 });
  ctx.restore();
  // Two highlights: a big soft one up-left, a small one down-right.
  fillPoly(ctx, ellipsePts(x - rx * 0.3, y - ry * 0.36, r * 0.27 * Math.max(squash, 0.8), r * 0.22, -0.4, 24), 'rgba(255,255,252,0.96)');
  fillPoly(ctx, ellipsePts(x + rx * 0.34, y + ry * 0.36, r * 0.11, r * 0.09, 0, 16), 'rgba(255,255,252,0.85)');
  // Lids: heavy upper lid from the back corner over the top, thin lower lid.
  const upper = shape.slice(24, 48).concat(shape.slice(0, 2));
  const lower = shape.slice(2, 24);
  inkLine(ctx, lower, { width: 1.1 * line, alpha: 0.75, wobble: 0.2 });
  inkLine(ctx, upper, { width: (i, t) => (1.2 + 2.2 * Math.sin(Math.PI * Math.min(1, t * 1.25))) * line, wobble: 0.25 });
  if (o.flick !== false) {
    const back = shape[24];
    inkLine(ctx, [back, { x: back.x - r * 0.28, y: back.y - r * 0.12 }], { width: 1.8 * line, wobble: 0 });
  }
}

/** A small rounded-triangle nose with a shine, at (x, y), width w px. */
export function drawNose(ctx, x, y, w, color, line = 1) {
  const pts = [
    { x: x - w * 0.55, y: y - w * 0.28 },
    { x: x + w * 0.45, y: y - w * 0.32 },
    { x: x + w * 0.05, y: y + w * 0.35 },
  ];
  const shape = [];
  for (let i = 0; i < 3; i++) {
    const a = pts[i];
    const b = pts[(i + 1) % 3];
    for (let k = 0; k <= 6; k++) {
      const t = k / 6;
      shape.push({ x: a.x + (b.x - a.x) * t, y: a.y + (b.y - a.y) * t + Math.sin(Math.PI * t) * w * 0.04 });
    }
  }
  fillPoly(ctx, shape, color);
  inkLine(ctx, shape, { closed: true, width: 1.3 * line, wobble: 0.15 });
  fillPoly(ctx, ellipsePts(x - w * 0.12, y - w * 0.14, w * 0.16, w * 0.08, -0.2, 12), 'rgba(255,255,255,0.75)');
}

/** A cat mouth: philtrum down from the nose then a soft "w"; the far side is foreshortened. */
export function drawCatMouth(ctx, x, y, w, line = 1, open = 0) {
  const bottom = { x: x - w * 0.02, y: y + w * 0.32 };
  inkLine(ctx, [{ x, y }, { x: x - w * 0.01, y: y + w * 0.16 }, bottom], { width: 1.1 * line, wobble: 0.1 });
  const near = [bottom, { x: bottom.x - w * 0.22, y: bottom.y + w * 0.2 }, { x: bottom.x - w * 0.5, y: bottom.y + w * 0.12 }, { x: bottom.x - w * 0.62, y: bottom.y - w * 0.02 }];
  const far = [bottom, { x: bottom.x + w * 0.14, y: bottom.y + w * 0.15 }, { x: bottom.x + w * 0.3, y: bottom.y + w * 0.08 }];
  if (open > 0) {
    const m = [...near.slice().reverse(), ...far, { x: bottom.x + w * 0.05, y: bottom.y + w * 0.2 + open * w * 0.5 }, { x: bottom.x - w * 0.3, y: bottom.y + w * 0.25 + open * w * 0.45 }];
    fillPoly(ctx, m, 'rgba(150,60,70,0.9)');
  }
  inkLine(ctx, near, { width: (i, t) => (1.5 - t * 0.6) * line, wobble: 0.1 });
  inkLine(ctx, far, { width: 1.1 * line, wobble: 0.1 });
}

export function drawWhiskers(ctx, x, y, len, line = 1, side = 1) {
  const set = side > 0 ? [-0.22, -0.05, 0.12] : [-0.15, 0.05];
  set.forEach((a, i) => {
    const pts = Array.from({ length: 10 }, (_, k) => {
      const t = k / 9;
      return { x: x + side * Math.cos(a) * len * t, y: y + Math.sin(a) * len * t + t * t * len * 0.12 + i * 1.5 };
    });
    inkLine(ctx, pts, { width: 0.75 * line, alpha: 0.7, wobble: 0.15 });
  });
}

/** A brush-shaped mark (forehead stripes, cheek lines): tapered at both ends. */
export function brushMark(ctx, pts, width, color, alpha = 0.9) {
  inkLine(ctx, pts, { width: (i, t) => width * Math.sin(Math.PI * t) + 0.2, color, alpha, wobble: 0.1 });
}
