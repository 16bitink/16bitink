import { INK } from '../../../src/art/pen';
import { animals } from './art/roster';
import type { Verdict } from './ladder';
import { T } from './timeline';
import { card, CARD, ease, ink, INK_ON_PAPER, stamp, win, YELLOW, type Box } from './ui';

/**
 * The cards in the top-right slot (ui.ts CARD) over the ladder's stage, one
 * at a time: the diet ring, the million Chinook, the open case file, the
 * Aleutian chart, the Estes model, the speed gauge, the marketing poster,
 * the gray whale study, the four whale shark events.
 */

interface Panel {
  readonly from: number;
  readonly to: number;
  readonly draw: (ctx: CanvasRenderingContext2D, b: Box, t: number, a: number) => void;
}

const CX = (b: Box): number => b.x + b.w / 2;

/** A card's title and its source line with a stamp. */
function head(ctx: CanvasRenderingContext2D, b: Box, a: number, title: string, source: string, v: Verdict, t: number, at: number): void {
  ink(ctx, title, CX(b), b.y + 46, 40, a, b.w - 50);
  ink(ctx, source, CX(b) + 90, b.y + b.h - 34, 26, a, b.w - 260, 500);
  stamp(ctx, v, b.x + 120, b.y + b.h - 34, t, at, a, 24);
}

function diet(ctx: CanvasRenderingContext2D, b: Box, t: number, a: number): void {
  ink(ctx, "SOUTHERN RESIDENTS' DIET: CHINOOK", CX(b), b.y + 40, 34, a, b.w - 40);
  const rings: readonly [number, string, number][] = [[1, 'SPRING ~100%', 1], [0.7, 'MIDWINTER ~70%', 0.55], [0.5, 'FALL ~50%', 0.55]];
  rings.forEach(([share, label, alpha], k) => {
    const x = b.x + 120 + k * 225;
    const y = b.y + 125;
    const r = k === 0 ? 58 : 44;
    const u = share * ease((t - T.spring - k * 0.3) / 0.8);
    ctx.save();
    ctx.globalAlpha = a * alpha;
    ctx.lineWidth = 18;
    ctx.strokeStyle = '#d9d2c2';
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.stroke();
    ctx.strokeStyle = '#d8573a';
    ctx.beginPath();
    ctx.arc(x, y, r, -Math.PI / 2, -Math.PI / 2 + u * Math.PI * 2);
    ctx.stroke();
    ctx.restore();
    ink(ctx, label, x, y + r + 32, 24, a * alpha, 240);
  });
  stamp(ctx, 'REPORTED', b.x + b.w - 92, b.y + 125, t, T.spring + 0.5, a, 24);
  ink(ctx, 'ONE COUNT', b.x + b.w - 92, b.y + 165, 22, a, 160, 500);
}

function million(ctx: CanvasRenderingContext2D, b: Box, t: number, a: number): void {
  head(ctx, b, a, 'ALL RESIDENT ORCAS', 'DFO 2009', 'ESTIMATED', t, T.million + 0.4);
  ink(ctx, 'OVER 1,000,000 CHINOOK A YEAR', CX(b), b.y + 118, 52, a, b.w - 50);
}

function caseFile(ctx: CanvasRenderingContext2D, b: Box, t: number, a: number, title: string, sub: string): void {
  ctx.save();
  ctx.globalAlpha = a;
  ctx.fillStyle = '#e9b949';
  ctx.strokeStyle = INK;
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.roundRect(b.x + 24, b.y + 18, 200, 40, 8);
  ctx.fill();
  ctx.stroke();
  ctx.restore();
  ink(ctx, 'CASE FILE', b.x + 124, b.y + 39, 24, a, 180);
  ink(ctx, title, CX(b) + 80, b.y + 44, 34, a, b.w - 300);
  ink(ctx, sub, CX(b), b.y + 104, 30, a, b.w - 50, 500);
}

function caseOpen(ctx: CanvasRenderingContext2D, b: Box, t: number, a: number): void {
  caseFile(ctx, b, t, a, 'THE ORCAS', 'THE NEXT ANIMAL ISN’T A FISH…');
  ink(ctx, 'OPEN', CX(b), b.y + 175, 64, a * ease((t - T.caseOpen - 0.6) / 0.2), 300, 700, { fill: '#d8312b', halo: '#fff4e0' });
}

