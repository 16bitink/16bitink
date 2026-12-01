import { INK, type Pt } from '../../../../src/art/pen';
import { spline } from '../../kraken/whale';

/**
 * The meals painted for this video, live (they're small and few): a Pacific
 * salmon (chinook), a capelin, a Greenland halibut lying on the sand and an
 * amphipod. Placed by the body's centre, `len` px long (the halibut nose to
 * tail; the amphipod across its curl), facing `facing` (+1 right). Drawn in
 * a unit frame: x from -0.5 (tail) to 0.5 (snout), y down, scaled by len.
 * Washes in gradients, the light on the back, thin interior ink, a firm
 * outline and a real eye with a catchlight, like the game's fish.
 */

type Draw = (ctx: CanvasRenderingContext2D, lw: number, t: number) => void;

const sm = (pts: readonly (readonly [number, number])[], n = 6): Pt[] => spline(pts.map(([x, y]) => ({ x, y })), n);

function trace(ctx: CanvasRenderingContext2D, pts: readonly Pt[], close = true): void {
  ctx.beginPath();
  pts.forEach((p, i) => (i ? ctx.lineTo(p.x, p.y) : ctx.moveTo(p.x, p.y)));
  if (close) ctx.closePath();
}

function placed(ctx: CanvasRenderingContext2D, x: number, y: number, len: number, facing: 1 | -1, t: number, draw: Draw): void {
  if (len < 2) return;
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(len * facing, len);
  ctx.lineJoin = 'round';
  ctx.lineCap = 'round';
  draw(ctx, 1 / len, t);
  ctx.restore();
}

/** A fin: a vertical wash, fine rays from its root, an outline. */
function fin(ctx: CanvasRenderingContext2D, shape: readonly Pt[], root: Pt, top: string, bottom: string, lw: number, rays = 7): void {
  trace(ctx, shape);
  const ys = shape.map((p) => p.y);
  const g = ctx.createLinearGradient(0, Math.min(...ys), 0, Math.max(...ys));
  g.addColorStop(0, top);
  g.addColorStop(1, bottom);
  ctx.fillStyle = g;
  ctx.fill();
  ctx.save();
  ctx.clip();
  ctx.strokeStyle = 'rgba(20,22,26,0.35)';
  ctx.lineWidth = 0.7 * lw;
  const far = shape.filter((_, i) => i % Math.max(1, Math.floor(shape.length / rays)) === 0);
  for (const p of far) {
    ctx.beginPath();
    ctx.moveTo(root.x, root.y);
    ctx.lineTo(p.x, p.y);
    ctx.stroke();
  }
  ctx.restore();
  ctx.strokeStyle = INK;
  ctx.lineWidth = 1.2 * lw;
  trace(ctx, shape);
  ctx.stroke();
}

