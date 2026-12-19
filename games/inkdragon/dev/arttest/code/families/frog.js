// The frog family: a sitting toad built from soft-unioned ellipses (body, belly, head, eye
// bulges), folded hind leg, front arms with padded toes; a tadpole tail on the hatchling and
// a crown of knobs on the apex.
import { byStage, clamp, fbm, hex, mix, noise, sdCone, sdEllipse, sdTube, smooth, sminAll, worley } from '../lib/core.js';
import { drawEye } from '../lib/face.js';
import { ellipsePts, fillPoly, inkLine } from '../lib/ink.js';

const STAGE = {
  rx: [14, 19, 33, 41],
  ry: [10.5, 13, 23, 30],
  head: [11.5, 12, 16, 20.5],
  lift: [2.5, 6, 3, 2],
  eye: [0.52, 0.46, 0.4, 0.37],
  tadpole: [20, 5, 0, 0],
  limb: [2.6, 3.2, 5, 6.2],
  knobs: [0, 0, 0, 1],
};

function frogSkeleton(spec) {
  const st = spec.stage;
  const g = { leg: 1, body: 1, head: 1, eye: 1, chub: 1, muzzle: 1, ...spec.prop };
  const rx = byStage(STAGE.rx, st) * g.body;
  const ry = byStage(STAGE.ry, st) * g.chub;
  const rh = byStage(STAGE.head, st) * g.head;
  // Longer legs lift the body and tip it upright (tree frog); short legs keep the squat toad.
  const lift = byStage(STAGE.lift, st) * g.leg + Math.max(0, g.leg - 1) * ry * 0.9;
  const tilt = -0.32 - Math.max(0, g.leg - 1) * 0.55;
  const bc = { x: -rx * 0.15, y: -(ry + lift) };
  const hc = { x: bc.x + rx * (0.62 - Math.max(0, g.leg - 1) * 0.2), y: bc.y - ry * (0.55 + Math.max(0, g.leg - 1) * 0.5) - rh * 0.25 };
  return {
    st, g, rx, ry, rh, lift, tilt, bc, hc,
    eye: byStage(STAGE.eye, st) * g.eye,
    tadpole: byStage(STAGE.tadpole, st),
    limb: byStage(STAGE.limb, st) * Math.sqrt(g.chub),
    knobs: byStage(STAGE.knobs, st),
  };
}

const eyeNear = (k) => ({ x: k.hc.x + k.rh * 0.05, y: k.hc.y - k.rh * 0.6 });
const eyeFar = (k) => ({ x: k.hc.x + k.rh * 0.62 * k.g.muzzle, y: k.hc.y - k.rh * 0.56 });

function bodySdf(k) {
  const { rx, ry, rh, bc, hc } = k;
  const en = eyeNear(k);
  const ef = eyeFar(k);
  const er = rh * k.eye;
  const knobs = [];
  if (k.knobs > 0) {
    for (let i = 0; i < 6; i++) {
      const t = i / 5;
      // A crown of knobs along the top of the head, behind the eye.
      const a = -Math.PI * (0.5 + t * 0.32);
      knobs.push({ x: hc.x - rh * 0.25 + Math.cos(a) * rh * 1.1, y: hc.y + Math.sin(a) * rh * 0.8, r: rh * 0.13 * k.knobs * (1 - t * 0.35) });
    }
  }
  return (x, y) => {
    const parts = [
      sdEllipse(x, y, bc.x, bc.y, rx, ry, k.tilt),
      sdEllipse(x, y, bc.x + rx * 0.3, bc.y + ry * 0.2, rx * 0.7, ry * 0.78),
      sdEllipse(x, y, hc.x, hc.y, rh * 1.15, rh * 0.8, -0.1),
      sdEllipse(x, y, hc.x + rh * 0.7 * k.g.muzzle, hc.y + rh * 0.12, rh * 0.6 * k.g.muzzle, rh * 0.46),
    ];
    let d = sminAll(parts, rh * 0.5);
    d = Math.min(d, sminAll([d, sdEllipse(x, y, en.x, en.y, er * 1.18, er * 1.08)], rh * 0.25));
    d = sminAll([d, sdEllipse(x, y, ef.x, ef.y, er * 0.85, er * 0.95)], rh * 0.2);
    for (const n of knobs) d = sminAll([d, Math.hypot(x - n.x, y - n.y) - n.r], n.r * 0.8);
    return d;
  };
}

