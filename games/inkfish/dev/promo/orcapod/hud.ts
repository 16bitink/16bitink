import { drawOrca, type OrcaId } from './art/sprites';
import { sectionStart, T } from './timeline';
import { big, BOY, ease, GIRL, GOLD, lerp, LEVEL_COLOURS, PAPER, pill, RED, sparkle, win, YELLOW } from './ui';

/**
 * The game HUD over every scene: the level badge (top left), the LEVEL n/6
 * counter (top right), the AGE bar along the bottom (one bar, then a blue BOY
 * lane and an orange GIRL lane after the fork, merging again at the end),
 * the current rank riding the bar's tip, LEVEL UP! flashes, the big level
 * banners, the DIFFICULTY flash and the salmon pinned to the corner from
 * Tahlequah's block to the lead.
 */

const NAMES = ['', 'NEWBORN', 'LEARNER', 'TEEN', 'MOTHER', 'BULL', 'MATRIARCH'] as const;
const ICONS: readonly OrcaId[] = ['newborn', 'newborn', 'juvenile', 'sprouter', 'mother', 'bull', 'grandma'];

/** When the HUD drops in, and when the game cards hide it. */
export const HUD_FROM = T.game0;
const HIDDEN: readonly (readonly [number, number])[] = [[T.games - 0.3, T.remember9 + 0.6], [T.rather - 0.3, 1e9]];
export const hudAlpha = (t: number): number => {
  const inA = ease((t - HUD_FROM) / 0.5);
  const hidden = HIDDEN.reduce((m, [a, b]) => Math.max(m, win(t, a, b, 0.35)), 0);
  return inA * (1 - hidden);
};

/** The current level (0 before level one). */
export function levelAt(t: number): number {
  const ups: readonly (readonly [number, number])[] = [[T.lvl1, 1], [T.lvl2, 2], [T.lvl3pre, 3], [T.lvl4, 4], [T.lvl5, 5], [T.lvl6pre, 6]];
  return ups.reduce((n, [at, lv]) => (t >= at ? lv : n), 0);
}

export type Path = 'both' | 'boy' | 'girl';
export function pathAt(t: number): Path {
  if (t < T.splits || t >= sectionStart(15)) return 'both';
  if (t < T.ladies) return 'boy';
  if (t < T.lvl5) return 'girl';
  if (t < T.back12) return 'boy';
  return 'girl';
}

type Key = readonly [number, number];
const at = (keys: readonly Key[], t: number): number => {
  if (t <= keys[0]![0]) return keys[0]![1];
  for (let i = 1; i < keys.length; i++) {
    const [t1, v1] = keys[i]!;
    const [t0, v0] = keys[i - 1]!;
    if (t <= t1) return lerp(v0, v1, ease((t - t0) / (t1 - t0)));
  }
  return keys[keys.length - 1]![1];
};

const SINGLE: readonly Key[] = [[T.lvl1, 0], [T.bw, 0.6], [T.lvl2, 1], [T.lvl2b, 2], [T.trends, 6], [T.rule, 7], [T.lvl3pre, 12]];
const BOY_AGE: readonly Key[] = [[T.splits, 12], [T.thirteen, 13], [T.keeps6, 15], [T.ladies, 18.5], [T.lvl5, 18.5], [T.mama, 22], [T.scary, 30], [T.males12, 30], [T.lineUp, 30], [T.from16, 30], [T.grandma16, 60]];
const GIRL_AGE: readonly Key[] = [[T.splits, 12], [T.lvl4, 12], [T.firstCalf, 15], [T.five7, 35], [T.hardest8, 35], [T.story, 35], [T.sons2, 40], [T.lvl6, 40], [T.none46, 46], [T.lead, 50], [T.up2, 65], [T.famous, 65], [T.hundred, 90], [T.answer, 74], [T.lineUp, 74], [T.from16, 74], [T.grandma16, 90]];
/** Each level's age span (for the highlight), per lane. */
const SPANS: Readonly<Record<number, readonly [number, number]>> = { 1: [0, 1], 2: [2, 12], 3: [9, 18], 4: [14, 40], 5: [18.5, 60], 6: [38, 90] };

const X0 = 220;
const X1 = 1840;
const ax = (age: number): number => X0 + (age / 90) * (X1 - X0);
const TOP = 968;

/** Where the bar's tip is right now (for LEVEL UP! and the icon). */
function tipOf(t: number): { readonly x: number; readonly y: number; readonly colour: string } {
  const p = pathAt(t);
  const fork = forkU(t);
  if (fork <= 0) return { x: ax(at(SINGLE, t)), y: 1026, colour: YELLOW };
  if (p === 'boy') return { x: ax(at(BOY_AGE, t)), y: lerp(1026, 1010, fork), colour: BOY };
  return { x: ax(at(GIRL_AGE, t)), y: lerp(1026, 1044, fork), colour: GIRL };
}

