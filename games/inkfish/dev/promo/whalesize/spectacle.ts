import { INK, PAPER } from '../../../src/art/pen';
import { smooth } from '../short';
import { drawStamp } from '../survival/hud';
import { drawCard, drawText, PAPER_ON_INK, YELLOW_ON_INK } from '../swallowyou/text';
import { traceWhale } from './art/contract';
import { drawMeal } from './art/meals';
import { whales } from './art/roster';
import { drawLocks, verdictInk } from './hud';
import { T } from './timeline';

/**
 * Spectacle (block 9 of the script, ~5:00–5:53): the sperm whale combo, four
 * beats, a new picture every ~12 s. (1) CLICK: the head fills the frame, a
 * sound ring bursts from its nose, two dB bars rise (236 vs ~188, both
 * underwater dB). (2) DEEP: a depth ruler; the whale dives past 2,000 ft and
 * on past 6,500 ft as the light dies, the narwhal's 5,827 ft chip a little
 * shallower, a dashed Cuvier's beaked whale on down to 9,816 ft, a two-hour
 * clock. (3) BRAIN: a brain on a kitchen scale, ~20 lb. (4) SQUID: a giant
 * squid drifts into a beam in the black, the jaw opens, cut away on the
 * gulp (no fight, no gore), and the "? CLICK + BRAIN" card bursts open.
 */

const W = 1920;
const H = 1080;
const ease = (u: number): number => smooth(Math.max(0, Math.min(1, u)));
const fadeAt = (t: number, at: number, s = 0.3): number => ease((t - at) / s);

export const SPECTACLE = { from: T.first8 - 0.4, to: T.giant8 + 1.1 } as const;

const BEATS = [SPECTACLE.from, T.deep8 - 0.2, T.brain8 - 0.2, T.dark - 0.3, Infinity] as const;

function label(ctx: CanvasRenderingContext2D, text: string, x: number, y: number, size: number, a: number, yellow = false): void {
  drawText(ctx, text, { x, y, size, maxWidth: 760 }, 700, a, yellow ? YELLOW_ON_INK : PAPER_ON_INK);
}

function stamp(ctx: CanvasRenderingContext2D, v: 'MEASURED' | 'REPORTED', x: number, y: number, t: number, at: number, a: number): void {
  drawStamp(ctx, v, verdictInk(v), x, y, 28, t, at, a, -0.06);
}

function click(ctx: CanvasRenderingContext2D, t: number, a: number): void {
  const nose = { x: 150, y: 720 };
  whales().sperm.draw(ctx, { x: nose.x, y: nose.y, length: 2700, gulp: 0, t, alpha: a });
  // A ring bursts from the nose on every click.
  for (let k = 0; k < 4; k++) {
    const u = ((t - T.first8 + k * 0.55) % 2.2) / 2.2;
    if (t < T.first8 + 0.3) break;
    ctx.save();
    ctx.globalAlpha = a * (1 - u) * 0.9;
    ctx.strokeStyle = '#ffe28a';
    ctx.lineWidth = 8 * (1 - u) + 2;
    ctx.beginPath();
    ctx.arc(nose.x + 20, nose.y - 300, 40 + 700 * u, Math.PI * 0.55, Math.PI * 1.45);
    ctx.stroke();
    ctx.restore();
  }
  drawCard(ctx, 1080, 60, 780, 560, a * 0.9, '#0d1b2a');
  label(ctx, 'LOUDNESS AT THE SOURCE', 1470, 110, 40, a);
  const base = 480;
  const bars = [[236, 'SPERM WHALE CLICK', 'UP TO 236 DB', '#e0a03a', T.db236, 'MEASURED', '(2003 STUDY)'], [188, 'BLUE WHALE CALL', '~188 DB', '#5b8fb5', T.louder, 'REPORTED', '']] as const;
  bars.forEach(([db, who, value, fill, at, v, note], k) => {
    const x = 1300 + k * 340;
    const h = (db - 100) * 2 * ease((t - at + 0.3) / 0.8);
    ctx.save();
    ctx.globalAlpha = a;
    ctx.fillStyle = fill;
    ctx.strokeStyle = INK;
    ctx.lineWidth = 4;
    ctx.fillRect(x - 60, base - h, 120, h);
    ctx.strokeRect(x - 60, base - h, 120, h);
    ctx.restore();
    label(ctx, value, x, base - h - 34, 40, a * fadeAt(t, at), true);
    label(ctx, who, x, base + 34, 28, a * fadeAt(t, at));
    stamp(ctx, v, x - (note ? 60 : 0), base + 86, t, at + 0.6, a * fadeAt(t, at));
    if (note) label(ctx, note, x + 90, base + 88, 24, a * fadeAt(t, at + 0.6));
  });
  label(ctx, 'UNDERWATER (DB RE 1 µPA AT 1 M) · NOT LIKE DB IN AIR', 1300, 1000, 36, a * fadeAt(t, T.careful));
}

