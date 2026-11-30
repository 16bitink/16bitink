import { PART_WASH } from '../palette';
import { INK, type Pt } from '../pen';
import { ellipseU, LINE, onArc, pts, shine, washFill, type PartArt, type PartKit } from './kit';

/** Spike, toxin gland, shock organelle and shell plates. */

const TAU = Math.PI * 2;

export const spikeArt: PartArt = {
  frames: 3,
  fps: 8,
  layer: 'under',
  box: (_t, size, span) => ({ back: 0.14, front: size + 0.04, half: span * 0.6 + 0.12 }),
  draw(k) {
    const w = k.span * 0.55;
    const cone = pts(k, [[-0.12, -w], [k.size * 0.5, -w * 0.45], [k.size, 0], [k.size * 0.5, w * 0.45], [-0.12, w]]);
    washFill(k, cone, PART_WASH.ivory, 0.75);
    // Shade the lower flank with hatching, then a ridge line down the middle.
    const flank = pts(k, [[-0.12, 0], [k.size, 0], [k.size * 0.5, w * 0.45], [-0.12, w]]);
    k.pen.hatch(flank, 1.9, -0.25, 0.45, { alpha: 0.55 });
    k.pen.hair(pts(k, [[0, -w * 0.15], [k.size * 0.95, -0.004]]), LINE.hair, INK, 0.6);
    if (k.tier >= 2) {
      for (let i = 1; i <= k.tier; i++) {
        const x = (i / (k.tier + 1)) * k.size * 0.7;
        const hw = w * (1 - (x + 0.12) / (k.size + 0.12) * 0.9);
        k.pen.hair(pts(k, [[x, -hw], [x + 0.015, 0], [x, hw]]), LINE.hair, INK, 0.55);
      }
    }
    if (k.tier === 3) {
      // Two barbs half-way up.
      for (const side of [-1, 1]) {
        const x = k.size * 0.42;
        const barb = pts(k, [[x - 0.05, side * w * 0.5], [x + 0.08, side * (w * 0.5 + 0.09)], [x + 0.04, side * w * 0.4]]);
        washFill(k, barb, PART_WASH.ivory, 0.75);
        k.pen.closed(barb, LINE.detail);
      }
    }
    k.pen.stroke([...cone.slice(0, 3)], LINE.contour, INK);
    k.pen.stroke([...cone.slice(2)], LINE.contour, INK);
    shine(k, k.size * 0.35, -w * 0.28, 0.014);
  },
};

/** Toxin: droplet size per frame (0 = none yet). */
const TOXIN_DROP = [0.3, 0.65, 1] as const;

export const toxinArt: PartArt = {
  frames: 3,
  fps: 4,
  layer: 'over',
  box: (_t, size, span) => ({ back: 0.3, front: size + 0.12, half: span + 0.06 }),
  draw(k) {
    const r = k.span * 0.62;
    const chambers = k.tier;
    for (let i = chambers - 1; i >= 0; i--) {
      const cx = -0.08 - i * r * 0.55;
      const cy = (i % 2 === 0 ? 1 : -1) * i * r * 0.35;
      const sac = ellipseU(k, cx, cy, r * (1 - i * 0.15), r * 0.85 * (1 - i * 0.15), 30);
      washFill(k, sac, PART_WASH.poison, 0.6);
      k.pen.stipple(sac, 160, () => 0.35, 0.5, PART_WASH.poison.deep);
      k.pen.closed(sac, LINE.detail * 1.2);
      shine(k, cx - r * 0.35, cy - r * 0.4, r * 0.13);
    }
    // The duct to the pore, and a green drop gathering there.
    const neck = pts(k, [[r * 0.6 - 0.08, -r * 0.3], [k.size * 0.85, -0.03], [k.size * 0.85, 0.03], [r * 0.6 - 0.08, r * 0.3]]);
    washFill(k, neck, PART_WASH.poison, 0.7);
    k.pen.stroke([neck[0]!, neck[1]!], LINE.detail, INK, 1, false);
    k.pen.stroke([neck[2]!, neck[3]!], LINE.detail, INK, 1, false);
    const d = TOXIN_DROP[k.frame % TOXIN_DROP.length]! * 0.06;
    const drop = ellipseU(k, k.size * 0.85 + d, 0, d, d * 0.85, 20);
    washFill(k, drop, PART_WASH.venomDrop, 0.85);
    k.pen.closed(drop, LINE.hair * 1.3);
    shine(k, k.size * 0.85 + d * 0.7, -d * 0.35, d * 0.25);
  },
};

/** Shock: coil turns per tier; sparks per frame (frame 0 is quiet). */
const SHOCK = { coils: [1, 2, 3], sparks: [0, 3, 4, 2], knobs: [0, 6, 10] } as const;

