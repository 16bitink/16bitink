import { INK, PAPER } from '../../../src/art/pen';
import { CAPTION_FONT } from '../captions';
import { smooth } from '../short';
import { drawStamp } from '../survival/hud';
import { drawCard, drawText, INK_ON_PAPER, PAPER_ON_INK, RED, YELLOW, YELLOW_ON_INK } from '../swallowyou/text';
import { traceWhale } from './art/contract';
import { whales } from './art/roster';
import { TAG_MAX_W, TAG_ROW, TAG_ROWS, TAG_X, TAGS, type Tag, type TagInk } from './facts';
import { STEPS, youOf, type Verdict } from './ladder';
import { T } from './timeline';

/**
 * The readouts over the stage: the step card top left (STEP N OF 13, the
 * name, its stamp), the size and "= N YOU" on the sand bottom left, the tag
 * band along the top (every other number, stamped), the two locked "?"
 * cards, the cold open's extras (thirteen flukes, the "?" on the dolphins and
 * porpoises, the stamp sampler) and the teasers that end blocks (a giant
 * squid's tentacle, an orca's fin, a bubble ring, a fossil vertebra).
 */

const W = 1920;
const ease = (u: number): number => smooth(Math.max(0, Math.min(1, u)));
const window01 = (t: number, a: number, b: number, s = 0.3): number => ease((t - a) / s) * (1 - ease((t - b) / s));

const GREEN = '#7fe38c';
const ORANGE = '#ffb347';

export function verdictInk(v: Verdict | '?'): string {
  switch (v) {
    case 'MEASURED': return YELLOW;
    case 'ESTIMATED': return '#f2ead7';
    case 'REPORTED': return '#9fd8ff';
    case 'RECORDS DOUBTED':
    case 'SOURCES DIFFER':
    case 'HALF TRUE': return ORANGE;
    default: return '#ff6a5c';
  }
}

const TEXT_INK: Readonly<Record<TagInk, typeof PAPER_ON_INK>> = {
  paper: PAPER_ON_INK,
  yellow: YELLOW_ON_INK,
  green: { fill: GREEN, halo: '#06140a' },
  red: { fill: '#ff6a5c', halo: '#1a0604' },
};

/** A red strike through a line of `width` px centred on (x, y), drawn in over 0.25 s from `at`. */
export function strike(ctx: CanvasRenderingContext2D, x: number, y: number, width: number, t: number, at: number, alpha: number): void {
  if (t < at || alpha <= 0) return;
  const w = width * ease((t - at) / 0.25);
  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.strokeStyle = RED;
  ctx.lineWidth = 9;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(x - w / 2, y + 6);
  ctx.lineTo(x + w / 2, y - 6);
  ctx.stroke();
  ctx.restore();
}

function drawTag(ctx: CanvasRenderingContext2D, tg: Tag, row: number, t: number): void {
  const a = window01(t, tg.at, tg.until, 0.25);
  if (a <= 0) return;
  const y = TAG_ROWS[row]!;
  drawText(ctx, tg.text, { x: TAG_X, y, size: 50, maxWidth: TAG_MAX_W }, 700, a, TEXT_INK[tg.ink ?? 'paper']);
  if (tg.stamp) {
    const sx = tg.sub ? TAG_X - 300 : TAG_X;
    drawStamp(ctx, tg.stamp, verdictInk(tg.stamp), sx, y + 58, 28, t, tg.at + 0.35, a, -0.05);
    if (tg.sub) drawText(ctx, tg.sub, { x: TAG_X + 190, y: y + 60, size: 30, maxWidth: 720 }, 500, a * ease((t - tg.at - 0.5) / 0.3), PAPER_ON_INK);
  }
  if (tg.cross !== undefined) {
    ctx.save();
    ctx.font = `700 50px ${CAPTION_FONT}`;
    const w = Math.min(TAG_MAX_W, ctx.measureText(tg.text).width + 20);
    ctx.restore();
    strike(ctx, TAG_X, y, w, t, tg.cross, a);
  }
}

export function drawTags(ctx: CanvasRenderingContext2D, t: number): void {
  TAGS.forEach((tg, i) => {
    if (t >= tg.at && t < tg.until + 0.3 && TAG_ROW[i]! >= 0) drawTag(ctx, tg, TAG_ROW[i]!, t);
  });
}

