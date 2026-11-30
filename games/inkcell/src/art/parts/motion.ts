import { PART_WASH } from '../palette';
import { INK, type Pt } from '../pen';
import { ellipseU, LINE, onArc, pts, ribbon, shine, washFill, type PartArt, type PartKit } from './kit';

/** Whip tail, cilia fringe, jet vacuole and feelers: the parts that move. */

const TAU = Math.PI * 2;

/** Whip: wave height (units) and wavelength as a fraction of length, per tier. */
const WHIP = { amp: [0.1, 0.12, 0.14], wavelength: 0.6, samples: 40, base: [0, 0.07, 0.09] } as const;

function whipLine(k: PartKit, len: number, amp: number, shift: number, offset: number): Pt[] {
  return Array.from({ length: WHIP.samples }, (_, i) => {
    const t = i / (WHIP.samples - 1);
    const x = t * len;
    const env = Math.pow(t, 0.85);
    const y = offset * (1 - t) + amp * env * Math.sin(TAU * (x / (len * WHIP.wavelength)) - TAU * k.phase + shift);
    return k.p(x, y);
  });
}

/** Fine side hairs (mastigonemes) along a tier-3 whip. */
function tinsel(k: PartKit, line: readonly Pt[]): void {
  for (let i = 6; i < line.length - 2; i += 2) {
    const a = line[i - 1]!;
    const b = line[i + 1]!;
    const len = Math.hypot(b.x - a.x, b.y - a.y) || 1;
    const nx = -(b.y - a.y) / len;
    const ny = (b.x - a.x) / len;
    const h = k.u(0.045) * (1 - i / line.length);
    const c = line[i]!;
    k.pen.hair([{ x: c.x - nx * h, y: c.y - ny * h }, { x: c.x + nx * h, y: c.y + ny * h }], LINE.hair, INK, 0.5);
  }
}

export const whipArt: PartArt = {
  frames: 8,
  fps: 14,
  layer: 'under',
  box: (tier, size) => ({ back: 0.16, front: size + 0.04, half: WHIP.amp[tier - 1]! + 0.1 }),
  draw(k) {
    const amp = WHIP.amp[k.tier - 1]!;
    const strands = k.tier === 3 ? [-0.035, 0.035] : [0];
    strands.forEach((off, i) => {
      const line = whipLine(k, k.size * (i === 0 ? 1 : 0.92), amp, i * 0.9, off);
      ribbon(k, line, k.u(0.06 + 0.008 * k.tier) * (strands.length > 1 ? 0.75 : 1), k.u(0.009));
      if (k.tier === 3) tinsel(k, line);
    });
    const r = WHIP.base[k.tier - 1]!;
    if (r > 0) {
      // Basal body: a little hatched bulb where the whip leaves the cell.
      const bulb = ellipseU(k, -0.02, 0, r * 1.2, r);
      washFill(k, bulb, PART_WASH.horn, 0.6);
      k.pen.hatch(bulb, 2.2, 0.9, 0.45, { alpha: 0.5 });
      k.pen.closed(bulb, LINE.detail);
    }
  },
};

/** Cilia: hairs per radian of fringe, bend of the beat, curvature of the fringe (units). */
const CILIA = { perRad: 15, bend: 0.38, arcRadius: 0.7, waves: 2.2 } as const;

export const ciliaArt: PartArt = {
  frames: 4,
  fps: 10,
  layer: 'under',
  box: (_t, size, span) => ({
    back: CILIA.arcRadius * (1 - Math.cos(span)) + 0.08,
    front: size + 0.06,
    half: CILIA.arcRadius * Math.sin(span) + size * 0.7,
  }),
  draw(k) {
    const n = Math.max(5, Math.round(k.span * 2 * CILIA.perRad));
    const rows = k.tier === 3 ? [1, 0.7] : [1];
    rows.forEach((row, ri) => {
      for (let i = 0; i < n; i++) {
        const t = -k.span + ((i + ri * 0.5) / (n - 1)) * 2 * k.span;
        if (Math.abs(t) > k.span) continue;
        const b = onArc(CILIA.arcRadius, t);
        // Metachronal wave: neighbours beat a little later.
        const beat = Math.sin(TAU * k.phase - t * CILIA.waves * TAU / 2);
        const len = k.size * row * (0.88 + 0.12 * Math.cos(i * 1.7));
        const tx = -b.ny;
        const ty = b.nx;
        const bend = CILIA.bend * len * beat;
        const base = { x: b.x - b.nx * 0.04, y: b.y - b.ny * 0.04 };
        const mid = { x: b.x + b.nx * len * 0.55 + tx * bend * 0.35, y: b.y + b.ny * len * 0.55 + ty * bend * 0.35 };
        const tip = { x: b.x + b.nx * len + tx * bend, y: b.y + b.ny * len + ty * bend };
        const line = [base, mid, tip].map((q) => k.p(q.x, q.y));
        ribbon(k, line, k.u(0.018), k.u(0.005), INK, ri === 0 ? 0.85 : 0.55);
      }
    });
  },
};

