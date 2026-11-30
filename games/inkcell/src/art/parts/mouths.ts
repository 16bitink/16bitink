import { CYTO, PART_WASH } from '../palette';
import { INK, type Pt } from '../pen';
import { ellipseU, LINE, pts, ribbon, shine, washFill, type PartArt, type PartKit } from './kit';

/** Filter mouth, jaws and sucker. */

const TAU = Math.PI * 2;

/** Filter: depth of the oral groove per tier (units), membranelle count per tier. */
const FILTER = { depth: [0.13, 0.155, 0.18], hairs: [9, 13, 17], beat: 0.3, lip: 0.035 } as const;

/**
 * The oral groove: a half moon notched into the front of the cell (its
 * flat side a little outside the membrane, so it paints over the line).
 */
function groove(k: PartKit, depth: number, ry: number, out: number = FILTER.lip): Pt[] {
  return Array.from({ length: 25 }, (_, i) => {
    const t = -Math.PI / 2 + (i / 24) * Math.PI;
    return k.p(out - (depth + out) * Math.cos(t), ry * Math.sin(t));
  });
}

export const filterArt: PartArt = {
  frames: 3,
  fps: 9,
  layer: 'over',
  box: (_t, size, span) => ({ back: 0.3, front: size + 0.06, half: span + 0.12 }),
  draw(k) {
    const depth = FILTER.depth[k.tier - 1]!;
    const ry = k.span * 0.72;
    const mouth = groove(k, depth, ry);
    k.pen.fill(mouth, CYTO, 1);
    k.pen.fill(mouth, PART_WASH.flesh.wash, 0.55);
    const throat = groove(k, depth * 0.62, ry * 0.6, 0);
    k.pen.fill(throat, PART_WASH.flesh.deep, 0.85);
    k.pen.clipped(mouth, () => k.pen.hatch(mouth, 2, 0.5, 0.45, { alpha: 0.45 }));
    // The lip: the groove's inner edge, inked firmly, with lip corners curling in.
    const lip = mouth.slice(1, 24);
    k.pen.stroke(lip, LINE.contour * 1.2, INK, 1, false);
    k.pen.hair(groove(k, depth * 0.75, ry * 0.78, 0).slice(3, 9), 1.2, '#fffdf6', 0.8);
    if (k.tier === 3) k.pen.hair(groove(k, depth * 1.3, ry * 1.08), LINE.hair, INK, 0.5);
    // Membranelles: a fringe of hairs sweeping food into the mouth.
    const n = FILTER.hairs[k.tier - 1]!;
    for (let i = 0; i < n; i++) {
      const f = -1 + (2 * i) / (n - 1);
      const by = f * ry * 0.95;
      const sweep = FILTER.beat * Math.sin(Math.PI * 2 * k.phase + i * 0.7) - f * 0.35;
      const len = (k.size + 0.02) * (0.75 + 0.25 * (1 - f * f));
      const dir = f * 0.5 + sweep;
      const line = pts(k, [
        [FILTER.lip, by],
        [FILTER.lip + Math.cos(dir * 0.5) * len * 0.5, by + Math.sin(dir * 0.5) * len * 0.5],
        [FILTER.lip + Math.cos(dir) * len, by + Math.sin(dir) * len],
      ]);
      ribbon(k, line, k.u(0.017), k.u(0.004), INK, 0.8);
    }
  },
};

/** Jaws: how far each mandible swings open per frame (rad), teeth per tier. */
const JAW_OPEN = [0.06, 0.32, 0.58, 0.32] as const;
const JAW = { teeth: [2, 3, 4], bow: 0.1, width: [0.13, 0.15, 0.17] } as const;

function mandible(k: PartKit, side: number, open: number): Pt[] {
  const hinge = { x: -0.04, y: side * k.span * 0.62 };
  const w = JAW.width[k.tier - 1]!;
  const n = 14;
  const outer: [number, number][] = [];
  const inner: [number, number][] = [];
  for (let i = 0; i <= n; i++) {
    const t = i / n;
    const x = hinge.x + t * (k.size + 0.04);
    const bow = JAW.bow * k.size * Math.sin(Math.PI * t * 0.9);
    const yAxis = hinge.y * (1 - t) * (1 - t) + side * 0.015;
    const thick = w * Math.sin(Math.PI * Math.min(1, t * 1.1 + 0.08)) * (1 - t * 0.55);
    outer.push([x, yAxis + side * (bow + thick)]);
    inner.push([x, yAxis + side * bow * 0.35]);
  }
  const shape = [...outer, ...inner.reverse()];
  const c = Math.cos(open * side);
  const s = Math.sin(open * side);
  return shape.map(([x, y]) => {
    const dx = x - hinge.x;
    const dy = y - hinge.y;
    return k.p(hinge.x + dx * c - dy * s, hinge.y + dx * s + dy * c);
  });
}

