import { type Pt } from '../../../../src/art/pen';
import { dab, softLine } from '../../seal/art/paint';
import { rngOf } from '../../otterpocket/brush';
import { fillShape, inkLine, radial, spline, within } from '../../crows/art/ink';

/**
 * A rolled oat flake, painted: a flattened, slightly irregular oval with a
 * torn edge, pale cream with a toasted rim, the creases the rollers pressed
 * along its length, a translucent thin edge and a sliver of brown bran at
 * one end. Local units: the flake's half length is 100.
 */

interface Flake { readonly edge: readonly Pt[]; readonly creases: readonly (readonly Pt[])[]; readonly bran: readonly Pt[] }

const FLAKES: Flake[] = Array.from({ length: 6 }, (_, s) => {
  const rng = rngOf(900 + s * 13);
  const n = 22;
  const edge = spline(Array.from({ length: n }, (_, i) => {
    const a = (i / n) * Math.PI * 2;
    const r = 1 + (rng() - 0.5) * 0.12 + (i % 7 === 3 ? -0.07 : 0);
    return { x: Math.cos(a) * 100 * r, y: Math.sin(a) * (66 + s * 2) * r };
  }), 4, true);
  const creases = Array.from({ length: 4 }, (_, i) => {
    const y = -40 + i * 26 + (rng() - 0.5) * 10;
    const x0 = -70 + rng() * 20;
    const x1 = 60 + rng() * 22;
    return spline([{ x: x0, y }, { x: (x0 + x1) / 2, y: y + (rng() - 0.5) * 14 }, { x: x1, y: y + (rng() - 0.5) * 10 }], 6);
  });
  const bran = spline([{ x: 70, y: -26 }, { x: 92, y: -6 }, { x: 88, y: 22 }, { x: 74, y: 8 }], 4, true);
  return { edge, creases, bran };
});

/**
 * One flake at `at`, `r` px long (half length), turned `a`; `seed` picks its
 * shape. `glaze` (0..1) is how far the mould has crept over it.
 */
export function drawOat(ctx: CanvasRenderingContext2D, at: Pt, r: number, a: number, seed: number, glaze = 0, shadow = 1): void {
  const f = FLAKES[seed % FLAKES.length]!;
  ctx.save();
  ctx.translate(at.x, at.y);
  ctx.rotate(a);
  ctx.scale(r / 100, r / 100);
  if (shadow > 0) {
    ctx.save();
    ctx.translate(14, 20);
    fillShape(ctx, f.edge, 'rgba(4,4,6,0.5)', shadow);
    ctx.restore();
  }
  fillShape(ctx, f.edge, radial(ctx, -24, -20, 130, [[0, '#f8eed3'], [0.45, '#ecdcb2'], [0.8, '#d6bb82'], [1, '#b8955a']]));
  within(ctx, f.edge, () => {
    for (const c of f.creases) {
      softLine(ctx, c.map((p) => ({ x: p.x, y: p.y + 5 })), 12, '#fff8e4', 0.5, 3);
      softLine(ctx, c, 9, '#a98450', 0.42, 3);
    }
    dab(ctx, 40, 46, 70, '150,112,60', 0.35);
    dab(ctx, -40, -28, 50, '255,250,232', 0.6);
    // The thin, half-clear edge.
    ctx.lineWidth = 16;
    ctx.strokeStyle = 'rgba(255,246,220,0.35)';
    ctx.beginPath();
    f.edge.forEach((p, i) => (i ? ctx.lineTo(p.x, p.y) : ctx.moveTo(p.x, p.y)));
    ctx.closePath();
    ctx.stroke();
    fillShape(ctx, f.bran, radial(ctx, 82, 0, 30, [[0, '#9a6c36'], [1, '#6a4420']]), 0.85);
    if (glaze > 0) {
      ctx.fillStyle = radial(ctx, 60, 30, 160, [[0, `rgba(250,196,32,${0.75 * glaze})`], [1, `rgba(250,196,32,${0.35 * glaze})`]]);
      ctx.fillRect(-120, -120, 240, 240);
    }
  });
  inkLine(ctx, f.edge, 1.3, 0.75, 0, true, '#4c3518');
  ctx.restore();
}
