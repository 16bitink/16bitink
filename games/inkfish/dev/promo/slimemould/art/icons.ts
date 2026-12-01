import { type Pt } from '../../../../src/art/pen';
import { dab, softLine } from '../../seal/art/paint';
import { rngOf } from '../../otterpocket/brush';
import { fillShape, inkLine, linear, P, radial, ring, spline, within } from '../../crows/art/ink';

/**
 * The small painted props: a brain, a blueprint and a coffee cup (each
 * crossed out in red brush), a lab's tweezers, a day–night dial, and a little
 * commuter train for the map. Each is drawn round 0,0 in units where its half
 * size is about 100.
 */

const INK = '#1d1418';

// ---------------------------------------------------------------- brain

const CEREBRUM = spline(P(-104, 8, -110, -30, -92, -66, -58, -92, -12, -104, 34, -100, 76, -80, 104, -46, 112, -6, 102, 30, 76, 46, 40, 52, 0, 58, -40, 62, -78, 50), 5, true);
const CEREBELLUM = spline(P(30, 46, 62, 40, 92, 44, 104, 62, 90, 82, 58, 86, 34, 72), 5, true);
const STEM = spline(P(14, 50, 40, 52, 44, 84, 40, 118, 24, 120, 20, 86), 4, true);
const GYRI: readonly (readonly Pt[])[] = (() => {
  const rng = rngOf(5);
  const out: Pt[][] = [];
  for (let i = 0; i < 16; i++) {
    const c = { x: -86 + rng() * 172, y: -84 + rng() * 120 };
    const pts: Pt[] = [];
    let a = rng() * 6.28;
    let p = c;
    for (let k = 0; k < 6; k++) {
      pts.push(p);
      a += (rng() - 0.5) * 2.4;
      p = { x: p.x + Math.cos(a) * 18, y: p.y + Math.sin(a) * 14 };
    }
    out.push(spline(pts, 4));
  }
  return out;
})();

export function drawBrain(ctx: CanvasRenderingContext2D): void {
  fillShape(ctx, STEM, linear(ctx, 20, 50, 44, 120, [[0, '#d98d96'], [1, '#a9606c']]));
  inkLine(ctx, STEM, 2, 0.8, 0, true, INK);
  fillShape(ctx, CEREBELLUM, radial(ctx, 60, 54, 60, [[0, '#f0aeb6'], [1, '#b9677a']]));
  within(ctx, CEREBELLUM, () => {
    for (let i = 0; i < 6; i++) softLine(ctx, spline(P(34, 52 + i * 6, 64, 48 + i * 7, 100, 56 + i * 5), 5), 3, '#8e3e52', 0.55, 2);
  });
  inkLine(ctx, CEREBELLUM, 2, 0.85, 0, true, INK);
  fillShape(ctx, CEREBRUM, radial(ctx, -30, -50, 170, [[0, '#ffd8dc'], [0.4, '#f3aab4'], [0.8, '#d27786'], [1, '#a9566a']]));
  within(ctx, CEREBRUM, () => {
    for (const g of GYRI) {
      softLine(ctx, g.map((p) => ({ x: p.x - 3, y: p.y - 3 })), 7, '#ffe6ea', 0.45, 3);
      softLine(ctx, g, 4, '#8e3e52', 0.7, 2);
    }
    // The deep side fissure.
    softLine(ctx, spline(P(-60, 20, -20, 0, 20, -10, 60, -4), 6), 6, '#7a3044', 0.8, 3);
    dab(ctx, 50, 40, 70, '110,40,60', 0.35);
    dab(ctx, -46, -64, 50, '255,240,242', 0.5);
  });
  inkLine(ctx, CEREBRUM, 2.4, 0.9, 0, true, INK);
}

// ---------------------------------------------------------------- blueprint

const SHEET = P(-112, -74, 106, -82, 114, 72, -104, 80);
const CURL = P(80, 74, 114, 72, 108, 44);

