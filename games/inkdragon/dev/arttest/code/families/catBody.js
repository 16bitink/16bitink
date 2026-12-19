// The cat family's skeleton: every measurement comes from stage tables times the
// monster's own proportion genes, so two cats of one stage can still read differently.
import { bezier, byStage, sdCone, sdEllipse, sdTube, smin, sminAll } from '../lib/core.js';

const STAGE = {
  leg: [8, 17, 25, 27],
  body: [30, 44, 58, 66],
  ry: [13.5, 12.5, 15.5, 19.5],
  head: [18, 16.5, 16.5, 18.5],
  neck: [0.5, 0.95, 1.2, 1.25],
  ear: [0.85, 1.2, 1.3, 1.35],
  earTuft: [0, 0.22, 0.4, 0.55],
  tail: [18, 30, 40, 46],
  tailR: [3.8, 3.8, 4.6, 6.4],
  mane: [0.3, 0.5, 0.8, 1.5],
  eye: [0.35, 0.31, 0.275, 0.26],
  limb: [4.2, 3.7, 4.5, 5.6],
};

/** Resolves the skeleton (units) for a cat spec. */
export function catSkeleton(spec) {
  const st = spec.stage;
  const g = { leg: 1, body: 1, head: 1, ear: 1, tail: 1, muzzle: 1, fluff: 1, eye: 1, chub: 1, tailPose: 'up', ...spec.prop };
  const L = byStage(STAGE.leg, st) * g.leg;
  const BL = byStage(STAGE.body, st) * g.body;
  const ry = byStage(STAGE.ry, st) * g.chub;
  const rh = byStage(STAGE.head, st) * g.head;
  const cy = -(L + ry);
  const neck = byStage(STAGE.neck, st);
  const hc = { x: BL * 0.47 + rh * 0.3, y: cy - ry * 0.55 - rh * neck };
  const limb = byStage(STAGE.limb, st) * Math.sqrt(g.chub);
  const sk = {
    st, g, L, BL, ry, rh, cy, hc, limb,
    ear: byStage(STAGE.ear, st) * g.ear,
    earTuft: byStage(STAGE.earTuft, st) * (g.tuft ?? 1),
    mane: byStage(STAGE.mane, st) * g.fluff,
    eye: byStage(STAGE.eye, st) * g.eye,
    tailLen: byStage(STAGE.tail, st) * g.tail,
    tailR: byStage(STAGE.tailR, st) * Math.sqrt(g.fluff),
  };
  sk.tail = tailLine(sk);
  return sk;
}

function tailLine(sk) {
  const { BL, cy, ry, tailLen: len } = sk;
  const root = { x: -BL * 0.47, y: cy - ry * 0.35 };
  const pose = sk.g.tailPose;
  const ctrl = pose === 'low'
    ? [{ x: root.x - len * 0.35, y: root.y + len * 0.25 }, { x: root.x - len * 0.75, y: root.y + len * 0.2 }, { x: root.x - len * 0.85, y: root.y - len * 0.25 }]
    : pose === 'curl'
      ? [{ x: root.x - len * 0.45, y: root.y - len * 0.05 }, { x: root.x - len * 0.75, y: root.y - len * 0.75 }, { x: root.x - len * 0.25, y: root.y - len * 0.8 }]
      : [{ x: root.x - len * 0.4, y: root.y + len * 0.1 }, { x: root.x - len * 0.62, y: root.y - len * 0.45 }, { x: root.x - len * 0.5, y: root.y - len * 0.92 }];
  const pts = bezier(root, ...ctrl, 16);
  return pts.map((p, i) => {
    const t = i / 16;
    const bush = 0.8 + 0.45 * Math.sin(Math.PI * Math.min(1, t * 1.15)) * sk.g.fluff + (sk.st >= 3 ? 0.25 * t : 0);
    return { x: p.x, y: p.y, r: sk.tailR * bush * (t > 0.92 ? 0.75 + (1 - t) * 3 : 1) };
  });
}

export function torsoSdf(sk) {
  const { BL, ry, cy, hc, rh } = sk;
  const neckTop = { x: hc.x - rh * 0.3, y: hc.y + rh * 0.35 };
  return (x, y) => sminAll([
    sdEllipse(x, y, BL * 0.26, cy + ry * 0.02, BL * 0.29, ry * 1.15),
    sdEllipse(x, y, -BL * 0.27, cy + 0.5, BL * 0.27, ry * 1.02),
    sdEllipse(x, y, 0, cy - ry * 0.05, BL * 0.42, ry * 0.8),
    sdCone(x, y, BL * 0.33, cy - ry * 0.2, neckTop.x, neckTop.y, ry * 0.95, rh * 0.62),
  ], Math.max(6, ry * 0.7));
}

