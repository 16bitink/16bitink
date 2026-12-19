// The cat family: pieces back to front, their fur colour (base, cream regions, stripes or
// spots that follow the body), tufts and fur flow, and the face drawn last.
import { clamp, fbm, hex, mix, noise, sdEllipse, smooth, worley } from '../lib/core.js';
import { brushMark, drawCatMouth, drawEye, drawNose, drawWhiskers } from '../lib/face.js';
import { ellipsePts, fillPoly, hair, inkLine } from '../lib/ink.js';
import { catSkeleton, earGeom, earSdf, headSdf, legSdf, pawOf, tailSdf, tailT, torsoSdf } from './catBody.js';

function patternMark(spec, x, y, kind, extra = {}) {
  const p = spec.pattern;
  if (p === 'none') return 0;
  const seed = spec.seed;
  if (p === 'spots' || p === 'rosettes') {
    const w = worley(x / 5.5 + seed, y / 5.5, seed, 0.9);
    if (w.id < 0.2) return 0;
    const core = smooth(0.34, 0.24, w.d + (noise(x * 0.6, y * 0.6, seed) - 0.5) * 0.1);
    if (p === 'rosettes') return clamp(core - smooth(0.2, 0.12, w.d) * 0.85);
    return core;
  }
  // Stripes: bands across the body axis, broken and ragged like a tabby's.
  const wob = (fbm(x * 0.15, y * 0.15, seed) - 0.5) * 5;
  let phase;
  if (kind === 'torso') phase = (x - 0.35 * (y - extra.top) + wob) / extra.period;
  else if (kind === 'leg') phase = (y + 0.3 * x + wob * 0.6) / (extra.period * 0.75);
  else phase = extra.t * extra.rings + wob * 0.05;
  const band = Math.sin(phase * Math.PI * 2);
  const broken = smooth(0.3, 0.45, fbm(x * 0.1 + 3, y * 0.35, seed + 4));
  return smooth(0.35, 0.75, band) * (kind === 'tail' ? 1 : broken);
}

function catColours(spec, sk) {
  const pal = spec.palette;
  const base = hex(pal.fur);
  const cream = hex(pal.cream);
  const stripe = hex(pal.stripe);
  const { hc, rh, BL, cy, ry } = sk;
  const creamAt = (x, y) => {
    const n = (fbm(x * 0.2, y * 0.5, spec.seed + 9) - 0.5) * 0.5;
    let c = 0;
    // Throat and chest bib.
    const chest = sdEllipse(x, y, BL * 0.44 + rh * 0.25, cy - ry * 0.75, rh * 0.42 + BL * 0.05, ry * 1.0 + rh * 0.35, -0.45);
    c = Math.max(c, smooth(2, -3, chest + n * 6));
    // Belly (torso only: legs below the body line keep their fur colour).
    c = Math.max(c, smooth(cy + ry * 0.55, cy + ry * 1.0, y + n * 4) * smooth(cy + ry * 1.6, cy + ry * 1.1, y) * (spec.belly ?? 1));
    // Muzzle, chin, lower cheeks.
    const muz = sdEllipse(x, y, hc.x + rh * 0.7, hc.y + rh * 0.42, rh * 0.42, rh * 0.3);
    c = Math.max(c, smooth(1, -2, muz + n * 3));
    // Pale rings around the eyes.
    const eye = sdEllipse(x, y, hc.x + rh * 0.12, hc.y - rh * 0.02, rh * sk.eye * 1.35, rh * sk.eye * 1.25);
    c = Math.max(c, smooth(1, -1.5, eye) * 0.45);
    // Socks.
    c = Math.max(c, smooth(-sk.limb * 1.8, -sk.limb * 0.9, y + n * 2) * (spec.socks ?? 0.7));
    return clamp(c);
  };
  const colour = (x, y, mark) => {
    const cr = creamAt(x, y);
    let c = mix(base, cream, cr);
    if (spec.points) {
      const pt = Math.max(smooth(-sk.limb * 4, 0, y), smooth(-3, 3, -sdEllipse(x, y, hc.x + rh * 0.55, hc.y + rh * 0.25, rh * 0.75, rh * 0.6)) * 0.8);
      c = mix(c, hex(spec.points), pt * 0.85);
    }
    const m = mark * (1 - cr * 0.8);
    return [...mix(c, stripe, m * 0.85), m];
  };
  return { colour, creamAt };
}