/** Jet: sac squeeze per frame (1 = full). */
const JET_PULSE = [1, 0.92, 0.74, 0.88] as const;

export const jetArt: PartArt = {
  frames: 4,
  fps: 6,
  layer: 'under',
  box: (_t, size, span) => ({ back: 0.2, front: size + 0.22, half: Math.max(span, 0.3) }),
  draw(k) {
    const squeeze = JET_PULSE[k.frame % JET_PULSE.length]!;
    const r = k.span * 0.75 * squeeze;
    const cx = k.size * 0.32;
    const chambers = k.tier === 3 ? [cx - 0.06, cx + 0.1] : [cx];
    chambers.forEach((x, i) => {
      const sac = ellipseU(k, x, 0, r * (i === 0 ? 1 : 0.7), r * (i === 0 ? 1 : 0.7), 32);
      washFill(k, sac, PART_WASH.water, 0.55);
      for (let ring = 1; ring <= 2 + k.tier; ring++) {
        const f = ring / (3 + k.tier);
        k.pen.hair(ellipseU(k, x, 0, r * f, r * f * 0.95, 24).concat([k.p(x + r * f, 0)]), LINE.hair, INK, 0.35);
      }
      k.pen.closed(sac, LINE.detail * 1.3);
      shine(k, x - r * 0.35, -r * 0.4, r * 0.12);
    });
    if (k.tier >= 2) {
      // Feeding canals radiating into the sac.
      for (let i = 0; i < 6; i++) {
        const a = Math.PI * 0.55 + (i / 5) * Math.PI * 0.9;
        k.pen.hair(pts(k, [[cx + Math.cos(a) * r, Math.sin(a) * r], [cx + Math.cos(a) * r * 1.5, Math.sin(a) * r * 1.5]]), LINE.hair, INK, 0.6);
      }
    }
    // Nozzle.
    const neck = r * 0.38;
    const nozzle = pts(k, [[cx + r * 0.8, -neck], [k.size, -neck * 0.55], [k.size + 0.03, 0], [k.size, neck * 0.55], [cx + r * 0.8, neck]]);
    washFill(k, nozzle, PART_WASH.water, 0.7);
    k.pen.stroke(nozzle, LINE.detail, INK, 1, false);
    if (squeeze < 0.8) {
      // The squirt: a few beads of water leaving the nozzle.
      [0.06, 0.12, 0.18].forEach((d, i) => {
        const c = k.p(k.size + d, (i - 1) * 0.025);
        k.pen.circle(c.x, c.y, k.u(0.022 - i * 0.004), LINE.hair);
      });
    }
  },
};

/** Feelers: how far apart the pair leaves the membrane and how much they sway (units). */
const FEELER = { root: 0.08, spread: 0.32, sway: 0.05, samples: 18 } as const;

function feelerLine(k: PartKit, side: number): Pt[] {
  const sway = FEELER.sway * Math.sin(TAU * k.phase + side);
  return Array.from({ length: FEELER.samples }, (_, i) => {
    const t = i / (FEELER.samples - 1);
    const x = -0.04 + t * k.size;
    const y = side * (FEELER.root + FEELER.spread * k.size * t * t) + sway * t * t;
    return k.p(x, y);
  });
}

export const feelersArt: PartArt = {
  frames: 4,
  fps: 5,
  layer: 'under',
  box: (_t, size) => ({ back: 0.08, front: size + 0.1, half: FEELER.root + FEELER.spread * size + FEELER.sway + 0.12 }),
  draw(k) {
    for (const side of [-1, 1]) {
      const line = feelerLine(k, side);
      ribbon(k, line, k.u(0.04), k.u(0.014));
      if (k.tier >= 2) {
        for (let i = 3; i < line.length - 1; i += 2) {
          const c = line[i]!;
          k.pen.dot(c.x, c.y, k.u(0.012), INK, 0.7);
        }
      }
      if (k.tier === 3) {
        // Two side branches, each ending in a small bead.
        [0.45, 0.7].forEach((t) => {
          const c = line[Math.round(t * (line.length - 1))]!;
          const tip = { x: c.x + k.u(0.12), y: c.y + side * k.u(0.1) };
          ribbon(k, [c, { x: (c.x + tip.x) / 2, y: (c.y + tip.y) / 2 + side * k.u(0.01) }, tip], k.u(0.022), k.u(0.01));
          k.pen.dot(tip.x, tip.y, k.u(0.022), INK, 0.9);
        });
      }
      const end = line[line.length - 1]!;
      const r = k.u(0.035 + 0.008 * k.tier);
      k.pen.dot(end.x, end.y, r, PART_WASH.horn.deep, 0.9);
      k.pen.circle(end.x, end.y, r, LINE.detail);
      k.pen.dot(end.x - r * 0.35, end.y - r * 0.35, r * 0.3, '#fffdf6', 0.9);
    }
  },
};
