import { INK, PAPER, Pen } from '../../../src/art/pen';
import { big } from '../orcapod/ui';
import { clamp01, lerp, ramp, window01 } from '../short';
import { depthOf, drawTract } from './art/tract';
import { DOT, type Level, LEVELS, stampLeft } from './hudCues';
import { spanOf } from './timeline';

/**
 * The HUD over scenes 2–5, 7 and 8: the depth gauge down the left with the
 * "OUT! n / 6" counter at its foot, the level card, and the evidence stamp.
 */

const SLIDE = 0.35;

/** A springy landing: 0 before `at`, over 1, settling on 1. */
const land = (t: number, at: number, d = 0.32): number => {
  const u = (t - at) / d;
  if (u <= 0) return 0;
  if (u >= 1) return 1;
  return 1 + 0.35 * Math.sin(Math.PI * u) * (1 - u) - (1 - u) ** 3;
};

export function drawHud(ctx: CanvasRenderingContext2D, t: number): void {
  const now = LEVELS.find((l) => t >= spanOf(l.scene).from && t < spanOf(l.scene).to);
  if (!now) return;
  const i = LEVELS.indexOf(now);
  const before = LEVELS[i - 1];
  const span = spanOf(now.scene);
  // The panel slides in only when the scene before had none, and out when the next has none.
  const fresh = !before || before.scene !== now.scene - 1;
  const lasting = LEVELS[i + 1]?.scene === now.scene + 1;
  const inU = fresh ? ramp(t, span.from, span.from + SLIDE) : 1;
  const outU = lasting ? 0 : ramp(t, span.to - SLIDE, span.to);
  drawGauge(ctx, t, now, before, -300 * (1 - inU + outU));
  drawCard(ctx, t, now);
  drawStamp(ctx, t, now);
}

function drawGauge(ctx: CanvasRenderingContext2D, t: number, now: Level, before: Level | undefined, dx: number): void {
  const go = now.card[0] + DOT.after;
  const moved = ramp(t, go, go + DOT.takes);
  const from = before ? depthOf(before.station) : 0;
  const depth = lerp(from, depthOf(now.station), moved);
  ctx.save();
  ctx.translate(dx, 0);
  const pen = new Pen(ctx, 77, 1.4);
  const card = [{ x: -10, y: -10 }, { x: 282, y: -10 }, { x: 286, y: 380 }, { x: 281, y: 760 }, { x: 285, y: 1090 }, { x: -10, y: 1090 }];
  pen.fill(card.map((p) => ({ x: p.x + 9, y: p.y })), INK, 0.28);
  pen.fill(card, PAPER, 1);
  pen.fill(card, '#e9d8b4', 0.45);
  pen.hatch([{ x: 232, y: 0 }, { x: 284, y: 0 }, { x: 284, y: 1080 }, { x: 256, y: 1080 }], 11, 0.9, 1, { color: '#7d6741', alpha: 0.28 });
  pen.stroke([card[1]!, card[2]!, card[3]!, card[4]!], 4.5, INK, 1, false);
  big(ctx, 'HOW DEEP?', 141, 32, 30, '#ffd83a', 1, -0.02, 250);
  const arrived = moved >= 1 || before?.station === now.station;
  ctx.translate(0, 20);
  drawTract(ctx, { dot: depth, t, lit: arrived ? now.station : undefined });
  ctx.translate(0, -20);
  drawCounter(ctx, t, now);
  ctx.restore();
}

function drawCounter(ctx: CanvasRenderingContext2D, t: number, now: Level): void {
  const got = LEVELS.filter((l) => t >= l.out).length;
  const hit = window01(t, now.out, now.out + 0.7, 0.18);
  const k = 1 + 0.16 * hit;
  ctx.save();
  ctx.translate(141, 1008);
  ctx.scale(k, k);
  ctx.rotate(-0.03 + 0.05 * hit * Math.sin(t * 40));
  const pen = new Pen(ctx, 91, 1);
  const tag = [{ x: -118, y: -46 }, { x: 118, y: -50 }, { x: 121, y: 44 }, { x: -116, y: 47 }];
  pen.fill(tag.map((p) => ({ x: p.x + 5, y: p.y + 7 })), INK, 0.3);
  pen.fill(tag, hit > 0.05 ? '#35b866' : '#2c4f86', 1);
  pen.stroke([...tag, tag[0]!], 4, INK, 1, false);
  big(ctx, `OUT! ${got} / 6`, 0, 0, 46, '#ffffff', 1, 0, 214);
  ctx.restore();
}

function drawCard(ctx: CanvasRenderingContext2D, t: number, l: Level): void {
  const [from, to] = l.card;
  if (t < from || t > to) return;
  const enter = land(t, from, 0.4);
  const leave = clamp01((t - to + 0.28) / 0.28) ** 2;
  ctx.save();
  ctx.translate(1110 + 1500 * (1 - enter) + 1600 * leave, 148);
  ctx.rotate(-0.014);
  const pen = new Pen(ctx, 210 + l.n, 1.8);
  const w = 660;
  const ribbon = [{ x: -w, y: -76 }, { x: w, y: -80 }, { x: w - 44, y: 0 }, { x: w + 3, y: 78 }, { x: -w, y: 82 }, { x: -w + 46, y: 2 }];
  pen.fill(ribbon.map((p) => ({ x: p.x + 8, y: p.y + 12 })), INK, 0.35);
  pen.fill(ribbon, l.colour, 1);
  pen.hatch([{ x: -w, y: 30 }, { x: w, y: 26 }, { x: w, y: 78 }, { x: -w, y: 82 }], 12, 0.8, 1.2, { color: INK, alpha: 0.22 });
  pen.stroke([...ribbon, ribbon[0]!], 5, INK, 1, false);
  const name = land(t, from + 0.42, 0.35);
  big(ctx, `LEVEL ${l.n}`, -360, 4, 96, '#ffffff', 1, 0, 430);
  if (name > 0) big(ctx, l.name, 255, 2, 100, '#ffe55a', Math.min(1, name), 0, 700, name);
  ctx.restore();
}

function drawStamp(ctx: CanvasRenderingContext2D, t: number, l: Level): void {
  const d = t - l.stamp.at;
  const left = stampLeft(l, t);
  if (d < 0 || left <= 0) return;
  const hit = clamp01(d / 0.13);
  const rest = ramp(d, 1.3, 1.75);
  const k = lerp(lerp(2.6, 1.25, hit), 0.72, rest);
  ctx.save();
  ctx.globalAlpha = Math.min(1, hit * 1.4) * left;
  ctx.translate(lerp(1610, 1752, rest), lerp(170, 84, rest));
  ctx.rotate(lerp(-0.13, -0.06, rest));
  ctx.scale(k, k);
  ctx.font = '400 58px "Luckiest Guy"';
  const half = ctx.measureText(l.stamp.text).width / 2 + 28;
  const box = (g: number): void => {
    ctx.beginPath();
    ctx.roundRect(-half - g, -44 - g, (half + g) * 2, 88 + g * 2, 12);
  };
  box(0);
  ctx.fillStyle = 'rgba(255,250,234,0.94)';
  ctx.fill();
  ctx.strokeStyle = '#c62a22';
  ctx.lineWidth = 7;
  ctx.stroke();
  box(-10);
  ctx.lineWidth = 2.5;
  ctx.stroke();
  ctx.fillStyle = '#c62a22';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(l.stamp.text, 0, 5);
  ctx.restore();
}