export function buildCat(spec) {
  const sk = catSkeleton(spec);
  const { BL, cy, ry, hc, rh, L } = sk;
  const { colour } = catColours(spec, sk);
  const torso = torsoSdf(sk);
  const head = headSdf(sk);
  const tail = tailSdf(sk);
  const tT = tailT(sk);
  const top = cy - ry;
  const period = Math.max(7, BL * 0.14);
  const legs = { nf: legSdf(sk, false, false), nh: legSdf(sk, true, false), ff: legSdf(sk, false, true), fh: legSdf(sk, true, true) };
  const ears = [earGeom(sk, 1), earGeom(sk, 0)];
  const fur = sk.mane;
  const box = (x0, y0, x1, y1) => ({ x0, y0, x1, y1 });
  const bodyBox = box(-BL * 0.75, cy - ry * 1.6 - rh * 1.2, BL * 0.75 + rh, 2);
  const legFlow = () => Math.PI / 2 + 0.15;
  const torsoFlow = (x, y) => Math.atan2(0.25 + 0.6 * clamp((y - cy) / ry, -1, 1), -1);
  const legPiece = (name, sdf, far, seed) => ({
    name, sdf, seed, bounds: box(-BL * 0.7, cy - ry, BL * 0.7, 1), R: sk.limb * 1.4,
    albedo: (x, y) => colour(x, y, patternMark(spec, x, y, 'leg', { period })),
    flow: legFlow, texture: 'fur', hairLen: 1.7, shade: far ? 0.2 : 0,
    tuft: (x, y) => (y > cy + ry * 0.6 && y < -sk.limb * 2 ? 0.3 * fur : 0),
    fadeInto: [{ sdf: torso, from: 0.5, to: ry * 0.55, min: far ? 0.4 : 0 }],
    occluders: far ? [torso] : [],
    detail: (ctx, view) => toes(ctx, view, pawOf(sk, name.includes('h'), far), sk.limb),
  });
  const pieces = [];
  pieces.push({
    name: 'tail', sdf: tail, seed: 21, bounds: box(-BL * 0.6 - sk.tailLen, cy - sk.tailLen * 1.1, -BL * 0.3, -2), R: sk.tailR * 1.2,
    albedo: (x, y) => colour(x, y, patternMark(spec, x, y, 'tail', { t: tT(x, y), rings: Math.max(3, sk.tailLen / 9) }) + (spec.pattern === 'stripes' && spec.parts?.tail !== 'flame' ? smooth(0.85, 0.95, tT(x, y)) : 0)),
    flow: (x, y) => {
      const t = tT(x, y);
      const i = Math.min(sk.tail.length - 2, Math.floor(t * (sk.tail.length - 1)));
      return Math.atan2(sk.tail[i + 1].y - sk.tail[i].y, sk.tail[i + 1].x - sk.tail[i].x);
    },
    texture: 'fur', tuft: () => 0.7 * Math.max(0.6, fur), hairLen: 2.2,
    fadeInto: [{ sdf: torso, from: 0.5, to: 5, min: 0 }],
  });
  pieces.push(legPiece('ff', legs.ff, true, 31), legPiece('fh', legs.fh, true, 32));
  pieces.push({
    name: 'torso', sdf: torso, seed: 41, bounds: bodyBox, R: ry * 1.1,
    albedo: (x, y) => colour(x, y, patternMark(spec, x, y, 'torso', { top, period }) * smooth(cy + ry * 0.75, cy - ry * 0.1, y)),
    flow: torsoFlow, texture: 'fur',
    tuft: (x, y) => {
      if (x > BL * 0.3 && y > hc.y + rh * 0.5) return (0.6 + 1.1 * fur) * smooth(hc.y + rh * 0.5, hc.y + rh * 1.3, y);
      if (y > cy + ry * 0.5) return 0.55 * fur;
      return 0.3;
    },
    occluders: [head, legs.nf, legs.nh],
  });
  pieces.push(legPiece('nh', legs.nh, false, 51), legPiece('nf', legs.nf, false, 52));
  ears.forEach((e, i) => pieces.push(earPiece(spec, sk, e, i, colour)));
  pieces.push({
    name: 'head', sdf: head, seed: 61, bounds: box(hc.x - rh * 1.5, hc.y - rh * 1.3, hc.x + rh * 1.5, hc.y + rh * 1.3), R: rh * 0.9,
    albedo: (x, y) => colour(x, y, 0),
    flow: (x, y) => {
      const a = Math.atan2(y - (hc.y + rh * 0.2), x - (hc.x + rh * 0.9));
      return y > hc.y + rh * 0.25 ? Math.atan2(0.6, -1) : a;
    },
    texture: 'fur', hairLen: 1.5, hairDensity: 0.07,
    tuft: (x, y) => {
      if (x < hc.x + rh * 0.25 && y > hc.y + rh * 0.1) return 0.9 + 1.2 * fur;
      if (y < hc.y - rh * 0.4) return 0.35;
      return 0;
    },
    fadeInto: [{ sdf: torso, from: rh * 0.25, to: rh * 0.5, min: 0.55 }],
    detail: (ctx, view) => headMarks(ctx, view, spec, sk),
  });
  return { sk, pieces, torso, head, tail, firstBody: 'tail', lastBody: 'nf', firstHead: 'earFar', headPiece: 'head', shadow: [-BL * 0.62, BL * 0.55], face: (ctx, view) => catFace(ctx, view, spec, sk), anchors: anchorsOf(sk, torso) };
}

