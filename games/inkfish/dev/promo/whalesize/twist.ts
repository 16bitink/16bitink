import { smooth } from '../short';
import { drawStamp } from '../survival/hud';
import { drawCard, drawText, INK_ON_PAPER, PAPER_ON_INK, YELLOW, YELLOW_ON_INK } from '../swallowyou/text';
import { drawYouFigure } from '../sharksize/art/you';
import { traceWhale } from './art/contract';
import { drawArgentinosaurus } from './art/props';
import { whales } from './art/roster';
import { drawVertebra, verdictInk } from './hud';
import type { Verdict } from './ladder';
import { dial } from './panelKit';
import { T } from './timeline';

/**
 * The twist (~8:42): is the blue whale the biggest ever? The blue whale and
 * Perucetus (a grey dashed ghost over a fossil-rib motif, never painted
 * solid) at one scale, each over a weighing dial, and Perucetus shrinking in
 * three dated papers: 2023 up to 375 tons, 2024 likely ~70, 2025 ~40. Then
 * the blue whale's whalers' estimate and its crown, the dinosaur check
 * (Argentinosaurus on its own dial, the disputed sauropods noted), and the
 * sting: a newborn blue whale beside a grown orca.
 */

const W = 1920;
const H = 1080;
const ease = (u: number): number => smooth(Math.max(0, Math.min(1, u)));
const fadeAt = (t: number, at: number, s = 0.35): number => ease((t - at) / s);

export const TWIST = { from: T.in2023 - 0.4, to: T.which - 0.3 } as const;

/** px per metre for the weigh-in. */
const K = 32;
const BLUE = { x: 110, y: 320 } as const;
const PERU = { x: 110, y: 720 } as const;

function text(ctx: CanvasRenderingContext2D, s: string, x: number, y: number, size: number, a: number, yellow = false, maxWidth = 760): void {
  drawText(ctx, s, { x, y, size, maxWidth }, 700, a, yellow ? YELLOW_ON_INK : PAPER_ON_INK);
}

function stamp(ctx: CanvasRenderingContext2D, v: Verdict, x: number, y: number, t: number, at: number, a: number): void {
  drawStamp(ctx, v, verdictInk(v), x, y, 26, t, at, a, -0.06);
}

/** Perucetus's length (m), its fatness and its weight (US tons) through the three papers. */
function peruAt(t: number): { len: number; fat: number; tons: number } {
  const p24 = ease((t - T.y2024 - 0.4) / 1.2);
  const p25 = ease((t - T.y2025b - 0.4) / 1.2);
  const swell = ease((t - T.perucetus) / 1.4);
  return { len: 18.5 - 3 * p25, fat: 0.6 + 0.75 * swell - 0.35 * p24 - 0.15 * p25, tons: 375 * ease((t - T.tons375 + 0.3) / 0.5) * (1 - p24) + 70 * p24 * (1 - p25) + 40 * p25 };
}

/** One dated paper card in the lower right. */
function paper(ctx: CanvasRenderingContext2D, lines: readonly string[], a: number, t: number, at: number, v: Verdict): void {
  if (a <= 0) return;
  drawCard(ctx, 1080, 640, 780, 300, a * 0.95, '#efe1bb');
  lines.forEach((s, i) => drawText(ctx, s, { x: 1470, y: 690 + i * 52, size: i ? 32 : 42, maxWidth: 740 }, 700, a, INK_ON_PAPER));
  drawStamp(ctx, v, verdictInk(v), 1470, 900, 28, t, at, a, -0.05);
}

