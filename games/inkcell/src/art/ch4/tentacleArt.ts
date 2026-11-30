import { makeCanvas, Pen, type Pt } from '../pen';

/**
 * One Hydra tentacle, baked once as a horizontal strip (base on the left,
 * tip on the right) that the scene bends along the arm's polyline (a Rope).
 * Drawn to sit with the generated Hydra: a translucent sage wash, darker at
 * the edges and stippled there, rings of little cream nematocyst bumps (some
 * poking out of the silhouette), a wobbly pen contour and a peach-tinted tip.
 * The strip's full height is 1.25 × the arm's hit width: a faint band of wash
 * at exactly the hit width keeps the reach honest where the body tapers.
 */
export const TENTACLE_KEY = 'boss-hydra-tentacle';
export const TENTACLE_W = 512;
export const TENTACLE_H = 96;
/** The strip's half height over the arm's hit radius. */
export const TENTACLE_PAD = 1.25;

const C = TENTACLE_H / 2;
const HIT = C / TENTACLE_PAD;
const INK = '#1b1a1f';
const TEAL = '#5d876f';

const smooth = (e0: number, e1: number, x: number): number => {
  const u = Math.max(0, Math.min(1, (x - e0) / (e1 - e0)));
  return u * u * (3 - 2 * u);
};

/** Half width of the body at u (0 base .. 1 tip), in strip pixels. */
function halfWidth(u: number): number {
  return HIT * (1 - 0.5 * u ** 1.15) * (1 - 0.5 * smooth(0.88, 1, u));
}

/** The body's outline scaled by k round the middle line (k = 1 the contour). */
function shape(k: number, lift = 0): Pt[] {
  const n = 48;
  const top: Pt[] = [];
  const bot: Pt[] = [];
  for (let i = 0; i <= n; i++) {
    const u = (i / n) * 0.97;
    const x = u * TENTACLE_W;
    top.push({ x, y: C - halfWidth(u) * k - lift });
    bot.push({ x, y: C + halfWidth(u) * k - lift });
  }
  const tipR = halfWidth(0.97) * k;
  const cap: Pt[] = [];
  for (let i = 1; i < 8; i++) {
    const a = -Math.PI / 2 + (i / 8) * Math.PI;
    cap.push({ x: 0.97 * TENTACLE_W + Math.cos(a) * tipR, y: C - lift + Math.sin(a) * tipR });
  }
  return [...top, ...cap, ...bot.reverse()];
}

export function tentacleCanvas(): HTMLCanvasElement {
  const { canvas, ctx } = makeCanvas(TENTACLE_W, TENTACLE_H);
  const pen = new Pen(ctx, 77, 0.7);
  // the hit width, a faint feathered band (base to the tip's end)
  const band = ctx.createLinearGradient(0, C - HIT, 0, C + HIT);
  band.addColorStop(0, 'rgba(125,150,110,0)');
  band.addColorStop(0.12, 'rgba(125,150,110,0.16)');
  band.addColorStop(0.88, 'rgba(125,150,110,0.16)');
  band.addColorStop(1, 'rgba(125,150,110,0)');
  ctx.fillStyle = band;
  ctx.fillRect(0, C - HIT, TENTACLE_W * 0.99, HIT * 2);
  // translucent body: deeper at the edges, a pale core lifted to the light
  pen.fill(shape(1), '#c3cd9f', 0.78);
  pen.fill(shape(0.7), '#e7e3c0', 0.7);
  pen.fill(shape(0.34, HIT * 0.18), '#fbf3dc', 0.55);
  // the tip warms to peach like the generated arms' tips
  const tip = ctx.createLinearGradient(TENTACLE_W * 0.86, 0, TENTACLE_W, 0);
  tip.addColorStop(0, 'rgba(240,190,160,0)');
  tip.addColorStop(1, 'rgba(240,190,160,0.75)');
  pen.clipped(shape(1), () => {
    ctx.fillStyle = tip;
    ctx.fillRect(TENTACLE_W * 0.86, 0, TENTACLE_W * 0.14, TENTACLE_H);
  });
  // stipple shading, gathering at the edges
  pen.stipple(shape(1), 1500, (x, y) => {
    const e = Math.abs(y - C) / Math.max(1, halfWidth(x / TENTACLE_W));
    return 0.1 + 0.9 * e * e;
  }, 1.7, TEAL);
  // a fine gut line down the middle
  const mid: Pt[] = [];
  for (let i = 0; i <= 20; i++) mid.push({ x: (i / 20) * TENTACLE_W * 0.9, y: C + Math.sin(i * 0.9) * 1.2 });
  pen.hair(mid, 2, '#7d8f5c', 0.3);
  // the contour: along the top, round the tip, back along the bottom (the base stays open under the head)
  pen.stroke(shape(1), 5.5, INK, 0.9);
  rings(pen);
  // the base fades in: it comes out from under the head's rim
  ctx.globalCompositeOperation = 'destination-in';
  const base = ctx.createLinearGradient(0, 0, TENTACLE_W * 0.07, 0);
  base.addColorStop(0, 'rgba(0,0,0,0)');
  base.addColorStop(1, 'rgba(0,0,0,1)');
  ctx.fillStyle = base;
  ctx.fillRect(0, 0, TENTACLE_W, TENTACLE_H);
  ctx.globalCompositeOperation = 'source-over';
  return canvas;
}

/** Rings of nematocyst bumps wrapping the tube; the edge ones break the silhouette. */
function rings(pen: Pen): void {
  for (let x = 30; x < TENTACLE_W * 0.9; x += 46) {
    const u = x / TENTACLE_W;
    const hw = halfWidth(u);
    const br = Math.max(3.2, hw * 0.19);
    for (const v of [-1, -0.45, 0.2, 1]) {
      // the ring bows towards the tip in the middle: it wraps round the tube
      const bx = x + Math.cos((v * Math.PI) / 2) * hw * 0.22;
      const by = C + v * hw * 0.92;
      const edge = Math.abs(v) === 1;
      // not a bead chain: each ring a little uneven, the inner bumps soft wash, only the edge ones inked
      const jx = bx + pen.jitter(hw * 0.12);
      const rr = br * (edge ? 1.05 : 0.85) * (0.8 + pen.rng() * 0.4);
      if (edge && pen.rng() < 0.3) continue;
      pen.dot(jx, by, rr, '#f8eed6', edge ? 1 : 0.7);
      if (edge) pen.circle(jx, by, rr, 1.8, INK);
      else pen.circle(jx, by, rr, 1.2, TEAL);
      pen.dot(jx + rr * 0.2, by + rr * 0.15, rr * 0.35, TEAL, 0.6);
    }
  }
}