function aleutChart(ctx: CanvasRenderingContext2D, b: Box, t: number, a: number): void {
  ink(ctx, 'SEA OTTERS · ALEUTIAN ISLANDS', CX(b), b.y + 40, 34, a, b.w - 40);
  const x0 = b.x + 70;
  const y0 = b.y + 80;
  const w = b.w - 140;
  const h = 110;
  const u = ease((t - T.crashed + 0.8) / 1.4);
  ctx.save();
  ctx.globalAlpha = a;
  ctx.strokeStyle = INK;
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(x0, y0);
  ctx.lineTo(x0, y0 + h);
  ctx.lineTo(x0 + w, y0 + h);
  ctx.stroke();
  ctx.strokeStyle = '#d8312b';
  ctx.lineWidth = 7;
  ctx.beginPath();
  for (let k = 0; k <= 40 * u; k++) {
    const f = k / 40;
    const y = f < 0.45 ? 0.15 : 0.15 + 0.7 * ease((f - 0.45) / 0.45);
    if (k === 0) ctx.moveTo(x0 + f * w, y0 + y * h);
    else ctx.lineTo(x0 + f * w, y0 + y * h);
  }
  ctx.stroke();
  ctx.restore();
  ink(ctx, 'CRASHED', x0 + w * 0.82, y0 + 30, 30, a * ease((t - T.crashed) / 0.3), 200, 700, { fill: '#d8312b', halo: '#fff4e0' });
}

function estes(ctx: CanvasRenderingContext2D, b: Box, t: number, a: number): void {
  caseFile(ctx, b, t, a, 'ESTES ET AL. 1998 · SCIENCE', 'A MODEL BLAMES ORCAS');
  const m = ease((t - T.model) / 0.3);
  ink(ctx, '~3.7 ORCAS · ~1,825 OTTERS EACH A YEAR (~5 A DAY)', CX(b), b.y + 150, 34, a * m, b.w - 50);
  stamp(ctx, 'ESTIMATED', b.x + 140, b.y + 200, t, T.model + 0.4, a * m, 22);
  ink(ctx, '(MODEL)', b.x + 270, b.y + 202, 22, a * m, 120, 500);
  stamp(ctx, 'DEBATED', b.x + b.w - 200, b.y + 120, t, T.inference, a, 50, -0.14);
  ink(ctx, 'KUKER & BARRETT-LENNARD 2010', b.x + b.w - 220, b.y + 202, 22, a * ease((t - T.inference - 0.3) / 0.3), 380, 500);
  const law = win(t, T.lawyers, Infinity, 0.25);
  if (law > 0) {
    const s = 120 * (0.6 + 0.4 * ease((t - T.lawyers) / 0.3));
    animals().otter.draw(ctx, { x: b.x + b.w - 40, y: b.y + b.h + 30, length: s, t, alpha: law, face: 1 });
    ctx.save();
    ctx.globalAlpha = law;
    ctx.fillStyle = '#d8312b';
    const bx = b.x + b.w - 40 - s * 0.14;
    const by = b.y + b.h + 30 + s * 0.12;
    ctx.beginPath();
    ctx.moveTo(bx, by);
    ctx.lineTo(bx - 16, by - 11);
    ctx.lineTo(bx - 16, by + 11);
    ctx.closePath();
    ctx.moveTo(bx, by);
    ctx.lineTo(bx + 16, by - 11);
    ctx.lineTo(bx + 16, by + 11);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }
}

function needle(ctx: CanvasRenderingContext2D, x: number, y: number, r: number, mph: number, colour: string, a: number): void {
  const ang = Math.PI + (mph / 40) * Math.PI;
  ctx.save();
  ctx.globalAlpha = a;
  ctx.strokeStyle = colour;
  ctx.lineWidth = 9;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(x, y);
  ctx.lineTo(x + Math.cos(ang) * r, y + Math.sin(ang) * r);
  ctx.stroke();
  ctx.restore();
}

function speed(ctx: CanvasRenderingContext2D, b: Box, t: number, a: number): void {
  const x = b.x + 180;
  const y = b.y + 170;
  const r = 130;
  ctx.save();
  ctx.globalAlpha = a;
  ctx.strokeStyle = INK;
  ctx.lineWidth = 6;
  ctx.beginPath();
  ctx.arc(x, y, r, Math.PI, 0);
  ctx.stroke();
  for (let k = 0; k <= 4; k++) {
    const ang = Math.PI + (k / 4) * Math.PI;
    ctx.beginPath();
    ctx.moveTo(x + Math.cos(ang) * r, y + Math.sin(ang) * r);
    ctx.lineTo(x + Math.cos(ang) * (r - 18), y + Math.sin(ang) * (r - 18));
    ctx.stroke();
  }
  ctx.restore();
  needle(ctx, x, y, r - 14, 34 * ease((t - T.bursts) / 0.7), '#3d6fb6', a);
  const orca = ease((t - T.topSpeed - 0.6) / 0.6);
  if (orca > 0) needle(ctx, x, y, r - 24, 35 * orca, '#111317', a);
  ink(ctx, "DALL'S: 34 MPH (55 KM/H) BURSTS", b.x + 560, b.y + 50, 30, a, 480, 700, { fill: '#3d6fb6', halo: '#fff' });
  ink(ctx, 'FASTEST SMALL CETACEAN · NOAA', b.x + 560, b.y + 88, 24, a, 480, 500);
  stamp(ctx, 'REPORTED', b.x + 560, b.y + 128, t, T.bursts + 0.5, a, 22);
  ink(ctx, 'ORCA: ~35 MPH (56 KM/H) TOP', b.x + 560, b.y + 172, 30, a * orca, 480);
  stamp(ctx, 'REPORTED', b.x + 500, b.y + 210, t, T.topSpeed + 1.2, a * orca, 22);
  ink(ctx, 'TIE?', b.x + 690, b.y + 210, 40, a * ease((t - T.tie) / 0.25), 160, 700, { fill: '#d8312b', halo: '#fff' });
}