function weighIn(ctx: CanvasRenderingContext2D, t: number, a: number): void {
  whales().blue.draw(ctx, { x: BLUE.x, y: BLUE.y, length: 25 * K, gulp: 0, t, alpha: a });
  text(ctx, 'BLUE WHALE', BLUE.x + 400, BLUE.y - 120, 40, a);
  const p = peruAt(t);
  const squash = t > T.sweater ? 1 + 0.08 * Math.sin((t - T.sweater) * 18) * Math.max(0, 1 - (t - T.sweater) / 1.4) : 1;
  const show = fadeAt(t, T.perucetus - 0.2);
  ctx.save();
  ctx.globalAlpha = a * show;
  ctx.translate(PERU.x, PERU.y);
  ctx.scale(-squash, p.fat / squash);
  traceWhale(ctx, p.len * K, whales().perucetus.build);
  ctx.fillStyle = 'rgba(200,190,170,0.12)';
  ctx.fill();
  ctx.setLineDash([18, 12]);
  ctx.lineDashOffset = -t * 30;
  ctx.lineWidth = 4;
  ctx.strokeStyle = '#d8d2c4';
  ctx.stroke();
  ctx.clip();
  // The fossil-rib motif inside the ghost.
  ctx.setLineDash([]);
  ctx.strokeStyle = 'rgba(230,222,205,0.35)';
  ctx.lineWidth = 6;
  for (let k = 0; k < 14; k++) {
    ctx.beginPath();
    ctx.arc(-p.len * K * (0.22 + k * 0.035), 0, p.len * K * 0.09, Math.PI * 0.2, Math.PI * 0.8);
    ctx.stroke();
  }
  ctx.restore();
  text(ctx, 'PERUCETUS COLOSSUS · FOSSIL, PERU', PERU.x + 330, PERU.y - 190, 36, a * show);
  // The dials.
  const scaleA = a * fadeAt(t, T.perucetus);
  dial(ctx, 1260, 420, 140, 0, 400, 209 * fadeAt(t, T.perucetus, 0.8), [[0, '0'], [200, '200'], [400, '400']], scaleA, true);
  text(ctx, 'BLUE WHALE · TONS', 1260, 470, 30, scaleA);
  const weighing = t > T.weigh && t < T.y2024 ? (t - T.weigh) * 4 : 0;
  dial(ctx, 1660, 420, 140, 0, 400, weighing ? 200 + 180 * Math.sin(weighing) : p.tons, [[0, '0'], [200, '200'], [400, '400']], scaleA, true);
  text(ctx, 'PERUCETUS · TONS', 1660, 470, 30, scaleA);
  if (weighing) {
    for (let k = 0; k < 3; k++) drawVertebra(ctx, 1600 + k * 60, 330, 22, t + k, a);
    text(ctx, '?', 1660, 200, 120, a, true);
  }
  // The three papers, then the blue whale's own.
  paper(ctx, ['2023 · 56–66 FT (17–20 M)', 'UP TO 375 TONS (340 TONNES)', "'POSSIBLY HEAVIEST EVER'"], a * fadeAt(t, T.fiftySix) * (1 - fadeAt(t, T.weigh - 0.2)), t, T.tons375 + 0.4, 'ESTIMATED');
  paper(ctx, ['2024 · 66–126 TONS (60–114 TONNES)', 'LIKELY ~70 TONS (60–70 TONNES)', 'MOTANI & PYENSON'], a * fadeAt(t, T.y2024) * (1 - fadeAt(t, T.y2025b - 0.2)), t, T.seventy14, 'ESTIMATED');
  paper(ctx, ['2025 · 49–52 FT (15–16 M)', '~40 TONS (35–40 TONNES)', 'PAUL & LARRAMENDI'], a * fadeAt(t, T.y2025b) * (1 - fadeAt(t, T.blue14 - 0.2)), t, T.forty14, 'ESTIMATED');
  paper(ctx, ['UP TO ~209 TONS · 419,000 LB (190 TONNES)', "OLD WHALERS' ESTIMATE", ''], a * fadeAt(t, T.blue14), t, T.blue14 + 1.4, 'ESTIMATED');
  const crown = fadeAt(t, T.heaviestKnown);
  if (crown > 0) {
    drawCard(ctx, 1060, 150, 400, 54, a * crown, YELLOW);
    drawText(ctx, 'HEAVIEST ANIMAL EVER KNOWN', { x: 1260, y: 178, size: 30, maxWidth: 380 }, 700, a * crown, INK_ON_PAPER);
  }
}

