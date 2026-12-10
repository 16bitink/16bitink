import { INK, PAPER } from '../../../src/art/pen';
import type { Short } from '../short';
import { drawYouFigure } from '../sharksize/art/you';
import { drawText, PAPER_ON_INK, YELLOW_ON_INK } from '../swallowyou/text';
import type { AnimalArt, AnimalId, AnimalPose } from './art/animal';
import { ANIMAL_IDS, missingAnimals, prepareAnimals } from './art/roster';
import { ORCA_M, STEPS, YOU_M } from './ladder';

/**
 * The art kit (`?video=orcahunt-kit`): every animal through the contract
 * (art/animal.ts) at ONE common scale on two rows of sand, each row starting
 * with you at 5 ft 9 in; placeholders say so. `&only=<id>` shows one animal
 * big with the contract's guides: the snout tip (red cross), the length
 * bracket it must fill exactly, the mouth point (yellow dot), facing left
 * and (below, small) facing right, fading to 40% every other second.
 */

const W = 1920;
const H = 1080;

const LENGTH: Readonly<Record<AnimalId, number>> = {
  ...(Object.fromEntries(STEPS.map((s) => [s.id, s.length])) as Partial<Record<AnimalId, number>>),
  otter: 1.4, sealionPup: 0.9, weddell: 2.8, sunfish: 1.8, sailboat: 11, orca: ORCA_M, gray: 4.9, pilot: 6, humpback: 14, sperm: 16, bronzeWhaler: 2.5,
} as Record<AnimalId, number>;

const ROWS: readonly (readonly AnimalId[])[] = [
  ['herring', 'chinook', 'otter', 'otterBack', 'harbourSeal', 'sealionPup', 'dallsPorpoise', 'greatWhite', 'bronzeWhaler', 'sunfish', 'weddell', 'stellerBull', 'elephantSeal', 'gray', 'whaleShark'],
  ['orca', 'pilot', 'minke', 'sailboat', 'humpback', 'sperm', 'blue'],
];

const label = (a: AnimalArt): string => `${a.id}${a.painted ? '' : ' (PLACEHOLDER)'}`;

function drawRows(ctx: CanvasRenderingContext2D, art: Readonly<Record<AnimalId, AnimalArt>>, t: number): void {
  const scales = [52, 22];
  const grounds = [470, 960];
  drawText(ctx, `ROW 1: ${scales[0]} PX = 1 M · ROW 2: ${scales[1]} PX = 1 M · YOU = 5 FT 9 IN (1.75 M)`, { x: W / 2, y: 36, size: 30, maxWidth: 1800 }, 700, 1, PAPER_ON_INK);
  ROWS.forEach((row, r) => {
    const k = scales[r]!;
    const ground = grounds[r]!;
    ctx.fillStyle = 'rgba(168,148,108,0.8)';
    ctx.fillRect(0, ground, W, 6);
    drawYouFigure(ctx, 40, ground, YOU_M * k, t);
    let x = 90;
    row.forEach((id, i) => {
      const a = art[id];
      const len = LENGTH[id] * k;
      a.draw(ctx, { x, y: ground - (a.depth - a.top) * len - 4, length: len, t });
      drawText(ctx, label(a), { x: x + Math.max(len, 80) / 2, y: ground + 24 + (i % 2) * 24, size: 20, maxWidth: Math.max(150, len) }, 700, 1, a.painted ? PAPER_ON_INK : YELLOW_ON_INK);
      x += Math.max(len, 70) + 24;
    });
  });
}

function drawOne(ctx: CanvasRenderingContext2D, a: AnimalArt, t: number): void {
  const len = 1300;
  const pose: AnimalPose = { x: 300, y: 480, length: len, gulp: 0.5 + 0.5 * Math.sin(t * 1.6), t, alpha: Math.floor(t) % 2 ? 0.4 : 1 };
  ctx.fillStyle = 'rgba(168,148,108,0.8)';
  ctx.fillRect(0, 900, W, 8);
  drawYouFigure(ctx, 150, 900, (YOU_M / LENGTH[a.id]) * len, t);
  a.draw(ctx, pose);
  a.draw(ctx, { x: 1700, y: 960, length: 300, t, face: 1 });
  ctx.save();
  ctx.strokeStyle = '#ff3b30';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(pose.x - 16, pose.y);
  ctx.lineTo(pose.x + 16, pose.y);
  ctx.moveTo(pose.x, pose.y - 16);
  ctx.lineTo(pose.x, pose.y + 16);
  ctx.moveTo(pose.x, 940);
  ctx.lineTo(pose.x + len, 940);
  ctx.moveTo(pose.x, 920);
  ctx.lineTo(pose.x, 960);
  ctx.moveTo(pose.x + len, 920);
  ctx.lineTo(pose.x + len, 960);
  ctx.stroke();
  const m = a.mouthAt(pose);
  ctx.fillStyle = '#ffcf33';
  ctx.strokeStyle = INK;
  ctx.beginPath();
  ctx.arc(m.x, m.y, 9, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  ctx.restore();
  drawText(ctx, `${a.name} · ${LENGTH[a.id]} M · ${a.painted ? 'PAINTED' : 'PLACEHOLDER'}`, { x: W / 2, y: 60, size: 40, maxWidth: 1800 }, 700, 1, PAPER_ON_INK);
  drawText(ctx, 'red cross = snout tip · red bracket = total length · yellow dot = mouth · bottom right = facing right · fades to 40% every other second', { x: W / 2, y: 1030, size: 26, maxWidth: 1800 }, 500, 1, PAPER_ON_INK);
  drawText(ctx, `depth ${a.depth.toFixed(2)} · top ${a.top.toFixed(2)}`, { x: W / 2, y: 110, size: 28, maxWidth: 1200 }, 500, 1, { fill: PAPER, halo: INK });
}

export async function createOrcahuntKit(ctx: CanvasRenderingContext2D, only: string | null): Promise<Short> {
  const art = await prepareAnimals();
  if (only && !ANIMAL_IDS.includes(only as AnimalId)) throw new Error(`No animal "${only}": use one of ${ANIMAL_IDS.join(', ')}`);
  const draw = (t: number): void => {
    ctx.save();
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    const g = ctx.createLinearGradient(0, 0, 0, H);
    g.addColorStop(0, '#2b9be8');
    g.addColorStop(1, '#0a4fa8');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, W, H);
    if (only) drawOne(ctx, art[only as AnimalId], t);
    else {
      drawRows(ctx, art, t);
      drawText(ctx, `Still placeholders: ${missingAnimals().join(', ') || 'none'}`, { x: W / 2, y: 1062, size: 24, maxWidth: 1800 }, 500, 1, YELLOW_ON_INK);
    }
    ctx.restore();
  };
  return { loopSeconds: 4, draw, audio: async () => new Blob([], { type: 'audio/wav' }) };
}
