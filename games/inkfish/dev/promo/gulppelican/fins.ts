import { INK, type Pt } from '../../../src/art/pen';
import { path, smoothLoop, turn } from '../seal/art/paint';

/**
 * The trevally's fins (own units of ./trevally.ts): the deeply forked tail,
 * the low spiny first dorsal, the falcate second dorsal and anal lobes, the
 * pelvics and the long sickle pectoral. Dusky slate with darker edges and
 * thin ray lines; the pectoral a paler, see-through-looking silver.
 */

type Layer = 'back' | 'front';

/** A sharp-cornered fin: Catmull-smoothed, a doubled point keeps its tip sharp. */
const fin = (pts: readonly Pt[], sharp: readonly number[]): Pt[] =>
  smoothLoop(pts.flatMap((p, i) => (sharp.includes(i) ? [p, p] : [p])), 5);

const TAIL_ROOT: Pt = { x: -425, y: 0 };
const TAIL: readonly Pt[] = [
  { x: -424, y: -26 }, { x: -470, y: -88 }, { x: -525, y: -170 }, { x: -572, y: -238 }, { x: -548, y: -150 }, { x: -505, y: -60 }, { x: -478, y: 0 },
  { x: -505, y: 60 }, { x: -548, y: 150 }, { x: -572, y: 238 }, { x: -525, y: 170 }, { x: -470, y: 88 }, { x: -424, y: 26 },
];
const SECOND_DORSAL: readonly Pt[] = [{ x: 45, y: -240 }, { x: 10, y: -318 }, { x: -18, y: -342 }, { x: -60, y: -276 }, { x: -150, y: -212 }, { x: -262, y: -128 }, { x: -240, y: -110 }, { x: -60, y: -200 }];
const ANAL: readonly Pt[] = [{ x: -40, y: 212 }, { x: -60, y: 290 }, { x: -86, y: 310 }, { x: -120, y: 250 }, { x: -190, y: 186 }, { x: -270, y: 122 }, { x: -250, y: 104 }, { x: -110, y: 190 }];
const PECTORAL: readonly Pt[] = [{ x: 255, y: 52 }, { x: 170, y: 36 }, { x: 60, y: 30 }, { x: -60, y: 18 }, { x: 30, y: 62 }, { x: 150, y: 90 }, { x: 245, y: 98 }];
const PELVIC: readonly Pt[] = [{ x: 230, y: 205 }, { x: 170, y: 262 }, { x: 140, y: 280 }, { x: 165, y: 236 }, { x: 200, y: 212 }];

function paintFin(ctx: CanvasRenderingContext2D, shape: readonly Pt[], from: Pt, to: Pt, stops: readonly (readonly [number, string])[], px: number, rays: readonly (readonly [Pt, Pt])[]): void {
  const g = ctx.createLinearGradient(from.x, from.y, to.x, to.y);
  for (const [at, c] of stops) g.addColorStop(at, c);
  ctx.save();
  ctx.fillStyle = g;
  path(ctx, shape);
  ctx.fill();
  ctx.clip();
  ctx.strokeStyle = INK;
  ctx.globalAlpha = 0.22;
  ctx.lineWidth = px * 1;
  for (const [a, b] of rays) {
    ctx.beginPath();
    ctx.moveTo(a.x, a.y);
    ctx.lineTo(b.x, b.y);
    ctx.stroke();
  }
  ctx.restore();
  ctx.save();
  ctx.strokeStyle = INK;
  ctx.globalAlpha = 0.8;
  ctx.lineWidth = px * 2.2;
  ctx.lineJoin = 'round';
  path(ctx, shape);
  ctx.stroke();
  ctx.restore();
}

/** Rays fanning from a base line to an edge. */
function fan(base0: Pt, base1: Pt, edge: readonly Pt[], n: number): (readonly [Pt, Pt])[] {
  return Array.from({ length: n }, (_, i) => {
    const u = (i + 0.5) / n;
    const b = { x: base0.x + (base1.x - base0.x) * u, y: base0.y + (base1.y - base0.y) * u };
    const e = edge[Math.min(edge.length - 1, Math.floor(u * edge.length))]!;
    return [b, { x: e.x + (e.x - b.x) * 0.2, y: e.y + (e.y - b.y) * 0.2 }] as const;
  });
}

const DUSKY: readonly (readonly [number, string])[] = [[0, '#566c82'], [0.6, '#33465b'], [1, '#1f2c3b']];

/** The forked tail, swept side to side about its root. */
export function drawTail(ctx: CanvasRenderingContext2D, sweep: number, px: number, _boil: number): void {
  const shape = fin(TAIL, [3, 6, 9]).map((p) => turn({ x: p.x, y: p.y * Math.cos(sweep) }, TAIL_ROOT, 0.25 * sweep));
  const rays = [-238, -170, -100, -40, 40, 100, 170, 238].map((y): readonly [Pt, Pt] => [TAIL_ROOT, turn({ x: -540, y: y * Math.cos(sweep) }, TAIL_ROOT, 0.25 * sweep)]);
  paintFin(ctx, shape, TAIL_ROOT, { x: -570, y: 0 }, [[0, '#4a6178'], [0.5, '#33475d'], [1, '#1b2735']], px, rays);
}

/** The fins behind the body ('back') or over it ('front'). */
export function drawFins(ctx: CanvasRenderingContext2D, layer: Layer, px: number, _boil: number): void {
  if (layer === 'back') {
    const dorsal = fin(SECOND_DORSAL, [2, 5]);
    paintFin(ctx, dorsal, { x: 0, y: -230 }, { x: -20, y: -340 }, DUSKY, px, fan({ x: 40, y: -238 }, { x: -250, y: -118 }, SECOND_DORSAL.slice(1, 6), 14));
    const anal = fin(ANAL, [2, 5]);
    paintFin(ctx, anal, { x: -60, y: 200 }, { x: -86, y: 310 }, DUSKY, px, fan({ x: -40, y: 210 }, { x: -260, y: 112 }, ANAL.slice(1, 6), 12));
    // The first dorsal: a few short spines in a low web, and the two free spines before the anal fin.
    ctx.save();
    ctx.strokeStyle = INK;
    ctx.lineCap = 'round';
    for (let i = 0; i < 7; i++) {
      const bx = 165 - i * 17;
      const by = -246 + i * 0.4;
      ctx.globalAlpha = 0.75;
      ctx.lineWidth = px * 1.8;
      ctx.beginPath();
      ctx.moveTo(bx, by);
      ctx.lineTo(bx - 18, by - 44 + Math.abs(i - 2) * 5);
      ctx.stroke();
    }
    ctx.fillStyle = 'rgba(52,70,90,0.55)';
    ctx.beginPath();
    ctx.moveTo(170, -246);
    ctx.lineTo(135, -288);
    ctx.lineTo(45, -268);
    ctx.lineTo(55, -244);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
    paintFin(ctx, fin(PELVIC, [2]), { x: 220, y: 210 }, { x: 140, y: 280 }, DUSKY, px, []);
    return;
  }
  const pec = fin(PECTORAL, [3]);
  paintFin(ctx, pec, { x: 250, y: 70 }, { x: -60, y: 18 }, [[0, '#c6d2dc'], [0.5, '#a9b9c7'], [1, '#7f93a6']], px, fan({ x: 252, y: 56 }, { x: 246, y: 96 }, PECTORAL.slice(1, 5), 9));
}