function dinos(ctx: CanvasRenderingContext2D, t: number, a: number): void {
  whales().blue.draw(ctx, { x: BLUE.x, y: BLUE.y, length: 25 * K, gulp: 0, t, alpha: a });
  text(ctx, 'BLUE WHALE', BLUE.x + 400, BLUE.y - 120, 40, a);
  ctx.save();
  ctx.fillStyle = '#5d5240';
  ctx.globalAlpha = a;
  ctx.fillRect(0, 1000, 1100, 80);
  ctx.restore();
  drawArgentinosaurus(ctx, 560, 1000, 30 * K, a * fadeAt(t, T.dinos));
  dial(ctx, 1260, 420, 140, 0, 400, 209, [[0, '0'], [200, '200'], [400, '400']], a, true);
  text(ctx, 'BLUE WHALE · TONS', 1260, 470, 30, a);
  dial(ctx, 1660, 420, 140, 0, 400, 78 * fadeAt(t, T.argentino, 0.8), [[0, '0'], [200, '200'], [400, '400']], a * fadeAt(t, T.dinos), true);
  text(ctx, 'ARGENTINOSAURUS · TONS', 1660, 470, 30, a * fadeAt(t, T.dinos));
  paper(ctx, ['ARGENTINOSAURUS', '72–83 TONS (65–75 TONNES)', 'UP TO 106 TONS (96 TONNES)'], a * fadeAt(t, T.argentino), t, T.argentino + 1.2, 'ESTIMATED');
  const note = fadeAt(t, T.fewSci);
  text(ctx, 'SOME FRAGMENTARY SAUROPODS: 110–170 TONNES?', 1470, 560, 28, a * note, false, 760);
  drawStamp(ctx, 'DISPUTED', verdictInk('DISPUTED'), 1380, 605, 24, t, T.fewSci + 0.6, a * note, -0.05);
  drawStamp(ctx, 'ESTIMATED', verdictInk('ESTIMATED'), 1580, 605, 24, t, T.fewSci + 0.8, a * note, -0.05);
}

function newborn(ctx: CanvasRenderingContext2D, t: number, a: number): void {
  const k = 118;
  ctx.save();
  ctx.globalAlpha = a;
  ctx.fillStyle = '#a8946c';
  ctx.fillRect(0, 1000, W, 80);
  ctx.restore();
  drawYouFigure(ctx, 130, 1000, 1.75 * k, t, a);
  text(ctx, 'YOU', 130, 750, 34, a, true);
  whales().orca.draw(ctx, { x: 330, y: 500, length: 7.6 * k, gulp: 0, t, alpha: a });
  text(ctx, 'GROWN ORCA · 25 FT (7.6 M)', 1530, 420, 40, a);
  stamp(ctx, 'REPORTED', 1530, 472, t, T.newborn + 0.5, a);
  const slide = ease((t - T.newborn) / 1.2);
  whales().blue.draw(ctx, { x: 330 + (1 - slide) * 900, y: 850, length: 6.5 * k, gulp: 0, t, alpha: a * fadeAt(t, T.newborn - 0.2) });
  text(ctx, 'NEWBORN BLUE WHALE · 20–23 FT (6–7 M)', 1500, 720, 40, a * fadeAt(t, T.newborn + 0.4));
  stamp(ctx, 'REPORTED', 1500, 772, t, T.newborn + 1, a);
  const lb = Math.round(200 * ease((t - T.gains) / 1.2));
  text(ctx, `+~${lb} LB (${Math.round(lb * 0.45)} KG) A DAY`, 1500, 930, 50, a * fadeAt(t, T.gains), true);
  text(ctx, 'BORN ALMOST AS LONG AS A GROWN ORCA', W / 2, 1040, 40, a * fadeAt(t, T.bornAlmost), true, 1400);
}

const SCENES = [[TWIST.from, T.dinos - 0.3, weighIn], [T.dinos - 0.3, T.newborn - 0.3, dinos], [T.newborn - 0.3, Infinity, newborn]] as const;

export function drawTwist(ctx: CanvasRenderingContext2D, t: number): void {
  const g = ctx.createLinearGradient(0, 0, 0, H);
  g.addColorStop(0, '#2a3b55');
  g.addColorStop(1, '#2b2218');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, W, H);
  text(ctx, 'THE BIGGEST EVER?', W / 2, 60, 48, 1 - fadeAt(t, T.newborn - 0.3), true, 1200);
  for (const [from, to, draw] of SCENES) {
    const a = fadeAt(t, from, 0.4) * (1 - fadeAt(t, to, 0.4));
    if (a > 0) draw(ctx, t, a);
  }
}