/** 0 before the fork, 1 once the lanes have split; back to 0 as they merge at the end. */
const forkU = (t: number): number => ease((t - T.splits) / 0.8) * (1 - ease((t - T.pick) / 1));

function lane(ctx: CanvasRenderingContext2D, y: number, h: number, maxAge: number, fill: number, colour: string, glow: number, dim: number, span?: readonly [number, number], tailTo?: number): void {
  ctx.save();
  ctx.globalAlpha = 1 - dim * 0.55;
  ctx.fillStyle = 'rgba(255,255,255,0.12)';
  ctx.beginPath();
  ctx.roundRect(X0, y - h / 2, ax(maxAge) - X0, h, h / 2);
  ctx.fill();
  if (tailTo) {
    ctx.setLineDash([10, 8]);
    ctx.strokeStyle = colour;
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(ax(maxAge), y);
    ctx.lineTo(ax(tailTo), y);
    ctx.stroke();
    ctx.setLineDash([]);
  }
  if (span) {
    ctx.fillStyle = 'rgba(255,255,255,0.22)';
    ctx.fillRect(ax(span[0]), y - h / 2 - 5, ax(span[1]) - ax(span[0]), h + 10);
  }
  ctx.fillStyle = colour;
  ctx.strokeStyle = '#0b0b10';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.roundRect(X0, y - h / 2, Math.max(h, ax(fill) - X0), h, h / 2);
  ctx.fill();
  ctx.stroke();
  if (glow > 0) {
    ctx.globalAlpha = glow * 0.6;
    ctx.shadowColor = colour;
    ctx.shadowBlur = 22;
    ctx.stroke();
  }
  ctx.restore();
}

function drawAgeBar(ctx: CanvasRenderingContext2D, t: number, a: number): void {
  ctx.save();
  ctx.globalAlpha = a;
  ctx.fillStyle = 'rgba(4,14,28,0.72)';
  ctx.beginPath();
  ctx.roundRect(24, TOP, 1872, 102, 22);
  ctx.fill();
  ctx.restore();
  big(ctx, 'AGE', 110, 1022, 46, PAPER, a);
  for (let age = 0; age <= 90; age += 10) {
    ctx.save();
    ctx.globalAlpha = a * 0.7;
    ctx.fillStyle = PAPER;
    ctx.fillRect(ax(age) - 1.5, 984, 3, 8);
    ctx.restore();
    big(ctx, String(age), ax(age), 984, 20, PAPER, a * 0.8);
  }
  ctx.save();
  ctx.globalAlpha = a;
  const fork = forkU(t);
  const p = pathAt(t);
  const lv = levelAt(t);
  if (fork <= 0 && t < T.splits) {
    lane(ctx, 1026, 30, 90, at(SINGLE, t), YELLOW, 0, 0, SPANS[lv]);
  } else if (fork <= 0) {
    lane(ctx, 1026, 30, 90, 90, YELLOW, 1, 0);
  } else {
    const glowBoy = win(t, T.lifespans, T.northern12, 0.4) + (p === 'boy' ? 0.3 : 0);
    const glowGirl = win(t, T.females12, T.northern12, 0.4) + win(t, T.back12, T.back12 + 2.5, 0.3) + (p === 'girl' ? 0.3 : 0);
    const yb = lerp(1026, 1010, fork);
    const yg = lerp(1026, 1044, fork);
    const h = lerp(30, 20, fork);
    lane(ctx, yb, h, 60, at(BOY_AGE, t), BOY, glowBoy, p === 'girl' ? 1 : 0, p === 'boy' ? SPANS[lv] : undefined, 68);
    lane(ctx, yg, h, 90, at(GIRL_AGE, t), GIRL, glowGirl, p === 'boy' ? 1 : 0, p === 'girl' ? SPANS[lv] : undefined);
    big(ctx, 'BOY', X0 - 32, yb, 18, BOY, fork);
    big(ctx, 'GIRL', X0 - 34, yg, 18, GIRL, fork);
  }
  ctx.restore();
  if (lv > 0) {
    const tip = tipOf(t);
    const id = pathAt(t) === 'boy' && lv === 4 ? 'sprouter' : ICONS[lv]!;
    drawOrca(ctx, id, { x: tip.x, y: tip.y - 2, len: 74, t, swim: 0.6, alpha: a });
  }
}