/** A fish's eye: a ring of iris, a big black pupil, a catchlight. */
function eye(ctx: CanvasRenderingContext2D, x: number, y: number, r: number, iris: string, lw: number): void {
  const g = ctx.createRadialGradient(x, y + r * 0.3, r * 0.2, x, y, r);
  g.addColorStop(0, iris);
  g.addColorStop(1, '#4b4a42');
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#07080a';
  ctx.beginPath();
  ctx.arc(x + r * 0.06, y + r * 0.04, r * 0.7, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = 'rgba(255,255,255,0.95)';
  ctx.beginPath();
  ctx.arc(x + r * 0.32, y - r * 0.3, r * 0.2, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = INK;
  ctx.lineWidth = 1 * lw;
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.stroke();
}

interface FishSpec {
  readonly top: readonly Pt[];
  readonly bottom: readonly Pt[];
  readonly tail: readonly Pt[];
  readonly fins: readonly { readonly shape: readonly Pt[]; readonly root: Pt }[];
  readonly stops: readonly (readonly [number, string])[];
  readonly finInk: readonly [string, string];
  readonly eye: readonly [number, number, number, string];
  readonly gill: readonly Pt[];
  readonly mouth: readonly Pt[];
  readonly marks?: (ctx: CanvasRenderingContext2D, lw: number) => void;
}

/** A fish side-on from its spec: tail and fins behind, the body washed from back to belly, its light, scales, gill, mouth and eye. */
function fish(ctx: CanvasRenderingContext2D, f: FishSpec, lw: number, t: number): void {
  const sway = 0.012 * Math.sin(t * 9);
  ctx.save();
  ctx.translate(-0.36, 0);
  ctx.rotate(sway * 3);
  ctx.translate(0.36, 0);
  fin(ctx, f.tail, { x: -0.36, y: 0 }, f.finInk[0], f.finInk[1], lw, 10);
  ctx.restore();
  for (const s of f.fins) fin(ctx, s.shape, s.root, f.finInk[0], f.finInk[1], lw);
  const body = [...f.top, { x: f.top[f.top.length - 1]!.x - 0.02, y: 0 }, ...[...f.bottom].reverse()];
  trace(ctx, body);
  const g = ctx.createLinearGradient(0, -0.14, 0, 0.12);
  for (const [at, c] of f.stops) g.addColorStop(at, c);
  ctx.fillStyle = g;
  ctx.fill();
  ctx.save();
  ctx.clip();
  // The light from above along the back, a sheen down the flank, shade under the belly.
  ctx.strokeStyle = 'rgba(255,255,255,0.35)';
  ctx.lineWidth = 2.4 * lw;
  trace(ctx, f.top.map((p) => ({ x: p.x, y: p.y + 0.018 })), false);
  ctx.stroke();
  const sheen = ctx.createLinearGradient(0, -0.03, 0, 0.04);
  sheen.addColorStop(0, 'rgba(255,255,255,0)');
  sheen.addColorStop(0.5, 'rgba(255,255,255,0.28)');
  sheen.addColorStop(1, 'rgba(255,255,255,0)');
  ctx.fillStyle = sheen;
  ctx.fillRect(-0.4, -0.03, 0.82, 0.07);
  ctx.strokeStyle = 'rgba(30,40,50,0.22)';
  ctx.lineWidth = 2 * lw;
  trace(ctx, f.bottom.map((p) => ({ x: p.x, y: p.y - 0.012 })), false);
  ctx.stroke();
  // Scales: a faint net of arcs.
  ctx.strokeStyle = 'rgba(30,40,50,0.12)';
  ctx.lineWidth = 0.6 * lw;
  for (let x = 0.28; x > -0.34; x -= 0.032) {
    for (let y = -0.1; y < 0.09; y += 0.028) {
      ctx.beginPath();
      ctx.arc(x, y + ((Math.round(x / 0.032) % 2) * 0.014), 0.017, -1.2, 1.2);
      ctx.stroke();
    }
  }
  f.marks?.(ctx, lw);
  ctx.restore();
  // The lateral line, the gill cover, the mouth.
  ctx.strokeStyle = 'rgba(27,26,31,0.45)';
  ctx.lineWidth = 0.8 * lw;
  ctx.beginPath();
  ctx.moveTo(0.3, -0.04);
  ctx.quadraticCurveTo(0, -0.03, -0.34, 0);
  ctx.stroke();
  ctx.strokeStyle = INK;
  ctx.lineWidth = 1 * lw;
  trace(ctx, f.gill, false);
  ctx.stroke();
  ctx.lineWidth = 1.2 * lw;
  trace(ctx, f.mouth, false);
  ctx.stroke();
  // The outline along the back and the belly (open at the tail, where the body runs on into the fin).
  ctx.lineWidth = 1.6 * lw;
  trace(ctx, f.top, false);
  ctx.stroke();
  trace(ctx, f.bottom, false);
  ctx.stroke();
  eye(ctx, f.eye[0], f.eye[1], f.eye[2], f.eye[3], lw);
}

// ---------------------------------------------------------------- salmon (chinook, ocean phase)

const SALMON: FishSpec = {
  top: sm([[0.5, 0.004], [0.475, -0.04], [0.42, -0.078], [0.3, -0.112], [0.14, -0.13], [-0.04, -0.122], [-0.2, -0.088], [-0.3, -0.058], [-0.365, -0.042]]),
  bottom: sm([[0.5, 0.004], [0.485, 0.03], [0.42, 0.064], [0.26, 0.096], [0.06, 0.104], [-0.14, 0.082], [-0.29, 0.048], [-0.365, 0.036]]),
  tail: sm([[-0.36, -0.045], [-0.42, -0.085], [-0.5, -0.135], [-0.475, -0.06], [-0.455, 0], [-0.475, 0.058], [-0.5, 0.125], [-0.42, 0.078], [-0.36, 0.04]], 4),
  fins: [
    { shape: sm([[0.11, -0.128], [0.06, -0.19], [0.0, -0.205], [-0.03, -0.175], [-0.06, -0.12]], 4), root: { x: 0.02, y: -0.125 } },
    { shape: sm([[-0.225, -0.08], [-0.25, -0.108], [-0.285, -0.1], [-0.28, -0.07]], 3), root: { x: -0.25, y: -0.075 } },
    { shape: sm([[-0.13, 0.078], [-0.17, 0.13], [-0.21, 0.13], [-0.24, 0.062]], 4), root: { x: -0.18, y: 0.07 } },
    { shape: sm([[0.03, 0.102], [-0.02, 0.15], [-0.06, 0.148], [-0.07, 0.098]], 3), root: { x: -0.02, y: 0.1 } },
    { shape: sm([[0.3, 0.05], [0.22, 0.1], [0.18, 0.098], [0.24, 0.05]], 3), root: { x: 0.27, y: 0.05 } },
  ],
  stops: [[0, '#2f5a63'], [0.28, '#4f7d82'], [0.42, '#9fb3b4'], [0.55, '#d5dcda'], [0.8, '#f1eee6'], [1, '#dcd5cc']],
  finInk: ['#6f8a8c', '#3e5257'],
  eye: [0.405, -0.022, 0.024, '#c8bf98'],
  gill: sm([[0.335, -0.07], [0.305, -0.02], [0.315, 0.04], [0.34, 0.075]], 4),
  mouth: sm([[0.5, 0.012], [0.45, 0.024], [0.41, 0.03]], 3),
  marks(ctx) {
    // Small black spots on the back (and on the tail, below), a faint pink along the flank.
    const pink = ctx.createLinearGradient(0, -0.02, 0, 0.05);
    pink.addColorStop(0, 'rgba(214,150,150,0)');
    pink.addColorStop(0.5, 'rgba(214,150,150,0.16)');
    pink.addColorStop(1, 'rgba(214,150,150,0)');
    ctx.fillStyle = pink;
    ctx.fillRect(-0.36, -0.02, 0.7, 0.07);
    ctx.fillStyle = 'rgba(14,18,20,0.8)';
    for (let i = 0; i < 46; i++) {
      const x = 0.3 - ((i * 0.6180339) % 1) * 0.66;
      const y = -0.12 + ((i * 0.41421) % 1) * 0.085;
      ctx.beginPath();
      ctx.ellipse(x, y, 0.006 + (i % 3) * 0.002, 0.0045, 0.4, 0, Math.PI * 2);
      ctx.fill();
    }
  },
};

export function drawSalmon(ctx: CanvasRenderingContext2D, x: number, y: number, len: number, facing: 1 | -1, t: number): void {
  placed(ctx, x, y, len, facing, t, (c, lw, tt) => {
    fish(c, SALMON, lw, tt);
    // Spots on both tail lobes and the dorsal fin; the chinook's black gum line on the lower jaw.
    c.fillStyle = 'rgba(14,18,20,0.75)';
    for (let i = 0; i < 16; i++) {
      const u = (i * 0.618) % 1;
      const v = ((i * 0.414) % 1) * 2 - 1;
      c.beginPath();
      c.arc(-0.4 - u * 0.08, v * (0.03 + u * 0.08), 0.005, 0, Math.PI * 2);
      c.fill();
    }
    for (let i = 0; i < 5; i++) {
      c.beginPath();
      c.arc(0.07 - i * 0.025, -0.15 + (i % 2) * 0.015, 0.004, 0, Math.PI * 2);
      c.fill();
    }
    c.strokeStyle = 'rgba(20,20,24,0.8)';
    c.lineWidth = 1.4 * lw;
    trace(c, sm([[0.49, 0.022], [0.45, 0.032], [0.42, 0.034]], 3), false);
    c.stroke();
  });
}

// ---------------------------------------------------------------- capelin

const CAPELIN: FishSpec = {
  top: sm([[0.5, 0], [0.47, -0.03], [0.4, -0.06], [0.26, -0.085], [0.08, -0.092], [-0.12, -0.078], [-0.27, -0.05], [-0.36, -0.032]]),
  bottom: sm([[0.5, 0], [0.48, 0.022], [0.4, 0.05], [0.24, 0.072], [0.04, 0.078], [-0.16, 0.06], [-0.3, 0.035], [-0.36, 0.028]]),
  tail: sm([[-0.355, -0.034], [-0.42, -0.07], [-0.5, -0.115], [-0.47, -0.05], [-0.45, 0], [-0.47, 0.048], [-0.5, 0.105], [-0.42, 0.062], [-0.355, 0.03]], 4),
  fins: [
    { shape: sm([[0.04, -0.09], [0.0, -0.14], [-0.04, -0.142], [-0.07, -0.088]], 3), root: { x: -0.01, y: -0.09 } },
    { shape: sm([[-0.22, -0.06], [-0.24, -0.08], [-0.265, -0.075], [-0.26, -0.054]], 3), root: { x: -0.24, y: -0.058 } },
    { shape: sm([[-0.1, 0.066], [-0.15, 0.108], [-0.22, 0.1], [-0.24, 0.048]], 4), root: { x: -0.16, y: 0.06 } },
    { shape: sm([[0.3, 0.04], [0.22, 0.085], [0.19, 0.082], [0.24, 0.04]], 3), root: { x: 0.27, y: 0.04 } },
  ],
  stops: [[0, '#4f6340'], [0.25, '#6f8556'], [0.42, '#a9b8a0'], [0.55, '#d6ddd4'], [0.8, '#f2f1ea'], [1, '#d8d9d1']],
  finInk: ['#9aa592', '#5d6b52'],
  eye: [0.41, -0.018, 0.03, '#d4d6cc'],
  gill: sm([[0.345, -0.055], [0.318, -0.01], [0.33, 0.045], [0.35, 0.062]], 4),
  mouth: sm([[0.5, 0.004], [0.46, 0.02], [0.42, 0.024]], 3),
  marks(ctx) {
    // The silver band along the flank.
    const band = ctx.createLinearGradient(0, -0.025, 0, 0.02);
    band.addColorStop(0, 'rgba(255,255,255,0)');
    band.addColorStop(0.5, 'rgba(235,245,248,0.5)');
    band.addColorStop(1, 'rgba(255,255,255,0)');
    ctx.fillStyle = band;
    ctx.fillRect(-0.36, -0.025, 0.74, 0.045);
  },
};

export function drawCapelin(ctx: CanvasRenderingContext2D, x: number, y: number, len: number, facing: 1 | -1, t: number): void {
  placed(ctx, x, y, len, facing, t, (c, lw, tt) => fish(c, CAPELIN, lw, tt));
}

// ---------------------------------------------------------------- Greenland halibut, lying on the sand

/** Seen a little from above as it lies on its blind side: the eyed side up, both eyes on it, the fin fringes all round, its edge and shadow under. */
export function drawHalibut(ctx: CanvasRenderingContext2D, x: number, y: number, len: number, facing: 1 | -1, t: number): void {
  placed(ctx, x, y, len, facing, t, (c, lw, tt) => {
    const breathe = 0.004 * Math.sin(tt * 2.4);
    // The shadow on the sand, and the body's near edge (its thickness).
    c.fillStyle = 'rgba(40,30,18,0.3)';
    c.beginPath();
    c.ellipse(-0.02, 0.07, 0.5, 0.05, 0, 0, Math.PI * 2);
    c.fill();
    const disc = sm([
      [0.5, 0.01], [0.46, -0.035], [0.36, -0.07], [0.16, -0.095], [-0.08, -0.095], [-0.26, -0.07], [-0.36, -0.035], [-0.38, 0],
      [-0.36, 0.035], [-0.26, 0.068], [-0.06, 0.088], [0.16, 0.086], [0.36, 0.064], [0.46, 0.04], [0.5, 0.01],
    ], 5);
    const edge = disc.map((p) => ({ x: p.x, y: p.y + 0.028 }));
    trace(c, edge);
    c.fillStyle = '#2f2b26';
    c.fill();
    c.strokeStyle = INK;
    c.lineWidth = 1.2 * lw;
    c.stroke();
    // The fin fringes along both edges of the eyed side, and the tail.
    // Each fringe runs most of the edge, widest in the middle and tapering out at both ends.
    const fringe = (sign: number): Pt[] => {
      const inner = disc.filter((p) => p.y * sign > 0 && p.x < 0.34 && p.x > -0.34).sort((a, b) => b.x - a.x);
      const outer = inner.map((p) => ({ x: p.x, y: p.y + sign * 0.032 * Math.sin((Math.PI * (0.34 - p.x)) / 0.68) ** 0.6 }));
      return [...outer, ...[...inner].reverse()];
    };
    for (const sign of [-1, 1]) {
      const f = fringe(sign);
      trace(c, f);
      c.fillStyle = '#4a4339';
      c.fill();
      c.save();
      c.clip();
      c.strokeStyle = 'rgba(16,14,12,0.45)';
      c.lineWidth = 0.6 * lw;
      for (let fx = 0.34; fx > -0.34; fx -= 0.014) {
        c.beginPath();
        c.moveTo(fx, 0);
        c.lineTo(fx - 0.006, sign * 0.2);
        c.stroke();
      }
      c.restore();
      c.strokeStyle = INK;
      c.lineWidth = 1 * lw;
      trace(c, f);
      c.stroke();
    }
    const tail = sm([[-0.36, -0.03], [-0.44, -0.07], [-0.5, -0.075], [-0.485, 0], [-0.5, 0.07], [-0.44, 0.065], [-0.36, 0.03]], 4);
    fin(c, tail, { x: -0.37, y: 0 }, '#544c40', '#3a342c', lw, 10);
    // The eyed side: dark brown-grey, mottled, the light on its upper half.
    trace(c, disc);
    const g = c.createLinearGradient(0, -0.1, 0, 0.09);
    g.addColorStop(0, '#6a6253');
    g.addColorStop(0.5, '#575045');
    g.addColorStop(1, '#433d35');
    c.fillStyle = g;
    c.fill();
    c.save();
    c.clip();
    for (let i = 0; i < 40; i++) {
      const u = (i * 0.618034) % 1;
      const v = (i * 0.754877) % 1;
      c.fillStyle = i % 3 ? 'rgba(30,26,20,0.22)' : 'rgba(190,176,150,0.18)';
      c.beginPath();
      c.ellipse(0.4 - u * 0.76, -0.08 + v * 0.16, 0.008 + (i % 4) * 0.003, 0.006, u * 3, 0, Math.PI * 2);
      c.fill();
    }
    c.strokeStyle = 'rgba(255,248,230,0.25)';
    c.lineWidth = 2 * lw;
    c.beginPath();
    c.moveTo(0.36, -0.06);
    c.quadraticCurveTo(0, -0.09, -0.3, -0.055);
    c.stroke();
    // The lateral line, nearly straight down the middle.
    c.strokeStyle = 'rgba(25,22,18,0.5)';
    c.lineWidth = 0.8 * lw;
    c.beginPath();
    c.moveTo(0.3, -0.01 + breathe);
    c.quadraticCurveTo(0.24, -0.03, 0.16, -0.012);
    c.lineTo(-0.34, 0);
    c.stroke();
    c.restore();
    c.strokeStyle = INK;
    c.lineWidth = 1.5 * lw;
    trace(c, disc);
    c.stroke();
    // The gill cover's curve, the big mouth, and both eyes on the up side.
    c.lineWidth = 1 * lw;
    trace(c, sm([[0.33, -0.07], [0.3, -0.02], [0.32, 0.04], [0.35, 0.07]], 4), false);
    c.stroke();
    c.lineWidth = 1.3 * lw;
    trace(c, sm([[0.5, 0.012], [0.45, 0.03], [0.4, 0.034]], 3), false);
    c.stroke();
    eye(c, 0.405, -0.035, 0.019, '#b8ad8e', lw);
    eye(c, 0.43, 0.012, 0.017, '#b8ad8e', lw);
  });
}

// ---------------------------------------------------------------- amphipod

/** Curled, shrimp-like and flattened sideways: a C of plated segments, many legs under it, two pairs of antennae, pinkish tan. */
export function drawAmphipod(ctx: CanvasRenderingContext2D, x: number, y: number, len: number, facing: 1 | -1, t: number): void {
  placed(ctx, x, y, len, facing, t, (c, lw, tt) => {
    const kick = Math.sin(tt * 8 + x);
    const segs = 11;
    // From the head (right, a little up) over the back and round under: the curl opens toward the legs.
    const a0 = -0.55;
    const a1 = -4.35 + 0.08 * kick;
    const R = 0.3;
    const at = (a: number, r: number): Pt => ({ x: Math.cos(a) * r, y: Math.sin(a) * r * 0.86 });
    // The legs first, from under each body plate, inward to the curl's middle.
    c.strokeStyle = '#a86e55';
    c.lineWidth = 1.1 * lw;
    for (let i = 1; i < segs - 2; i++) {
      const a = a0 + ((a1 - a0) * (i + 0.5)) / segs;
      const p = at(a, R - 0.1);
      const q = at(a - 0.25 + 0.06 * Math.sin(tt * 10 + i), R - 0.27);
      c.beginPath();
      c.moveTo(p.x, p.y);
      c.quadraticCurveTo((p.x + q.x) / 2 + 0.03, (p.y + q.y) / 2, q.x, q.y);
      c.stroke();
    }
    // The plated body: each segment a band between the inner and outer curve, the head biggest, the tail end narrowing.
    for (let i = segs - 1; i >= 0; i--) {
      const u0 = i / segs;
      const u1 = (i + 1.08) / segs;
      const w = 0.17 * (1 - 0.55 * Math.max(0, (i - 6) / 5)) * (i === 0 ? 1.12 : 1);
      const [b0, b1] = [a0 + (a1 - a0) * u0, a0 + (a1 - a0) * u1];
      const shape = [at(b0, R + w * 0.4), at((b0 + b1) / 2, R + w * 0.45), at(b1, R + w * 0.4), at(b1, R - w * 0.6), at(b0, R - w * 0.6)];
      trace(c, shape);
      const g = c.createLinearGradient(shape[1]!.x, shape[1]!.y, shape[3]!.x, shape[3]!.y);
      g.addColorStop(0, '#f0cdb2');
      g.addColorStop(0.5, '#d99f84');
      g.addColorStop(1, '#a96a52');
      c.fillStyle = g;
      c.fill();
      c.strokeStyle = 'rgba(27,26,31,0.75)';
      c.lineWidth = 0.9 * lw;
      c.stroke();
    }
    // The light along the back of the curl.
    c.strokeStyle = 'rgba(255,240,226,0.6)';
    c.lineWidth = 1.6 * lw;
    c.beginPath();
    for (let i = 0; i <= 20; i++) {
      const p = at(a0 + ((a1 - a0) * i) / 20, R + 0.04);
      if (i) c.lineTo(p.x, p.y);
      else c.moveTo(p.x, p.y);
    }
    c.stroke();
    // The tail fan, the head's eye and its two pairs of antennae.
    const tip = at(a1, R - 0.02);
    c.fillStyle = '#c98d72';
    c.strokeStyle = INK;
    c.lineWidth = 0.9 * lw;
    for (const s of [-0.35, 0, 0.35]) {
      c.beginPath();
      c.ellipse(tip.x - 0.03, tip.y - 0.04, 0.045, 0.014, a1 + Math.PI / 2 + s, 0, Math.PI * 2);
      c.fill();
      c.stroke();
    }
    const head = at(a0, R);
    c.fillStyle = '#1a1210';
    c.beginPath();
    c.ellipse(head.x + 0.02, head.y + 0.01, 0.026, 0.038, 0.4, 0, Math.PI * 2);
    c.fill();
    c.fillStyle = 'rgba(255,255,255,0.8)';
    c.beginPath();
    c.arc(head.x + 0.028, head.y - 0.008, 0.008, 0, Math.PI * 2);
    c.fill();
    c.strokeStyle = '#8f5c46';
    c.lineWidth = 1.1 * lw;
    for (const [len2, lift] of [[0.42, -0.5], [0.32, -0.15]] as const) {
      c.beginPath();
      c.moveTo(head.x + 0.03, head.y - 0.04);
      c.quadraticCurveTo(head.x + len2 * 0.5, head.y + lift * len2 - 0.05 * kick, head.x + len2, head.y + lift * len2 * 1.3);
      c.stroke();
    }
  });
}