function earPiece(spec, sk, e, side, colour) {
  const sdf = earSdf(e);
  return {
    name: side ? 'earNear' : 'earFar', sdf, seed: 70 + side,
    bounds: { x0: Math.min(e.base.x, e.tip.x) - e.rb - 2, y0: e.tip.y - 3, x1: Math.max(e.base.x, e.tip.x) + e.rb + 2, y1: e.base.y + e.rb + 2 },
    R: e.rb, albedo: (x, y) => colour(x, y, 0), texture: 'fur', hairLen: 1.2, hairDensity: 0.04,
    flow: () => Math.atan2(e.tip.y - e.base.y, e.tip.x - e.base.x), shade: side ? 0 : 0.12,
    detail: (ctx, view) => innerEar(ctx, view, spec, sk, e, side),
    after: (ctx, view) => earTufts(ctx, view, sk, e),
  };
}

function innerEar(ctx, view, spec, sk, e, side) {
  const P = (p) => view.px(p);
  const b = P({ x: e.base.x + (side ? 1.5 : 1) * sk.rh * 0.08, y: e.base.y });
  const t = P({ x: e.tip.x + (e.base.x - e.tip.x) * 0.15, y: e.tip.y + (e.base.y - e.tip.y) * 0.17 });
  const w = e.rb * view.s * (side ? 0.62 : 0.5);
  const dx = t.x - b.x;
  const dy = t.y - b.y;
  const l = Math.hypot(dx, dy);
  const nx = -dy / l;
  const ny = dx / l;
  const shape = [];
  for (let i = 0; i <= 20; i++) {
    const u = i / 20;
    const half = w * Math.pow(1 - u, 0.8) * (0.7 + 0.3 * Math.sin(Math.PI * u));
    shape.push({ x: b.x + dx * u + nx * half, y: b.y + dy * u + ny * half });
  }
  for (let i = 20; i >= 0; i--) {
    const u = i / 20;
    const half = w * Math.pow(1 - u, 0.8) * (0.7 + 0.3 * Math.sin(Math.PI * u));
    shape.push({ x: b.x + dx * u - nx * half, y: b.y + dy * u - ny * half });
  }
  const pink = hex(spec.palette.innerEar);
  const g = ctx.createLinearGradient(b.x, b.y, t.x, t.y);
  g.addColorStop(0, `rgba(${pink.join(',')},0.95)`);
  g.addColorStop(1, `rgba(${mix(pink, [90, 60, 70], 0.4).join(',')},0.9)`);
  fillPoly(ctx, shape, g);
  inkLine(ctx, shape.slice(0, 21), { width: 0.8 * view.line, alpha: 0.55 });
  // White ear furnishings fanning up out of the ear.
  for (let k = 0; k < 9; k++) {
    const u = 0.05 + (k / 9) * 0.5;
    const ox = b.x + dx * u + nx * (k % 2 ? 1 : -1) * w * 0.25;
    const oy = b.y + dy * u + ny * (k % 2 ? 1 : -1) * w * 0.25;
    hair(ctx, ox, oy, Math.atan2(dy, dx) + (k % 2 ? 0.25 : -0.25), l * 0.4, 1.1 * view.line, [255, 252, 245], 0.9, 1);
  }
}

function earTufts(ctx, view, sk, e) {
  const P = (p) => view.px(p);
  const b = P(e.base);
  const t = P(e.tip);
  const dx = t.x - b.x;
  const dy = t.y - b.y;
  if (sk.earTuft > 0.05) {
    const tip = P(e.tip);
    const a = Math.atan2(dy, dx);
    for (let k = -2; k <= 2; k++) {
      const len = sk.earTuft * sk.rh * view.s * (1 - Math.abs(k) * 0.18);
      hair(ctx, tip.x, tip.y, a + k * 0.08, len, 2.2 * view.line, [27, 26, 31], 0.92, k * 0.6);
    }
  }
}