function toes(x, y, from, dir, len, r, n, spread) {
  let d = 1e9;
  for (let i = 0; i < n; i++) {
    const a = dir + (i - (n - 1) / 2) * spread;
    const tx = from.x + Math.cos(a) * len * (1 - Math.abs(i - (n - 1) / 2) * 0.12);
    const ty = from.y + Math.sin(a) * len * 0.6;
    d = Math.min(d, sdCone(x, y, from.x, from.y, tx, ty, r, r * 0.6), Math.hypot(x - tx, y - ty) - r * 1.15);
  }
  return d;
}

function hindSdf(k, far) {
  const { rx, ry, bc, limb } = k;
  const sh = far ? { x: rx * 0.12, y: -1.2 } : { x: 0, y: 0 };
  const thigh = { x: bc.x - rx * 0.35 + sh.x, y: bc.y + ry * 0.32 };
  const heel = { x: bc.x - rx * 0.62 + sh.x, y: -limb * 0.9 + sh.y };
  const ball = { x: bc.x + rx * 0.02 + sh.x, y: -limb * 0.55 + sh.y };
  return (x, y) => {
    const leg = far ? 1e9 : sdEllipse(x, y, thigh.x, thigh.y, rx * 0.5, ry * 0.5, -0.45);
    const foot = sdCone(x, y, heel.x, heel.y, ball.x, ball.y, limb * 1.0, limb * 0.6);
    const shin = sdCone(x, y, thigh.x - rx * 0.2, thigh.y + ry * 0.2, heel.x, heel.y, limb * 1.25, limb * 0.9);
    return sminAll([leg, shin, foot, toes(x, y, ball, 0.05, limb * 2.4, limb * 0.42, 4, 0.32)], limb * 0.7);
  };
}

function armSdf(k, far) {
  const { rx, ry, bc, limb } = k;
  const sh = far ? { x: rx * 0.22, y: -1.4 } : { x: 0, y: 0 };
  const shoulder = { x: bc.x + rx * 0.55 + sh.x, y: bc.y - ry * 0.05 };
  const wrist = { x: bc.x + rx * 0.78 + sh.x, y: -limb * 0.75 + sh.y };
  return (x, y) => sminAll([
    sdCone(x, y, shoulder.x, shoulder.y, wrist.x, wrist.y, limb * 1.25, limb * 0.75),
    toes(x, y, wrist, 0.15, limb * 2, limb * 0.38, 3, 0.55),
  ], limb * 0.6);
}

function tadpoleLine(k) {
  const { rx, bc, ry, tadpole } = k;
  return Array.from({ length: 12 }, (_, i) => {
    const t = i / 11;
    return { x: bc.x - rx * 0.8 - tadpole * t, y: bc.y + ry * 0.1 - Math.sin(t * 3) * tadpole * 0.12, r: Math.max(0.3, ry * 0.55 * Math.sin(Math.PI * (0.15 + t * 0.85)) * (1 - t * 0.55)) };
  });
}