function marketing(ctx: CanvasRenderingContext2D, b: Box, t: number, a: number): void {
  ink(ctx, '"KILLER WHALE"', CX(b) - 60, b.y + b.h / 2, 76, a, b.w - 220);
  const s = ease((t - T.marketing - 0.3) / 0.25);
  if (s <= 0) return;
  ctx.save();
  ctx.globalAlpha = a;
  ctx.translate(b.x + b.w - 110, b.y + 80);
  ctx.rotate(0.2);
  ctx.scale(s, s);
  ctx.fillStyle = YELLOW;
  ctx.strokeStyle = INK;
  ctx.lineWidth = 4;
  ctx.beginPath();
  for (let k = 0; k < 24; k++) {
    const r = k % 2 ? 52 : 80;
    const ang = (k / 24) * Math.PI * 2;
    ctx.lineTo(Math.cos(ang) * r, Math.sin(ang) * r);
  }
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  ctx.restore();
  ink(ctx, 'NEW!', b.x + b.w - 110, b.y + 82, 40 * s, a, 140, 700, { fill: '#d8312b', halo: YELLOW });
}

function study9(ctx: CanvasRenderingContext2D, b: Box, t: number, a: number): void {
  head(ctx, b, a, '275 HOURS · 4 YEARS', 'BARRETT-LENNARD ET AL. 2011', 'REPORTED', t, T.team9 + 0.6);
  ink(ctx, '7 ATTACKS', b.x + 230, b.y + 122, 50, a * ease((t - T.fourKills + 1.2) / 0.3), 360);
  ctx.save();
  ctx.globalAlpha = a * ease((t - T.fourKills) / 0.3);
  ctx.fillStyle = '#15181c';
  ctx.fillRect(b.x + 470, b.y + 80, 300, 90);
  ctx.restore();
  ink(ctx, 'KILLS: 4', b.x + 620, b.y + 125, 50, a * ease((t - T.fourKills) / 0.3), 280, 700, { fill: YELLOW, halo: '#000' });
}

function events10(ctx: CanvasRenderingContext2D, b: Box, t: number, a: number): void {
  head(ctx, b, a, '4 EVENTS · 2018–2024', 'PANCALDI ET AL. 2024 · SIZES ESTIMATED', 'MEASURED', t, T.fourAttacks + 0.6);
  const sizes: readonly [number, string][] = [[5, '~16 FT (5 M)'], [6, '~20 FT (6 M)'], [6, '~20 FT (6 M)'], [5, '~16 FT (~5 M)']];
  sizes.forEach(([m, label], k) => {
    const u = ease((t - T.fourAttacks - 0.4 - k * 0.3) / 0.3);
    const x = b.x + 40 + k * 196;
    animals().whaleShark.draw(ctx, { x, y: b.y + 100, length: m * 28, t, alpha: u * 0.85 });
    ink(ctx, label, x + 84, b.y + 152, 22, a * u, 190, 700, INK_ON_PAPER);
  });
}

export const PANELS: readonly Panel[] = [
  { from: T.spring, to: T.million - 0.3, draw: diet },
  { from: T.million, to: T.caseOpen - 0.3, draw: million },
  { from: T.caseOpen, to: T.step3 - 0.2, draw: caseOpen },
  { from: T.crashed - 0.8, to: T.blamed - 0.25, draw: aleutChart },
  { from: T.blamed, to: T.step4 - 0.3, draw: estes },
  { from: T.bursts, to: T.friends - 0.2, draw: speed },
  { from: T.marketing, to: T.shark5 - 0.1, draw: marketing },
  { from: T.team9, to: T.mothers - 0.2, draw: study9 },
  { from: T.fourAttacks, to: T.moctezuma - 0.3, draw: events10 },
];

/** The live card (they never overlap in time). */
export function drawPanels(ctx: CanvasRenderingContext2D, t: number): void {
  for (const p of PANELS) {
    const a = win(t, p.from, p.to, 0.3);
    if (a <= 0) continue;
    const b = card(ctx, a, CARD);
    p.draw(ctx, b, t, a);
  }
}

