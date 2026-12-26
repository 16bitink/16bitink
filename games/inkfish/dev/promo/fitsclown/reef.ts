import { DECOR_SIZE, drawDecor, type DecorId } from '../../../src/art/decorArt';
import { makeCanvas, Pen, type Pt } from '../../../src/art/pen';
import { ART_RES } from '../../../src/art/propArt';
import { createRng } from '../../../src/logic/rng';
import { VIDEO } from '../short';
import { ANEMONE, PAN } from './stage';

/**
 * The patch of reef the anemone stands on, bright against the dark water:
 * the game's own corals and sponges (src/art/decorArt.ts) drawn big on an
 * inked rock, and a pool of teal light round them. Painted once, in world
 * px (the camera pans down to it).
 */

const TOP = 1080;
/** Painted larger than life: the camera comes close. */
const RES = 1.4;
const LINE = '#16283a';
const GROUND = ANEMONE.y + 150;

/** [kind, x, base y, scale, seed] back to front. */
const BEHIND: readonly (readonly [DecorId, number, number, number, number])[] = [
  ['seafan', 1000, GROUND + 75, 2.6, 4],
  ['tubesponge', 120, GROUND + 110, 2.3, 8],
  ['staghorn', 330, GROUND + 70, 1.5, 6],
];
const AHEAD: readonly (readonly [DecorId, number, number, number, number])[] = [
  ['braincoral', 170, GROUND + 330, 2.4, 3],
  ['giantclam', 880, GROUND + 345, 2.2, 5],
  ['starfish', 530, GROUND + 210, 2.1, 9],
];

const rockTop = (x: number): number => GROUND + 26 - 46 * Math.exp(-(((x - ANEMONE.x) / 330) ** 2)) + 13 * Math.sin(x / 57) + 7 * Math.sin(x / 19 + 1) + 0.00016 * (x - ANEMONE.x) ** 2;

function place(ctx: CanvasRenderingContext2D, [kind, x, base, scale, seed]: (typeof BEHIND)[number]): void {
  const size = DECOR_SIZE[kind];
  const w = size.w * scale;
  const h = size.h * scale;
  const piece = makeCanvas(size.w * ART_RES, size.h * ART_RES);
  drawDecor(piece.ctx, kind, seed);
  ctx.drawImage(piece.canvas, x - w / 2, base - TOP - h, w, h);
}

/** A ledge of rock across the frame, `lower` px under the anemone's: the nearer one buries the feet of what stands behind it. */
function rock(ctx: CanvasRenderingContext2D, height: number, lower: number): void {
  const pen = new Pen(ctx, 401 + lower, 1.4);
  const rng = createRng(402 + lower);
  const edge: Pt[] = Array.from({ length: 73 }, (_, i) => ({ x: i * 15, y: rockTop(i * 15 + lower) - TOP + lower }));
  const shape = [...edge, { x: VIDEO.width, y: height }, { x: 0, y: height }];
  pen.fill(shape, '#41628a', 1);
  pen.clipped(shape, () => {
    const g = ctx.createLinearGradient(0, GROUND - TOP + lower, 0, height);
    g.addColorStop(0, 'rgba(150,205,205,0.55)');
    g.addColorStop(0.25, 'rgba(80,110,160,0.2)');
    g.addColorStop(1, 'rgba(8,16,44,0.9)');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, VIDEO.width, height);
    // Pink and gold crusts of coral, each a stippled, inked patch.
    for (let i = 0; i < 17; i++) {
      const c = { x: rng() * VIDEO.width, y: GROUND - TOP + lower + 60 + rng() * 460 };
      const r = 24 + rng() * 44;
      const patch = Array.from({ length: 22 }, (_, k) => {
        const a = (k / 22) * Math.PI * 2;
        const q = r * (0.85 + 0.25 * Math.sin(a * 3 + i) * rng());
        return { x: c.x + Math.cos(a) * q * 1.35, y: c.y + Math.sin(a) * q * 0.6 };
      });
      pen.fill(patch, ['#d9668f', '#e0a04c', '#8f6cc4', '#59b59c'][i % 4]!, 0.55);
      pen.stipple(patch, 90, () => 0.6, 2, LINE);
      pen.hair([...patch, patch[0]!], 2, LINE, 0.75);
    }
    pen.hatch(shape, 13, 0.75, 1.7, { alpha: 0.3, color: LINE });
    pen.hatch(shape, 15, 2.2, 1.6, { alpha: 0.3, color: LINE, onlyBelow: GROUND - TOP + 260 });
  });
  pen.stroke(edge, 4.5, LINE);
}

export interface Reef {
  readonly behind: HTMLCanvasElement;
  readonly glow: HTMLCanvasElement;
}

export function makeReef(): Reef {
  const height = VIDEO.height + PAN - TOP + 20;
  const behind = makeCanvas(Math.ceil(VIDEO.width * RES), Math.ceil(height * RES));
  behind.ctx.scale(RES, RES);
  BEHIND.forEach((d) => place(behind.ctx, d));
  rock(behind.ctx, height, 0);
  AHEAD.forEach((d) => place(behind.ctx, d));
  rock(behind.ctx, height, 290);
  // The far bottom sinks into the dark.
  const dark = behind.ctx.createLinearGradient(0, height - 420, 0, height);
  dark.addColorStop(0, 'rgba(4,10,30,0)');
  dark.addColorStop(1, 'rgba(4,10,30,0.75)');
  behind.ctx.globalCompositeOperation = 'source-atop';
  behind.ctx.fillStyle = dark;
  behind.ctx.fillRect(0, 0, VIDEO.width, height);

  const glow = makeCanvas(VIDEO.width, 1500);
  const g = glow.ctx.createRadialGradient(ANEMONE.x, 750, 60, ANEMONE.x, 750, 740);
  g.addColorStop(0, 'rgba(70,205,215,0.62)');
  g.addColorStop(0.45, 'rgba(40,140,185,0.34)');
  g.addColorStop(1, 'rgba(20,80,140,0)');
  glow.ctx.fillStyle = g;
  glow.ctx.fillRect(0, 0, VIDEO.width, 1500);
  return { behind: behind.canvas, glow: glow.canvas };
}

/** Draws the light and the reef, the camera `cam` px down. */
export function drawReef(ctx: CanvasRenderingContext2D, reef: Reef, cam: number): void {
  ctx.drawImage(reef.glow, 0, ANEMONE.y - 160 - 750 - cam);
  ctx.drawImage(reef.behind, 0, TOP - cam, reef.behind.width / RES, reef.behind.height / RES);
}