const RULER = { x: 1260, top: 150, perFt: 0.084 } as const;
const yOf = (ft: number): number => RULER.top + ft * RULER.perFt;

function deep(ctx: CanvasRenderingContext2D, t: number, a: number): void {
  const g = ctx.createLinearGradient(0, 0, 0, H);
  g.addColorStop(0, '#3b86b8');
  g.addColorStop(0.25, '#0f3250');
  g.addColorStop(0.6, '#03101c');
  g.addColorStop(1, '#000306');
  ctx.save();
  ctx.globalAlpha = a;
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, W, H);
  ctx.fillStyle = 'rgba(255,255,255,0.7)';
  ctx.fillRect(0, RULER.top - 3, W, 3);
  ctx.strokeStyle = PAPER;
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.moveTo(RULER.x, RULER.top);
  ctx.lineTo(RULER.x, yOf(10000));
  for (let ft = 0; ft <= 10000; ft += 1000) {
    ctx.moveTo(RULER.x - 12, yOf(ft));
    ctx.lineTo(RULER.x + 12, yOf(ft));
  }
  ctx.stroke();
  // You, a dot at the surface.
  ctx.fillStyle = '#ffcf33';
  ctx.beginPath();
  ctx.arc(320, RULER.top - 10, 6, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
  label(ctx, 'YOU', 320, RULER.top - 46, 30, a, true);
  for (let ft = 0; ft <= 10000; ft += 2000) drawText(ctx, `${ft.toLocaleString('en-US')} FT`, { x: RULER.x - 80, y: yOf(ft) + 2, size: 22, maxWidth: 140 }, 500, a * 0.8, PAPER_ON_INK);
  // The sperm whale dives: 2,000 ft on "normal dive", past 6,500 ft on "past six thousand".
  const ft = 2000 * ease((t - T.deep8) / (T.normal + 1 - T.deep8)) + 4600 * ease((t - T.past) / 2.2);
  const wx = 820;
  whales().sperm.draw(ctx, { x: wx, y: yOf(ft) - 30, length: 230, gulp: 0, t, tilt: ft < 6500 && t < T.past + 2.2 ? -0.5 : 0, alpha: a });
  const r = RULER.x + 40;
  const side = (text: string, ftAt: number, at: number, v: 'REPORTED', yellow = false): void => {
    const u = fadeAt(t, at);
    label(ctx, text, r + 310, yOf(ftAt) - 6, 30, a * u, yellow);
    stamp(ctx, v, r + 310, yOf(ftAt) + 36, t, at + 0.5, a * u);
  };
  side('2,000 FT (~600 M) · UP TO 45 MIN · NORMAL DIVE', 2000, T.normal, 'REPORTED');
  side('6,500+ FT (2,000+ M) · TAG REPORTS', 6600, T.past, 'REPORTED', true);
  // The narwhal's chip, a little shallower.
  const nar = fadeAt(t, T.narwhal8);
  if (nar > 0) {
    whales().narwhal.draw(ctx, { x: 520, y: yOf(5827), length: 150, gulp: 0, t, alpha: a * nar });
    label(ctx, 'NARWHAL 5,827 FT (1,776 M)', 600, yOf(5827) - 60, 30, a * nar);
    label(ctx, 'SPERM WHALE WINS THIS ONE', 600, yOf(5827) + 60, 30, a * fadeAt(t, T.deeper), true);
  }
  // The champion: a dashed Cuvier's beaked whale, not on the ladder.
  const bk = fadeAt(t, T.beaked);
  if (bk > 0) {
    const y = yOf(9816 * ease((t - T.beaked) / 1.6));
    ctx.save();
    ctx.globalAlpha = a * bk;
    ctx.translate(760, y);
    ctx.rotate(-0.3 * (1 - ease((t - T.beaked - 1.4) / 0.4)));
    ctx.scale(-1, 1);
    traceWhale(ctx, 140, { depth: 0.18, head: 'beak', dorsal: 'low', flipper: 0.08 });
    ctx.setLineDash([10, 7]);
    ctx.strokeStyle = PAPER;
    ctx.lineWidth = 3;
    ctx.stroke();
    ctx.restore();
    label(ctx, "CUVIER'S BEAKED WHALE: 9,816 FT (2,992 M)", 560, yOf(9816) - 150, 30, a * fadeAt(t, T.beaked + 1));
    label(ctx, 'MAMMAL DIVE RECORD (2014 STUDY)', 470, yOf(9816) - 108, 26, a * fadeAt(t, T.beaked + 1.2));
    stamp(ctx, 'REPORTED', 800, yOf(9816) - 108, t, T.beaked + 1.6, a);
  }
  // The clock: up to two hours.
  const ck = fadeAt(t, T.twoHours - 0.2);
  if (ck > 0) {
    // Between the 2,000 ft and 6,500 ft labels, never over either.
    const cx = 1640;
    const cy = 465;
    ctx.save();
    ctx.globalAlpha = a * ck;
    ctx.fillStyle = PAPER;
    ctx.strokeStyle = INK;
    ctx.lineWidth = 6;
    ctx.beginPath();
    ctx.arc(cx, cy, 70, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    const ang = -Math.PI / 2 + Math.PI * 4 * ease((t - T.twoHours) / 1.2);
    ctx.beginPath();
    ctx.moveTo(cx, cy);
    ctx.lineTo(cx + Math.cos(ang) * 56, cy + Math.sin(ang) * 56);
    ctx.stroke();
    ctx.restore();
    label(ctx, 'UP TO ~120 MIN', cx, cy + 105, 36, a * ck, true);
    stamp(ctx, 'REPORTED', cx, cy + 147, t, T.twoHours + 0.5, a);
  }
}

function brain(ctx: CanvasRenderingContext2D, t: number, a: number): void {
  const cx = 640;
  const cy = 560;
  const wob = 0.25 * Math.sin((t - T.brain8) * 7) * Math.max(0, 1 - (t - T.brain8) / 2.5);
  ctx.save();
  ctx.globalAlpha = a;
  ctx.fillStyle = '#d8dde2';
  ctx.strokeStyle = INK;
  ctx.lineWidth = 6;
  ctx.beginPath();
  ctx.roundRect(cx - 260, cy + 80, 520, 260, 30);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = PAPER;
  ctx.beginPath();
  ctx.arc(cx, cy + 210, 90, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  const ang = -Math.PI / 2 + 1.9 * ease((t - T.brain8 - 0.2) / 1) + wob;
  ctx.strokeStyle = '#d8312b';
  ctx.beginPath();
  ctx.moveTo(cx, cy + 210);
  ctx.lineTo(cx + Math.cos(ang) * 75, cy + 210 + Math.sin(ang) * 75);
  ctx.stroke();
  // The brain: a pink folded mound on the pan.
  const drop = 1 - ease((t - T.brain8 + 0.1) / 0.6);
  ctx.translate(0, -300 * drop);
  ctx.fillStyle = '#e7a3a8';
  ctx.strokeStyle = INK;
  ctx.beginPath();
  ctx.ellipse(cx, cy, 230, 130, 0, Math.PI, Math.PI * 2);
  ctx.quadraticCurveTo(cx + 240, cy + 70, cx, cy + 74);
  ctx.quadraticCurveTo(cx - 240, cy + 70, cx - 230, cy);
  ctx.fill();
  ctx.stroke();
  ctx.lineWidth = 4;
  for (let k = 0; k < 7; k++) {
    ctx.beginPath();
    const x = cx - 180 + k * 60;
    ctx.moveTo(x, cy - 90 + Math.abs(k - 3) * 16);
    ctx.bezierCurveTo(x + 30, cy - 40, x - 30, cy, x + 10, cy + 50);
    ctx.stroke();
  }
  ctx.restore();
  label(ctx, 'UP TO ~20 LB (9 KG)', 1400, 380, 70, a * fadeAt(t, T.brain8 + 1.2), true);
  label(ctx, 'BIGGEST BRAIN OF ANY ANIMAL', 1400, 480, 44, a * fadeAt(t, T.biggestBrain));
  drawStamp(ctx, 'REPORTED', verdictInk('REPORTED'), 1300, 560, 30, t, T.biggestBrain + 0.6, a, -0.06);
  label(ctx, '(GUINNESS)', 1520, 562, 30, a * fadeAt(t, T.biggestBrain + 0.8));
  label(ctx, 'THAT’S A LOT OF BRAIN', 1400, 700, 44, a * fadeAt(t, T.lot), true);
}

function squid(ctx: CanvasRenderingContext2D, t: number, a: number): void {
  ctx.save();
  ctx.globalAlpha = a;
  ctx.fillStyle = '#010407';
  ctx.fillRect(0, 0, W, H);
  const beam = ctx.createLinearGradient(0, 0, 0, H);
  beam.addColorStop(0, 'rgba(170,210,230,0.35)');
  beam.addColorStop(1, 'rgba(170,210,230,0.04)');
  ctx.fillStyle = beam;
  ctx.beginPath();
  ctx.moveTo(1150, 0);
  ctx.lineTo(1450, 0);
  ctx.lineTo(1700, H);
  ctx.lineTo(900, H);
  ctx.closePath();
  ctx.fill();
  ctx.restore();
  const drift = ease((t - T.dark + 0.3) / 2.4);
  ctx.save();
  ctx.globalAlpha = a;
  drawMeal(ctx, 'giantSquid', 1500 - 250 * drift, 560, 900, -1, t);
  ctx.restore();
  label(ctx, 'GIANT SQUID', 1300, 220, 54, a * fadeAt(t, T.giant8 - 0.6), true);
  // The sperm whale's head from the left, facing right (mirrored), its jaw opening.
  const open = ease((t - T.giant8 + 1.2) / 0.8);
  const nose = 120 + 420 * drift;
  ctx.save();
  ctx.translate(W, 0);
  ctx.scale(-1, 1);
  whales().sperm.draw(ctx, { x: W - nose, y: 600, length: 2400, gulp: open, t, alpha: a });
  ctx.restore();
  // Cut away on the gulp: a white flash, then black.
  const cut = T.giant8 + 0.25;
  const flash = Math.max(0, 1 - Math.abs(t - cut) / 0.2);
  if (t > cut) {
    ctx.save();
    ctx.globalAlpha = a;
    ctx.fillStyle = '#010407';
    ctx.fillRect(0, 0, W, H);
    ctx.restore();
    drawLocks(ctx, t, 1);
  }
  if (flash > 0) {
    ctx.save();
    ctx.globalAlpha = a * flash * 0.9;
    ctx.fillStyle = PAPER;
    ctx.fillRect(0, 0, W, H);
    ctx.restore();
  }
}

const DRAW = [click, deep, brain, squid] as const;

export function drawSpectacle(ctx: CanvasRenderingContext2D, t: number): void {
  const g = ctx.createLinearGradient(0, 0, 0, H);
  g.addColorStop(0, '#1d4f75');
  g.addColorStop(1, '#081a2b');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, W, H);
  for (let k = 0; k < 4; k++) {
    const a = fadeAt(t, BEATS[k]!, 0.4) * (1 - fadeAt(t, BEATS[k + 1]!, 0.4));
    if (a > 0) DRAW[k]!(ctx, t, a);
  }
}