function frogColours(spec, k) {
  const base = hex(spec.palette.skin);
  const belly = hex(spec.palette.belly);
  const spot = hex(spec.palette.spot);
  const { bc, rx, ry, hc, rh } = k;
  const markAt = (x, y) => {
    if (spec.pattern === 'none') return 0;
    if (spec.pattern === 'stripes') {
      const ph = (x + (fbm(x * 0.12, y * 0.12, spec.seed) - 0.5) * 6) / Math.max(6, rx * 0.32);
      return smooth(0.3, 0.7, Math.sin(ph * Math.PI * 2)) * smooth(0.25, 0.4, fbm(x * 0.1, y * 0.3, spec.seed + 3));
    }
    const w = worley(x / 6.5 + spec.seed, y / 6.5, spec.seed, 0.85);
    if (w.id < 0.25) return 0;
    return smooth(0.36, 0.22, w.d + (noise(x * 0.5, y * 0.5, spec.seed) - 0.5) * 0.12) * (0.6 + w.id * 0.4);
  };
  const ventral = (x, y) => {
    const n = (fbm(x * 0.25, y * 0.25, spec.seed + 5) - 0.5) * 3;
    const bellyD = sdEllipse(x, y, bc.x + rx * 0.42, bc.y + ry * 0.3, rx * 0.55, ry * 0.75);
    const throat = sdEllipse(x, y, hc.x + rh * 0.45, hc.y + rh * 0.55, rh * 0.85, rh * 0.32);
    return clamp(Math.max(smooth(1, -3, bellyD + n), smooth(1, -2, throat + n)));
  };
  return (x, y) => {
    const v = ventral(x, y);
    const m = markAt(x, y) * (1 - v);
    const c = mix(mix(base, belly, v), spot, m * 0.8);
    return [...c, m];
  };
}

export function buildFrog(spec) {
  const k = frogSkeleton(spec);
  const { rx, ry, rh, bc, hc } = k;
  const colour = frogColours(spec, k);
  const body = bodySdf(k);
  const box = { x0: bc.x - rx * 1.4 - k.tadpole, y0: hc.y - rh * 1.6, x1: hc.x + rh * 1.8, y1: 2 };
  const pieces = [];
  const skin = (o) => ({ texture: 'skin', albedo: colour, bounds: box, flow: () => 0, ink: 1.8, dotDensity: 0.1, ...o });
  if (k.tadpole > 0) {
    const line = tadpoleLine(k);
    pieces.push(skin({ name: 'tail', sdf: (x, y) => sdTube(x, y, line, 1).d, R: ry * 0.4, seed: 81, shade: 0.05, fadeInto: [{ sdf: body, from: 0.5, to: 4 }] }));
  }
  pieces.push(skin({ name: 'farHind', sdf: hindSdf(k, true), R: k.limb * 1.5, seed: 82, shade: 0.22, occluders: [body] }));
  pieces.push(skin({ name: 'farArm', sdf: armSdf(k, true), R: k.limb * 1.5, seed: 83, shade: 0.22, occluders: [body] }));
  pieces.push(skin({
    name: 'body', sdf: body, R: ry * 0.9, seed: 84, occluders: [hindSdf(k, false), armSdf(k, false)],
    detail: (ctx, view) => warts(ctx, view, spec, k, body),
  }));
  pieces.push(skin({ name: 'hind', sdf: hindSdf(k, false), R: rx * 0.45, seed: 85, fadeInto: [{ sdf: body, from: 2, to: 9, min: 0.35 }] }));
  pieces.push(skin({ name: 'arm', sdf: armSdf(k, false), R: k.limb * 1.6, seed: 86, fadeInto: [{ sdf: body, from: 1, to: 6, min: 0 }] }));
  const backTop = (x) => {
    let y = hc.y - rh * 1.5;
    while (y < bc.y && body(x, y) > 0) y += 0.4;
    return y;
  };
  return {
    sk: k, pieces, firstBody: pieces[0].name, lastBody: 'arm', firstHead: 'arm', shadow: [bc.x - rx * 1.05, hc.x + rh * 1.2],
    face: (ctx, view) => frogFace(ctx, view, spec, k),
    anchors: {
      headTop: { x: hc.x - rh * 0.85, y: hc.y - rh * 0.3 },
      hc, rh,
      back: { x0: bc.x - rx * 0.75, x1: bc.x + rx * 0.2, sdf: body, yTop: hc.y - rh * 1.5, yBot: bc.y },
      withers: { x: bc.x - rx * 0.05, y: backTop(bc.x - rx * 0.05) + ry * 0.25 },
      ridge: { x: bc.x - rx * 0.3, y: backTop(bc.x - rx * 0.3) + 1 },
      size: ry * 0.75,
    },
  };
}