/** The step card, the size on the sand and the step's stamp. */
export function drawCounter(ctx: CanvasRenderingContext2D, i: number, t: number): void {
  if (i < 0) return;
  const st = STEPS[i]!;
  const next = STEPS[i + 1]?.from ?? Infinity;
  const a = ease((t - st.from - 0.4) / 0.4) * (1 - ease((t - next + 0.3) / 0.3));
  if (a <= 0) return;
  drawText(ctx, `STEP ${i + 1} OF 13`, { x: 60, y: 46, size: 32, maxWidth: 540, left: true }, 700, a * 0.9, PAPER_ON_INK);
  drawText(ctx, st.name, { x: 60, y: 104, size: 64, maxWidth: 560, left: true }, 700, a, PAPER_ON_INK);
  drawText(ctx, st.size, { x: 60, y: 1034, size: 58, maxWidth: 420, left: true }, 700, a, PAPER_ON_INK);
  drawStamp(ctx, st.stamp, verdictInk(st.stamp), 130, 158, 24, t, st.from + 0.9, a, -0.05);
  drawText(ctx, st.basis, { x: 210, y: 160, size: 26, maxWidth: 420, left: true }, 500, a, PAPER_ON_INK);
  drawText(ctx, `= ${youOf(st.feet)} YOU`, { x: 60, y: 966, size: 46, maxWidth: 360, left: true }, 700, a, YELLOW_ON_INK);
}

interface Lock {
  readonly shut: (t: number) => string;
  readonly open: string;
  readonly from: number;
  readonly opens: number;
  readonly shakes: readonly number[];
}

const LOCKS: readonly Lock[] = [
  { shut: () => '? BIGGER THAN ANYTHING EVER', open: 'BIGGER THAN ANYTHING EVER?', from: T.bigger0, opens: T.biggestEver, shakes: [T.notOnLadder, T.suspicion] },
  { shut: (t) => (t < T.click3 ? '? …' : '? CLICK + BRAIN'), open: 'CLICK + BRAIN: SPERM WHALE', from: T.bigger0 + 0.5, opens: T.giant8 + 0.3, shakes: [T.click3, T.click6] },
];

/** The two locked cards top left; `only` draws one of them (the spectacle bursts the second). */
export function drawLocks(ctx: CanvasRenderingContext2D, t: number, only?: number): void {
  LOCKS.forEach((l, k) => {
    if (only !== undefined && only !== k) return;
    const a = ease((t - l.from) / 0.4) * (1 - ease((t - l.opens - 7) / 0.5));
    if (a <= 0) return;
    const open = t >= l.opens;
    const pop = open ? 1 + 0.25 * Math.max(0, 1 - (t - l.opens) / 0.3) : 1;
    const sh = l.shakes.find((s) => t > s && t < s + 1);
    const shake = sh !== undefined ? 8 * Math.sin((t - sh) * 50) : 0;
    ctx.save();
    ctx.translate(60 + shake, 222 + k * 56);
    ctx.scale(pop, pop);
    drawCard(ctx, -12, -24, 460, 48, a * 0.92, open ? YELLOW : PAPER);
    drawText(ctx, open ? l.open : l.shut(t), { x: 0, y: 2, size: 30, maxWidth: 436, left: true }, 700, a, INK_ON_PAPER);
    ctx.restore();
  });
}

/** The cold open: thirteen flukes small to big, the "?" on the first five, the three stamps every number will carry. */
export function drawOpenExtras(ctx: CanvasRenderingContext2D, t: number): void {
  const fins = window01(t, T.thirteen0, T.under0 + 0.3, 0.25);
  if (fins > 0) {
    STEPS.forEach((st, k) => {
      const u = ease((t - T.thirteen0 - k * 0.12) / 0.25);
      const len = 30 + 22 * Math.log2(st.length / 1.5 + 1);
      const x = 640 + k * 96 + (1 - u) * 120;
      const wob = k < 5 && t > T.dolphins0 ? 0.15 * Math.sin((t - T.dolphins0) * 14) * Math.max(0, 1 - (t - T.dolphins0) / 1.5) : 0;
      ctx.save();
      ctx.globalAlpha = fins * u;
      ctx.translate(x + len, 330);
      ctx.rotate(wob);
      ctx.scale(-1, 1);
      traceWhale(ctx, len, whales()[st.id].build);
      ctx.fillStyle = '#e7eef5';
      ctx.fill();
      ctx.restore();
      if (k < 5) drawText(ctx, '?', { x: x + len / 2, y: 270, size: 40, maxWidth: 60 }, 700, fins * ease((t - T.dolphins0) / 0.3), YELLOW_ON_INK);
    });
  }
  const s = window01(t, T.source0, T.bigger0 - 0.2, 0.3);
  if (s > 0) {
    (['MEASURED', 'ESTIMATED', 'REPORTED'] as const).forEach((v, k) => drawStamp(ctx, v, verdictInk(v), 860 + k * 330, 330, 44, t, T.source0 + 0.15 + k * 0.22, s, -0.08));
  }
}