export const jawsArt: PartArt = {
  frames: 4,
  fps: 7,
  layer: 'over',
  box: (_t, size, span) => ({ back: 0.14, front: size + 0.1, half: span * 0.62 + size * 0.7 + 0.1 }),
  draw(k) {
    const open = JAW_OPEN[k.frame % JAW_OPEN.length]!;
    // The gape behind the jaws.
    const gape = ellipseU(k, 0, 0, 0.06 + open * 0.08, k.span * 0.45, 26);
    k.pen.fill(gape, PART_WASH.flesh.deep, 0.65);
    k.pen.closed(gape, LINE.detail);
    for (const side of [-1, 1]) {
      const m = mandible(k, side, open);
      washFill(k, m, PART_WASH.horn, 0.85);
      k.pen.clipped(m, () => k.pen.hatch(m, 1.9, side * 0.7, 0.5, { alpha: 0.55 }));
      // Teeth: rounded nubs on the inner edge.
      const half = m.length / 2;
      const teeth = JAW.teeth[k.tier - 1]!;
      for (let i = 0; i < teeth; i++) {
        const q = m[Math.round(half + 2 + (i * (half - 5)) / teeth)]!;
        k.pen.dot(q.x, q.y - side * k.u(0.012), k.u(0.02), PART_WASH.ivory.wash, 1);
        k.pen.circle(q.x, q.y - side * k.u(0.012), k.u(0.02), LINE.hair);
      }
      k.pen.closed(m, LINE.contour);
      const glint = m[Math.round(half * 0.45)]!;
      k.pen.dot(glint.x, glint.y + side * k.u(0.02), k.u(0.014), '#fffdf6', 0.85);
      if (k.tier === 3) k.pen.hair(m.slice(2, Math.round(half * 0.8)).map((q) => ({ x: q.x, y: q.y - side * 3 })), LINE.hair, INK, 0.5);
    }
  },
};

/** Sucker: tube width per tier (units), disc pulse per frame. */
const SUCKER = { width: [0.06, 0.07, 0.075], pulse: [1, 1.18, 0.9], fan: 0.32 } as const;

function tube(k: PartKit, angle: number, len: number, pulse: number): void {
  const w = SUCKER.width[k.tier - 1]!;
  const c = Math.cos(angle);
  const s = Math.sin(angle);
  const at = (x: number, y: number): Pt => k.p(x * c - y * s, x * s + y * c);
  const body = [at(-0.06, -w), at(len, -w * 0.8), at(len, w * 0.8), at(-0.06, w)];
  washFill(k, body, PART_WASH.flesh, 0.5);
  const rings = 3 + k.tier * 2;
  for (let i = 1; i < rings; i++) {
    const x = (i / rings) * len;
    k.pen.hair([at(x, -w * 0.85), at(x + 0.012, 0), at(x, w * 0.85)], LINE.hair, INK, 0.55);
  }
  k.pen.stroke([at(-0.06, -w), at(len, -w * 0.8)], LINE.detail, INK, 1, false);
  k.pen.stroke([at(-0.06, w), at(len, w * 0.8)], LINE.detail, INK, 1, false);
  const disc = Array.from({ length: 24 }, (_, i) => {
    const a = (i / 24) * TAU;
    return at(len + 0.03 + Math.cos(a) * 0.035 * pulse, Math.sin(a) * w * 1.5 * pulse);
  });
  washFill(k, disc, PART_WASH.flesh, 0.75);
  k.pen.closed(disc, LINE.contour * 0.85);
  const centre = at(len + 0.035, 0);
  k.pen.dot(centre.x, centre.y, k.u(0.018 * pulse), PART_WASH.flesh.deep, 0.9);
}

export const suckerArt: PartArt = {
  frames: 3,
  fps: 6,
  layer: 'over',
  box: (_t, size) => ({ back: 0.1, front: size + 0.12, half: Math.sin(SUCKER.fan) * size + 0.16 }),
  draw(k) {
    const pulse = SUCKER.pulse[k.frame % SUCKER.pulse.length]!;
    if (k.tier === 3) [-SUCKER.fan, SUCKER.fan].forEach((a) => tube(k, a, k.size * 0.72, pulse));
    tube(k, 0, k.size - 0.07, pulse);
    shine(k, 0.08, -SUCKER.width[k.tier - 1]! * 0.45, 0.012);
  },
};