function toes(ctx, view, paw, limb) {
  const p = view.px(paw);
  const r = limb * view.s;
  for (const k of [0.25, 0.7]) {
    inkLine(ctx, [{ x: p.x + r * k, y: p.y + r * 0.1 }, { x: p.x + r * (k + 0.05), y: p.y + r * 0.55 }], { width: 1 * view.line, alpha: 0.8, wobble: 0.1 });
  }
}

function headMarks(ctx, view, spec, sk) {
  const { hc, rh } = sk;
  const s = view.s;
  const stripe = hex(spec.palette.stripe);
  const P = (x, y) => view.px({ x: hc.x + rh * x, y: hc.y + rh * y });
  if (spec.pattern !== 'none') {
    // Forehead "M" and cheek lines.
    [[-0.15, -0.82, -0.08, -0.42], [0.05, -0.86, 0.08, -0.45], [0.25, -0.82, 0.22, -0.45]].forEach(([a, b, c, d]) => {
      brushMark(ctx, [P(a, b), P((a + c) / 2 + 0.03, (b + d) / 2), P(c, d)], 0.055 * rh * s, stripe, 0.7);
    });
    brushMark(ctx, [P(-0.2, 0.06), P(-0.5, 0.14), P(-0.82, 0.3)], 0.045 * rh * s, stripe, 0.7);
    brushMark(ctx, [P(-0.16, 0.26), P(-0.45, 0.38), P(-0.72, 0.54)], 0.04 * rh * s, stripe, 0.6);
  }
  if (sk.st < 1) fillPoly(ctx, ellipsePts(P(0.3, 0.42).x, P(0.3, 0.42).y, rh * 0.2 * s, rh * 0.1 * s, 0, 20), 'rgba(235,120,120,0.28)');
}

function catFace(ctx, view, spec, sk) {
  const { hc, rh } = sk;
  const s = view.s;
  const P = (x, y) => view.px({ x: hc.x + rh * x, y: hc.y + rh * y });
  const re = sk.eye * rh * s;
  const m = sk.g.muzzle;
  const nose = P(0.94 + 0.16 * (m - 1), 0.17);
  const eyeOpts = { iris: spec.palette.iris, pupil: sk.st < 1 ? 'round' : 'slit', line: view.line };
  drawEye(ctx, P(0.66 + 0.05 * (m - 1), -0.06).x, P(0.66, -0.06).y, re * 0.88, { ...eyeOpts, squash: 0.66, look: 0.3, flick: false });
  drawEye(ctx, P(0.12, -0.04).x, P(0.12, -0.04).y, re, { ...eyeOpts, squash: 0.9, look: 0.28 });
  // Nose bridge: the far edge of the muzzle in 3/4 view.
  inkLine(ctx, [P(0.44, -0.02), P(0.56, 0.06), P(0.72, 0.1), P(0.86, 0.1)], { width: (i, t) => (0.3 + 0.9 * Math.sin(Math.PI * t)) * view.line, alpha: 0.45, wobble: 0.1 });
  drawNose(ctx, nose.x - rh * 0.03 * s, nose.y, rh * 0.25 * s, spec.palette.nose, view.line);
  drawCatMouth(ctx, nose.x, nose.y + rh * 0.06 * s, rh * 0.35 * s, view.line, spec.mouth ?? 0);
  // Whisker pads.
  for (const [x, y] of [[0.72, 0.36], [0.8, 0.42], [0.66, 0.45]]) {
    const p = P(x, y);
    ctx.fillStyle = 'rgba(40,30,35,0.55)';
    ctx.beginPath();
    ctx.arc(p.x, p.y, 0.6 * view.line, 0, Math.PI * 2);
    ctx.fill();
  }
  const wp = P(0.95, 0.38);
  drawWhiskers(ctx, wp.x, wp.y, rh * 0.8 * s, view.line, 1);
}

function anchorsOf(sk, torso) {
  const { BL, cy, ry, hc, rh } = sk;
  const tip = sk.tail[sk.tail.length - 1];
  const pre = sk.tail[sk.tail.length - 3];
  return {
    headTop: { x: hc.x - rh * 0.14, y: hc.y - rh * 0.5 },
    hc, rh,
    back: { x0: -BL * 0.35, x1: BL * 0.25, sdf: torso, yTop: cy - ry * 1.4, yBot: cy },
    withers: { x: BL * 0.1, y: cy - ry * 0.85 },
    tailTip: { x: tip.x, y: tip.y, a: Math.atan2(tip.y - pre.y, tip.x - pre.x), r: sk.tailR },
    size: sk.ry,
  };
}