export function drawBlueprint(ctx: CanvasRenderingContext2D): void {
  fillShape(ctx, SHEET, linear(ctx, -100, -80, 100, 80, [[0, '#3772c4'], [0.6, '#24589f'], [1, '#18407a']]));
  within(ctx, SHEET, () => {
    ctx.strokeStyle = 'rgba(220,236,255,0.18)';
    ctx.lineWidth = 1.2;
    for (let x = -120; x <= 120; x += 16) { ctx.beginPath(); ctx.moveTo(x, -90); ctx.lineTo(x + 4, 90); ctx.stroke(); }
    for (let y = -90; y <= 90; y += 16) { ctx.beginPath(); ctx.moveTo(-120, y); ctx.lineTo(120, y - 4); ctx.stroke(); }
    // A plan: a building, a door, dimension lines and a circle.
    ctx.strokeStyle = 'rgba(240,248,255,0.92)';
    ctx.lineWidth = 3;
    ctx.strokeRect(-70, -40, 90, 70);
    ctx.strokeRect(-70, -40, 40, 34);
    ctx.beginPath(); ctx.arc(54, -6, 26, 0, Math.PI * 2); ctx.stroke();
    ctx.lineWidth = 1.8;
    ctx.beginPath(); ctx.moveTo(-70, 46); ctx.lineTo(20, 46); ctx.moveTo(-70, 40); ctx.lineTo(-70, 52); ctx.moveTo(20, 40); ctx.lineTo(20, 52);
    ctx.moveTo(30, -40); ctx.lineTo(30, 30); ctx.moveTo(54, -32); ctx.lineTo(54, 20); ctx.moveTo(28, -6); ctx.lineTo(80, -6); ctx.stroke();
    dab(ctx, -60, -60, 90, '200,225,255', 0.18);
  });
  fillShape(ctx, CURL, linear(ctx, 90, 70, 110, 50, [[0, '#9fc0ea'], [1, '#e8f1ff']]));
  inkLine(ctx, CURL, 1.6, 0.8, 0, true, INK);
  inkLine(ctx, SHEET, 2.4, 0.9, 0, true, INK);
}

// ---------------------------------------------------------------- coffee

const SAUCER = ring(0, 70, 112, 26, 48);
const CUP = spline(P(-78, -30, -72, 20, -56, 58, -20, 74, 20, 74, 56, 58, 72, 20, 78, -30), 5);
const CUP_SHAPE = [...CUP, ...ring(0, -30, 78, 20, 32, 0).slice(0, 17).reverse()];
const HANDLE = spline(P(70, -10, 108, -14, 116, 14, 96, 38, 62, 40), 5);

export function drawCoffee(ctx: CanvasRenderingContext2D, t: number): void {
  fillShape(ctx, SAUCER, radial(ctx, -30, 60, 140, [[0, '#ffffff'], [0.7, '#dcd8d0'], [1, '#a9a39a']]));
  inkLine(ctx, SAUCER, 2, 0.85, 0, true, INK);
  softLine(ctx, HANDLE, 16, '#8e877c', 0.9, 2);
  softLine(ctx, HANDLE, 10, '#f4f1ea', 1, 2);
  fillShape(ctx, CUP_SHAPE, linear(ctx, -80, 0, 80, 0, [[0, '#cfc9be'], [0.3, '#ffffff'], [0.7, '#eeeae2'], [1, '#a8a196']]));
  inkLine(ctx, CUP_SHAPE, 2.2, 0.9, 0, true, INK);
  const top = ring(0, -30, 76, 19, 40);
  fillShape(ctx, top, '#f6f2ea');
  const coffee = ring(0, -28, 66, 14, 40);
  fillShape(ctx, coffee, radial(ctx, -14, -32, 70, [[0, '#a9703f'], [0.5, '#6e4020'], [1, '#3a200e']]));
  inkLine(ctx, top, 1.6, 0.8, 0, true, INK);
  // Steam.
  for (let i = 0; i < 3; i++) {
    const x = -30 + i * 30;
    const s = Math.sin(t * 3 + i * 2);
    softLine(ctx, spline(P(x, -50, x + 10 * s, -80, x - 8 * s, -112, x + 6 * s, -140), 6), 8, '#f2efe8', 0.4, 3);
  }
}

// ---------------------------------------------------------------- the red cross-out

const STROKES: readonly (readonly Pt[])[] = [spline(P(-118, -96, -30, -20, 40, 40, 120, 104), 6), spline(P(116, -100, 30, -24, -36, 36, -114, 102), 6)];

/** The red brush cross, painted on as `u` runs 0 → 1 (first stroke, then the second). */
export function drawCross(ctx: CanvasRenderingContext2D, u: number): void {
  STROKES.forEach((s, i) => {
    const v = Math.max(0, Math.min(1, u * 2 - i));
    if (v <= 0) return;
    const n = Math.max(2, Math.round(s.length * v));
    const part = s.slice(0, n);
    softLine(ctx, part, 34, '#6e0a10', 0.9, 2);
    softLine(ctx, part, 26, '#d8262e', 1, 2);
    softLine(ctx, part.map((p) => ({ x: p.x - 3, y: p.y - 4 })), 8, '#ff7a6a', 0.6, 2);
  });
}

