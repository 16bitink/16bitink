import { INK, PAPER } from '../../../src/art/pen';
import type { Short } from '../short';
import { drawText, PAPER_ON_INK, YELLOW_ON_INK } from '../swallowyou/text';
import { drawYouFigure } from '../sharksize/art/you';
import type { WhaleArt, WhalePose } from './art/contract';
import { WHALE_IDS, type WhaleId } from './art/ids';
import { drawMeal, MISSING_MEALS, prepareMeals, type MealId } from './art/meals';
import { MISSING_WHALES, prepareWhales } from './art/roster';
import { STEPS, YOU_M } from './ladder';

/**
 * The art kit for the whale size comparison (`?video=whalesize-kit`): every
 * cetacean through the contract (art/contract.ts) at ONE common scale on two
 * rows of sand, each row starting with you at 5 ft 9 in, and the meals along
 * the top; placeholders say so on their bodies. `&only=<id>` shows one whale
 * big with the contract's guides: the snout tip (red cross), the length
 * bracket it must fill exactly, the mouth point (yellow dot), the gulp
 * opening and shutting, and the fade through the scratch canvas (it pulses
 * to 40% every other second: no stripes allowed). Painters check here.
 */

const W = 1920;
const H = 1080;

const LENGTH: Readonly<Record<WhaleId, number>> = {
  ...(Object.fromEntries(STEPS.map((s) => [s.id, s.length])) as Record<Exclude<WhaleId, 'perucetus'>, number>),
  perucetus: 18.5,
};

const ROWS: readonly (readonly WhaleId[])[] = [
  ['vaquita', 'porpoise', 'bottlenose', 'beluga', 'narwhal', 'pilot', 'orca', 'gray', 'humpback'],
  ['sperm', 'bowhead', 'fin', 'blue', 'perucetus'],
];

const MEALS: readonly MealId[] = ['smallFish', 'herring', 'mackerel', 'fish', 'salmon', 'cod', 'halibut', 'squid', 'capelin', 'seal', 'krill', 'copepods', 'amphipods'];

function drawRows(ctx: CanvasRenderingContext2D, art: Readonly<Record<WhaleId, WhaleArt>>, t: number): void {
  const k = 19;
  const grounds = [560, 1000];
  drawText(ctx, `ONE SCALE: ${k} PX = 1 M · YOU = 5 FT 9 IN (1.75 M)`, { x: W / 2, y: 36, size: 30, maxWidth: 1800 }, 700, 1, PAPER_ON_INK);
  MEALS.forEach((id, i) => {
    drawMeal(ctx, id, 90 + i * 142, 150, id === 'krill' || id === 'copepods' || id === 'amphipods' ? 110 : 100, 1, t);
    drawText(ctx, `${id}${MISSING_MEALS.includes(id) ? ' (PLACEHOLDER)' : ''}`, { x: 90 + i * 142, y: 215, size: 18, maxWidth: 140 }, 700, 1, MISSING_MEALS.includes(id) ? YELLOW_ON_INK : PAPER_ON_INK);
  });
  ROWS.forEach((row, r) => {
    const ground = grounds[r]!;
    ctx.fillStyle = 'rgba(168,148,108,0.8)';
    ctx.fillRect(0, ground, W, 6);
    drawYouFigure(ctx, 50, ground, YOU_M * k, t);
    let x = 100;
    row.forEach((id, i) => {
      const len = LENGTH[id] * k;
      const pose: WhalePose = { x, y: ground - (0.1 + 0.1 * LENGTH[id]) * k - 4, length: len, gulp: 0.5 + 0.5 * Math.sin(t * 2), t };
      art[id].draw(ctx, pose);
      const label = `${art[id].name}${art[id].painted ? (art[id].standIn ? ' (STAND-IN)' : '') : ' (PLACEHOLDER)'}`;
      drawText(ctx, label, { x: x + Math.max(len, 90) / 2, y: ground + 24 + (i % 2) * 24, size: 20, maxWidth: Math.max(170, len) }, 700, 1, art[id].painted && !art[id].standIn ? PAPER_ON_INK : YELLOW_ON_INK);
      x += Math.max(len, 70) + 30;
    });
  });
}

/** One whale big, with the contract's guides. */
function drawOne(ctx: CanvasRenderingContext2D, a: WhaleArt, t: number): void {
  const len = 1400;
  const pose: WhalePose = { x: 260, y: 520, length: len, gulp: 0.5 + 0.5 * Math.sin(t * 1.6), t, alpha: Math.floor(t) % 2 ? 0.4 : 1 };
  ctx.fillStyle = 'rgba(168,148,108,0.8)';
  ctx.fillRect(0, 900, W, 8);
  drawYouFigure(ctx, 130, 900, (YOU_M / LENGTH[a.id]) * len, t);
  a.draw(ctx, pose);
  ctx.save();
  ctx.strokeStyle = '#ff3b30';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(pose.x - 16, pose.y);
  ctx.lineTo(pose.x + 16, pose.y);
  ctx.moveTo(pose.x, pose.y - 16);
  ctx.lineTo(pose.x, pose.y + 16);
  ctx.moveTo(pose.x, 960);
  ctx.lineTo(pose.x + len, 960);
  ctx.moveTo(pose.x, 940);
  ctx.lineTo(pose.x, 980);
  ctx.moveTo(pose.x + len, 940);
  ctx.lineTo(pose.x + len, 980);
  ctx.stroke();
  const m = a.mouthAt(pose);
  ctx.fillStyle = '#ffcf33';
  ctx.strokeStyle = INK;
  ctx.beginPath();
  ctx.arc(m.x, m.y, 9, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  ctx.restore();
  const state = a.painted ? (a.standIn ? `STAND-IN: ${a.standIn}` : 'PAINTED') : 'PLACEHOLDER';
  drawText(ctx, `${a.name} · ${LENGTH[a.id]} M · ${state}`, { x: W / 2, y: 60, size: 40, maxWidth: 1800 }, 700, 1, PAPER_ON_INK);
  drawText(ctx, 'red cross = snout tip · red bracket = total length · yellow dot = mouth · gulp animates · fades to 40% every other second', { x: W / 2, y: 1030, size: 28, maxWidth: 1800 }, 500, 1, PAPER_ON_INK);
  drawText(ctx, `depth ${a.depth.toFixed(2)} · top ${a.top.toFixed(2)} (measured)`, { x: W / 2, y: 110, size: 28, maxWidth: 1200 }, 500, 1, { fill: PAPER, halo: INK });
}

export async function createWhalesizeKit(ctx: CanvasRenderingContext2D, only: string | null): Promise<Short> {
  const art = await prepareWhales();
  await prepareMeals();
  if (only && !WHALE_IDS.includes(only as WhaleId)) throw new Error(`No whale "${only}": use one of ${WHALE_IDS.join(', ')}`);
  const draw = (t: number): void => {
    ctx.save();
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    const g = ctx.createLinearGradient(0, 0, 0, H);
    g.addColorStop(0, '#2a6a96');
    g.addColorStop(1, '#0f3250');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, W, H);
    if (only) drawOne(ctx, art[only as WhaleId], t);
    else {
      drawRows(ctx, art, t);
      drawText(ctx, `Still placeholders: ${MISSING_WHALES.join(', ') || 'none'}; meals: ${MISSING_MEALS.join(', ')}`, { x: W / 2, y: 1062, size: 24, maxWidth: 1800 }, 500, 1, YELLOW_ON_INK);
    }
    ctx.restore();
  };
  return { loopSeconds: 4, draw, audio: async () => new Blob([], { type: 'audio/wav' }) };
}