/** The block-ending teasers: a giant squid's tentacle, an orca's tall fin, a bubble ring, a fossil vertebra, a dolphin's shadow. */
export function drawTeasers(ctx: CanvasRenderingContext2D, t: number): void {
  const tent = window01(t, T.giant3, T.giant3 + 2.4, 0.3);
  if (tent > 0) {
    const u = ease((t - T.giant3) / 1.6);
    ctx.save();
    ctx.globalAlpha = tent;
    ctx.strokeStyle = '#a2393a';
    ctx.lineWidth = 22;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(W + 20, 1040);
    ctx.bezierCurveTo(W - 500 * u, 1000, W - 800 * u, 1080, W - 1000 * u, 980 + 40 * Math.sin(t * 3));
    ctx.stroke();
    ctx.restore();
  }
  const fin = window01(t, T.notThink, T.notThink + 2.2, 0.3);
  if (fin > 0) {
    const x = W + 100 - 700 * ease((t - T.notThink) / 2);
    ctx.save();
    ctx.globalAlpha = fin;
    ctx.fillStyle = '#111317';
    ctx.beginPath();
    ctx.moveTo(x - 90, 0);
    ctx.quadraticCurveTo(x - 30, -0, x + 10, 150);
    ctx.quadraticCurveTo(x + 40, 40, x + 110, 0);
    ctx.fill();
    ctx.restore();
  }
  const ring = window01(t, T.trap, T.trap + 1.6, 0.25);
  if (ring > 0) {
    for (let k = 0; k < 28; k++) {
      const a = (k / 28) * Math.PI * 2 + t * 0.4;
      const y = 1080 - 600 * ease((t - T.trap) / 1.5) + Math.sin(a) * 50;
      drawBubble(ctx, 1260 + Math.cos(a) * 320, y, 10 + (k % 3) * 4, ring);
    }
  }
  const bone = window01(t, T.notOnLadder, T.step13 - 0.3, 0.3);
  if (bone > 0) drawVertebra(ctx, 1500, 700, 90, t * 1.4, bone);
  const shadow = window01(t, T.rightNow, T.rightNow + 1.4, 0.25);
  if (shadow > 0) {
    const x = W + 300 - 2400 * ease((t - T.rightNow) / 1.4);
    ctx.save();
    ctx.globalAlpha = shadow * 0.45;
    ctx.translate(x, 140);
    ctx.scale(-1, 1);
    traceWhale(ctx, 520, whales().bottlenose.build);
    ctx.fillStyle = '#04101c';
    ctx.fill();
    ctx.restore();
  }
}

export function drawBubble(ctx: CanvasRenderingContext2D, x: number, y: number, r: number, alpha: number): void {
  ctx.save();
  ctx.globalAlpha = alpha * 0.85;
  ctx.strokeStyle = '#e9f6ff';
  ctx.lineWidth = Math.max(1.5, r * 0.18);
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.stroke();
  ctx.fillStyle = 'rgba(255,255,255,0.6)';
  ctx.beginPath();
  ctx.arc(x - r * 0.35, y - r * 0.35, r * 0.22, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

/** A cracked grey fossil vertebra, dashed, spinning (the twist's first hint). */
export function drawVertebra(ctx: CanvasRenderingContext2D, x: number, y: number, r: number, spin: number, alpha: number): void {
  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.translate(x, y);
  ctx.scale(Math.cos(spin), 1);
  ctx.fillStyle = '#9a9184';
  ctx.strokeStyle = PAPER;
  ctx.lineWidth = 4;
  ctx.setLineDash([12, 8]);
  ctx.beginPath();
  ctx.ellipse(0, 0, r, r * 0.8, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  ctx.setLineDash([]);
  ctx.strokeStyle = INK;
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(-r * 0.2, -r * 0.8);
  ctx.lineTo(r * 0.05, -r * 0.2);
  ctx.lineTo(-r * 0.1, r * 0.3);
  ctx.moveTo(0, -r * 0.8);
  ctx.lineTo(r * 0.25, -r * 1.6);
  ctx.moveTo(-r, 0);
  ctx.lineTo(-r * 1.6, -r * 0.2);
  ctx.moveTo(r, 0);
  ctx.lineTo(r * 1.6, -r * 0.2);
  ctx.stroke();
  ctx.restore();
}