// ---------------------------------------------------------------- tweezers (the scientists' hand on the dish)

const PRONG = (side: number): Pt[] => P(0, 0, 18 * side + 40, -40, 30 * side + 260, -300, 46 * side + 268, -290, 10 * side + 6, -2);

export function drawTweezers(ctx: CanvasRenderingContext2D, open: number): void {
  for (const side of [-1, 1]) {
    ctx.save();
    ctx.rotate(side * open * 0.04);
    const shape = spline(PRONG(side), 3, true);
    fillShape(ctx, shape, linear(ctx, -20, 0, 40, -40, [[0, '#6c7480'], [0.4, '#e6ebf0'], [0.7, '#a9b2bd'], [1, '#59616c']]));
    inkLine(ctx, shape, 1.8, 0.9, 0, true, '#14161a');
    ctx.restore();
  }
}

// ---------------------------------------------------------------- the day–night dial

/** A dial that turns once (`u` 0 → 1) through day and night, a sun on one half and a moon on the other. */
export function drawDayDial(ctx: CanvasRenderingContext2D, u: number): void {
  const face = ring(0, 0, 100, 100, 64);
  ctx.save();
  within(ctx, face, () => {
    ctx.save();
    ctx.rotate(u * Math.PI * 2);
    ctx.fillStyle = linear(ctx, 0, -100, 0, 0, [[0, '#7cc4f0'], [1, '#cfe9f7']]);
    ctx.fillRect(-110, -110, 220, 110);
    ctx.fillStyle = linear(ctx, 0, 0, 0, 100, [[0, '#1d2a55'], [1, '#0b1230']]);
    ctx.fillRect(-110, 0, 220, 110);
    dab(ctx, 0, -56, 40, '255,220,90', 0.9);
    fillShape(ctx, ring(0, -56, 20, 20, 24), radial(ctx, -5, -61, 24, [[0, '#fff6c8'], [1, '#f6b81e']]));
    fillShape(ctx, ring(0, 56, 18, 18, 24), '#f2ecd2');
    fillShape(ctx, ring(8, 50, 16, 16, 24), '#16204a');
    for (const [x, y] of [[-50, 30], [44, 70], [-28, 76], [60, 24]]) dab(ctx, x!, y!, 5, '255,255,255', 0.9);
    ctx.restore();
  });
  inkLine(ctx, face, 5, 0.9, 0, true, '#f4eddc');
  inkLine(ctx, face, 2, 0.9, 0, true, INK);
  // The fixed pointer at the top.
  fillShape(ctx, P(-12, -118, 12, -118, 0, -92), '#f4eddc');
  inkLine(ctx, P(-12, -118, 12, -118, 0, -92), 1.6, 0.9, 0, true, INK);
  ctx.restore();
}

// ---------------------------------------------------------------- a commuter train, seen from above

/** One car: rounded, cream roof with a green band; `nose` rounds the front car. */
function car(ctx: CanvasRenderingContext2D, x: number, nose: boolean): void {
  const shape = nose ? P(x - 15, -6, x + 9, -6, x + 15, -3, x + 15, 3, x + 9, 6, x - 15, 6) : P(x - 15, -6, x + 15, -6, x + 15, 6, x - 15, 6);
  fillShape(ctx, shape, linear(ctx, 0, -6, 0, 6, [[0, '#fbf8ee'], [1, '#c9c3b4']]));
  ctx.fillStyle = '#2f9a5a';
  ctx.fillRect(x - 15, -1.6, 30, 3.2);
  inkLine(ctx, shape, 1.3, 0.9, 0, true, INK);
}

export function drawTrain(ctx: CanvasRenderingContext2D, at: Pt, a: number, k: number): void {
  ctx.save();
  ctx.translate(at.x, at.y);
  ctx.rotate(a);
  ctx.scale(k, k);
  ctx.fillStyle = 'rgba(0,0,0,0.45)';
  ctx.fillRect(-79 + 3, -6 + 4, 94, 12);
  for (let i = 0; i < 3; i++) car(ctx, -i * 32, i === 0);
  ctx.restore();
}