function zigzag(k: PartKit, from: Pt, to: Pt, teeth: number, amp: number): Pt[] {
  const dx = to.x - from.x;
  const dy = to.y - from.y;
  const len = Math.hypot(dx, dy) || 1;
  return Array.from({ length: teeth + 1 }, (_, i) => {
    const t = i / teeth;
    const off = i === 0 || i === teeth ? 0 : (i % 2 === 0 ? 1 : -1) * amp * (0.6 + 0.4 * k.pen.rng());
    return { x: from.x + dx * t - (dy / len) * off, y: from.y + dy * t + (dx / len) * off };
  });
}

export const shockArt: PartArt = {
  frames: 4,
  fps: 10,
  layer: 'over',
  box: (_t, size, span) => ({ back: 0.12 + span, front: size + 0.22, half: span + 0.2 }),
  draw(k) {
    const cx = k.size * 0.35 - 0.06;
    const rx = k.size * 0.62;
    const ry = k.span * 0.7;
    const lens = ellipseU(k, cx, 0, rx, ry, 34);
    washFill(k, lens, PART_WASH.spark, 0.7);
    const coils = SHOCK.coils[k.tier - 1]!;
    for (let i = 0; i < coils; i++) {
      const y = ((i + 1) / (coils + 1) - 0.5) * ry * 1.4;
      const line = zigzag(k, k.p(cx - rx * 0.7, y), k.p(cx + rx * 0.7, y), 8, k.u(0.03));
      k.pen.hair(line, LINE.detail, PART_WASH.spark.deep, 0.95);
    }
    k.pen.closed(lens, LINE.contour);
    const knobs = SHOCK.knobs[k.tier - 1]!;
    for (let i = 0; i < knobs; i++) {
      const a = (i / knobs) * TAU;
      const c = k.p(cx + Math.cos(a) * rx * 1.02, Math.sin(a) * ry * 1.02);
      k.pen.dot(c.x, c.y, k.u(0.016), PART_WASH.spark.deep, 0.9);
    }
    shine(k, cx - rx * 0.4, -ry * 0.45, 0.02);
    // Sparks: tiny lightning bolts crackling around the lens.
    const sparks = SHOCK.sparks[k.frame % SHOCK.sparks.length]!;
    for (let i = 0; i < sparks; i++) {
      const a = -1.2 + k.pen.rng() * 2.4;
      const from = k.p(cx + Math.cos(a) * rx * 1.12, Math.sin(a) * ry * 1.15);
      const to = k.p(cx + Math.cos(a) * (rx + 0.16), Math.sin(a) * (ry + 0.13));
      const bolt = zigzag(k, from, to, 3, k.u(0.02));
      k.pen.hair(bolt, LINE.detail * 1.6, PART_WASH.spark.wash, 1);
      k.pen.hair(bolt, LINE.hair, INK, 0.9);
    }
  },
};

/** Plates: how many plates per tier and the curvature of the shell (units). */
const PLATES = { count: [2, 3, 4], arcRadius: 0.92, overlap: 0.12, pores: [0, 0, 5] } as const;

export const platesArt: PartArt = {
  frames: 3,
  fps: 8,
  layer: 'over',
  box: (_t, size, span) => ({
    back: PLATES.arcRadius * (1 - Math.cos(span)) + 0.1,
    front: size + 0.06,
    half: PLATES.arcRadius * Math.sin(span) + 0.12,
  }),
  draw(k) {
    const n = PLATES.count[k.tier - 1]!;
    const step = (2 * k.span) / n;
    for (let i = 0; i < n; i++) {
      const t0 = -k.span + i * step - (i > 0 ? PLATES.overlap * step : 0);
      const t1 = -k.span + (i + 1) * step;
      const steps = 12;
      const outer: Pt[] = [];
      const inner: Pt[] = [];
      for (let j = 0; j <= steps; j++) {
        const t = t0 + ((t1 - t0) * j) / steps;
        const rim = Math.sin((Math.PI * j) / steps);
        const o = onArc(PLATES.arcRadius, t);
        const lift = k.size * (0.55 + 0.45 * rim);
        outer.push(k.p(o.x + o.nx * lift, o.y + o.ny * lift));
        inner.push(k.p(o.x - o.nx * 0.03, o.y - o.ny * 0.03));
      }
      const plate = [...outer, ...inner.reverse()];
      washFill(k, plate, PART_WASH.horn, 0.7);
      k.pen.clipped(plate, () => k.pen.hatch(plate, 2.1, 1.1 + i * 0.3, 0.45, { alpha: 0.45 }));
      // Growth line along the plate, as on a shell.
      k.pen.hair(outer.map((q, j) => ({ x: (q.x * 2 + inner[steps - j]!.x) / 3, y: (q.y * 2 + inner[steps - j]!.y) / 3 })), LINE.hair, INK, 0.6);
      const pores = PLATES.pores[k.tier - 1]!;
      for (let j = 1; j <= pores; j++) {
        const q = outer[Math.round((j / (pores + 1)) * steps)]!;
        const r = inner[steps - Math.round((j / (pores + 1)) * steps)]!;
        k.pen.circle((q.x * 0.45 + r.x * 0.55), (q.y * 0.45 + r.y * 0.55), k.u(0.014), LINE.hair);
      }
      k.pen.closed(plate, LINE.contour * 0.9);
    }
  },
};