export function headSdf(sk) {
  const { hc, rh, g } = sk;
  const m = g.muzzle;
  return (x, y) => sminAll([
    sdEllipse(x, y, hc.x, hc.y - rh * 0.05, rh * 0.95, rh * 0.85),
    sdEllipse(x, y, hc.x - rh * 0.1, hc.y + rh * 0.36, rh * 1.0, rh * 0.6),
    sdEllipse(x, y, hc.x + rh * (0.66 + 0.14 * (m - 1)), hc.y + rh * 0.3, rh * 0.38 * m, rh * 0.29),
    sdEllipse(x, y, hc.x + rh * 0.52, hc.y + rh * 0.58, rh * 0.24, rh * 0.16),
  ], rh * 0.22);
}

/** An ear as a tapered cone: near (side 0) or far (side 1). */
export function earGeom(sk, side) {
  const { hc, rh, ear } = sk;
  const base = side === 0 ? { x: hc.x - rh * 0.32, y: hc.y - rh * 0.6 } : { x: hc.x + rh * 0.36, y: hc.y - rh * 0.68 };
  const tip = side === 0
    ? { x: hc.x - rh * (0.5 + 0.1 * ear), y: hc.y - rh * (0.6 + 0.95 * ear) }
    : { x: hc.x + rh * (0.46 + 0.05 * ear), y: hc.y - rh * (0.68 + 0.85 * ear) };
  const rb = rh * (side === 0 ? 0.38 : 0.3) * Math.min(1.25, 0.6 + ear * 0.4);
  const round = sk.g.earRound ?? 0;
  const t = { x: base.x + (tip.x - base.x) * (1 - round * 0.35), y: base.y + (tip.y - base.y) * (1 - round * 0.35) };
  return { base, tip: t, rb: rb * (1 + round * 0.1), rt: rh * (0.05 + round * 0.2) };
}

export function earSdf(e) {
  return (x, y) => sdCone(x, y, e.base.x, e.base.y, e.tip.x, e.tip.y, e.rb, e.rt);
}

/** Joint positions of one leg. Walking pose: near front forward, far front back, hinds opposite. */
function legJoints(sk, hind, far) {
  const { BL, cy, ry, L, limb } = sk;
  const lift = far ? -1.2 : 0;
  const step = Math.max(2, L * 0.16) * (sk.g.stride ?? 1);
  const stride = far ? (hind ? step : -step) : (hind ? -step * 0.6 : step);
  if (!hind) {
    const x = BL * 0.3 + stride;
    return {
      sh: { x: BL * 0.25, y: cy - ry * 0.05 },
      elbow: { x: BL * 0.27 + stride * 0.3, y: cy + ry * 0.8 },
      wr: { x: x + limb * 0.1, y: -limb * 1.15 + lift },
      paw: { x: x + limb * 0.55, y: -limb * 0.62 + lift },
    };
  }
  return {
    hip: { x: -BL * 0.26, y: cy + ry * 0.15 },
    knee: { x: -BL * 0.17 + stride * 0.4, y: cy + ry * 0.75 },
    hock: { x: -BL * 0.4 + stride, y: -Math.max(L * 0.38, limb * 1.6) + lift },
    paw: { x: -BL * 0.3 + stride + limb * 0.4, y: -limb * 0.62 + lift },
  };
}

/** Legs: near/far x front/hind, each a soft union of cones ending in a round paw. */
export function legSdf(sk, hind, far) {
  const { BL, ry, limb } = sk;
  const j = legJoints(sk, hind, far);
  if (!hind) {
    return (px, py) => sminAll([
      sdEllipse(px, py, j.sh.x, j.sh.y + ry * 0.25, limb * 1.9, ry * 0.8, 0.15),
      sdCone(px, py, j.elbow.x, j.elbow.y, j.wr.x, j.wr.y, limb * 1.15, limb * 0.74),
      sdEllipse(px, py, j.paw.x, j.paw.y, limb * 1.15, limb * 0.64),
    ], limb * 0.75);
  }
  return (px, py) => sminAll([
    sdEllipse(px, py, j.hip.x, j.hip.y + 2, BL * 0.15 + 3, ry * 0.95, 0.45),
    sdCone(px, py, j.knee.x, j.knee.y, j.hock.x, j.hock.y, limb * 1.5, limb * 0.68),
    sdCone(px, py, j.hock.x, j.hock.y, j.paw.x - limb * 0.3, j.paw.y - limb * 0.2, limb * 0.68, limb * 0.72),
    sdEllipse(px, py, j.paw.x, j.paw.y, limb * 1.2, limb * 0.64),
  ], limb * 0.85);
}

export function pawOf(sk, hind, far) {
  const p = legJoints(sk, hind, far).paw;
  return { x: p.x + (hind ? 0 : 1), y: p.y };
}

export function tailSdf(sk) {
  return (x, y) => sdTube(x, y, sk.tail, 1.5).d;
}

export function tailT(sk) {
  return (x, y) => sdTube(x, y, sk.tail, 0).t;
}

/** Top of a shape at column x (scan down from y0), for placing back parts. */
export function topOf(sdf, x, y0, y1) {
  for (let y = y0; y < y1; y += 0.5) if (sdf(x, y) < 0) return y;
  return y1;
}

export { smin };