/** A LEVEL UP! flash over the bar's tip. */
function drawLevelUps(ctx: CanvasRenderingContext2D, t: number, a: number): void {
  for (const up of [T.lvl1, T.lvl2, T.lvl3pre, T.lvl4, T.lvl5, T.lvl6pre]) {
    const u = (t - up) / 1.8;
    if (u <= 0 || u >= 1) continue;
    const tip = tipOf(t);
    const s = u < 0.15 ? 0.4 + 4 * u : 1;
    const x = Math.max(200, Math.min(1720, tip.x));
    big(ctx, 'LEVEL UP!', x, 920 - 30 * u, 62, YELLOW, a * (1 - ease((u - 0.75) / 0.25)), -0.05, 600, s);
    for (let k = 0; k < 8; k++) sparkle(ctx, x + 190 * Math.cos(k * 0.8 + u * 2), 920 + 70 * Math.sin(k * 1.3 + u * 3), 22 * (1 - u), a);
  }
}

/** The level badge (top left) and the counter (top right). */
function drawBadge(ctx: CanvasRenderingContext2D, t: number, a: number): void {
  const lv = levelAt(t);
  const p = pathAt(t);
  const colour = lv ? LEVEL_COLOURS[lv - 1]! : '#9aa5b1';
  ctx.save();
  ctx.globalAlpha = a;
  ctx.fillStyle = 'rgba(4,14,28,0.78)';
  ctx.beginPath();
  ctx.roundRect(24, 22, 470, 78, 20);
  ctx.fill();
  ctx.fillStyle = colour;
  ctx.strokeStyle = '#0b0b10';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.roundRect(34, 30, 112, 62, 14);
  ctx.fill();
  ctx.stroke();
  ctx.restore();
  big(ctx, `LV ${lv}`, 90, 62, 40, '#ffffff', a);
  big(ctx, lv ? NAMES[lv]! : 'START', 314, 62, 46, colour, a, 0, 320);
  ctx.save();
  ctx.globalAlpha = a;
  ctx.fillStyle = 'rgba(4,14,28,0.78)';
  ctx.beginPath();
  ctx.roundRect(1600, 22, 296, 78, 20);
  ctx.fill();
  ctx.restore();
  big(ctx, `LEVEL ${lv}/6`, 1748, 62, 44, PAPER, a);
  if (p !== 'both') pill(ctx, p === 'boy' ? 'BOY PATH' : 'GIRL PATH', 34, 136, a, t, { size: 30, align: 'l', bg: p === 'boy' ? 'rgba(29,95,196,0.9)' : 'rgba(201,106,12,0.92)' });
  const diff = win(t, T.hardest, T.hardest + 4.2, 0.2);
  if (diff > 0) big(ctx, 'DIFFICULTY: HARDEST', 980, 62, 50, RED, diff * a * (0.75 + 0.25 * Math.sin(t * 14)), 0, 700);
}

/** The big banner at the start of each level. */
function drawBanners(ctx: CanvasRenderingContext2D, t: number): void {
  const banners: readonly (readonly [number, number])[] = [[T.lvl1, 1], [T.lvl2b, 2], [T.lvl3, 3], [T.lvl4, 4], [T.lvl5, 5], [T.lvl6, 6]];
  for (const [from, lv] of banners) {
    const a = win(t, from - 0.1, from + 2.7, 0.25);
    if (a <= 0) continue;
    const s = Math.min(1, 0.5 + (t - from) * 3);
    const colour = LEVEL_COLOURS[lv - 1]!;
    ctx.save();
    ctx.globalAlpha = a * 0.8;
    ctx.fillStyle = 'rgba(4,14,28,0.8)';
    ctx.fillRect(0, 380, 1920 * Math.min(1, (t - from + 0.1) * 4), 250);
    ctx.restore();
    big(ctx, `LEVEL ${lv}`, 960, 450, 120, colour, a, -0.03, 1600, s);
    big(ctx, NAMES[lv]!, 960, 566, 86, '#ffffff', a, -0.03, 1600, s);
  }
}

/** Everything HUD, over the scene. */
export function drawHud(ctx: CanvasRenderingContext2D, t: number): void {
  const a = hudAlpha(t);
  if (a > 0) {
    drawAgeBar(ctx, t, a);
    drawBadge(ctx, t, a);
    drawLevelUps(ctx, t, a);
    drawLaneNotes(ctx, t, a);
  }
  drawBanners(ctx, t);
}

/** The lifespans read off the lanes in block 12. */
function drawLaneNotes(ctx: CanvasRenderingContext2D, t: number, a: number): void {
  const m = win(t, T.males12, T.fortyOne + 1.5, 0.3);
  const f = win(t, T.females12, T.fortyOne + 1.5, 0.3);
  pill(ctx, 'MALES: AVG ~30, UP TO 60+ (NOAA)', ax(30), 900, m * a, t, { size: 30, v: 'REPORTED', at: T.males12 + 0.4, bg: 'rgba(29,95,196,0.92)' });
  pill(ctx, 'FEMALES: AVG ~50, UP TO 90+ (NOAA)', ax(66), 840, f * a, t, { size: 30, v: 'REPORTED', at: T.females12 + 0.4, bg: 'rgba(201,106,12,0.92)' });
}