function warts(ctx, view, spec, k, body) {
  const { bc, rx, ry } = k;
  const base = hex(spec.palette.skin);
  let n = 0;
  for (let i = 0; i < 70 && n < 22; i++) {
    const x = bc.x - rx + noise(i * 3.1, 0.5, spec.seed + 2) * rx * 2;
    const y = bc.y - ry * 1.1 + noise(0.5, i * 2.7, spec.seed + 3) * ry * 1.4;
    if (body(x, y) > -2) continue;
    n++;
    const p = view.px({ x, y });
    const r = (0.7 + noise(i, i, 4) * 0.9) * view.s * (0.6 + k.st * 0.15);
    fillPoly(ctx, ellipsePts(p.x, p.y, r, r * 0.85, 0, 14), `rgba(${mix(base, [255, 245, 210], 0.25).join(',')},0.8)`);
    inkLine(ctx, ellipsePts(p.x, p.y, r, r * 0.85, 0, 14).slice(2, 10), { width: 0.6 * view.line, alpha: 0.6, wobble: 0 });
  }
}

function frogFace(ctx, view, spec, k) {
  const { hc, rh } = k;
  const s = view.s;
  const er = rh * k.eye * s;
  const P = (x, y) => view.px({ x: hc.x + rh * x, y: hc.y + rh * y });
  const en = view.px(eyeNear(k));
  const ef = view.px(eyeFar(k));
  drawEye(ctx, ef.x + er * 0.08, ef.y + er * 0.02, er * 0.74, { iris: spec.palette.iris, pupil: 'bar', squash: 0.6, look: 0.2, line: view.line, flick: false, tall: 1 });
  drawEye(ctx, en.x + er * 0.05, en.y + er * 0.02, er * 0.86, { iris: spec.palette.iris, pupil: 'bar', squash: 0.98, look: 0.18, line: view.line, flick: false, tall: 1 });
  // Lower lid crease under the near eye.
  inkLine(ctx, ellipsePts(en.x, en.y + er * 0.12, er * 1.12, er * 1.0, 0, 40).slice(3, 17), { width: 1 * view.line, alpha: 0.55 });
  // The long smile from snout tip back under the eye; a nostril.
  const mz = k.g.muzzle;
  const tip = P(0.7 + 0.62 * mz, 0.28);
  const mouth = [tip, P(0.95 * mz, 0.42), P(0.45, 0.46), P(0, 0.4), P(-0.38, 0.3)];
  inkLine(ctx, mouth, { width: (i, t) => (0.9 + 1.4 * Math.sin(Math.PI * t)) * view.line, wobble: 0.2 });
  inkLine(ctx, [P(-0.45, 0.24), P(-0.38, 0.3), P(-0.36, 0.4)], { width: 1.1 * view.line, wobble: 0 });
  if (spec.mouth) fillPoly(ctx, [P(0.95 * mz, 0.42), P(0.45, 0.46), P(0.1, 0.42), P(0.4, 0.62), P(0.85 * mz, 0.55)], 'rgba(200,110,110,0.85)');
  const nos = P(0.95 + 0.6 * (mz - 1), -0.08);
  ctx.fillStyle = 'rgba(27,26,31,0.85)';
  ctx.beginPath();
  ctx.ellipse(nos.x, nos.y, 1.2 * view.line, 0.8 * view.line, -0.3, 0, Math.PI * 2);
  ctx.fill();
  if (k.st < 1.5) fillPoly(ctx, ellipsePts(P(0.35, 0.18).x, P(0.35, 0.18).y, rh * 0.22 * s, rh * 0.11 * s, 0, 20), 'rgba(235,120,120,0.25)');
}
