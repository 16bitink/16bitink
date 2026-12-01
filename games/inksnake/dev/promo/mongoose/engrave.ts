import { makeDraw, pt } from '../../../src/art/kit';
import { makeCanvas } from '../../../src/art/pen';
import { createRng } from '../../../src/logic/rng';
import { drawCobra, REARED } from './cobraArt';
import { CROUCH, drawMongoose } from './mongooseArt';

/**
 * The book's picture as an old engraving (no real illustration copied): our
 * own mongoose and cobras painted large off-screen, then turned into sepia
 * line work — every tone becomes ink lines, sparse diagonal hatching in the
 * lights, cross-hatching in the half tones, ruled lines and solid ink in
 * the darks, the outlines solid — on a garden drawn the same way.
 */

export const ART = { x: 600, y: 730, w: 380, h: 470 } as const;
const INK = [59, 38, 20] as const;
const PAPER = [239, 226, 194] as const;
const INK_CSS = '#3b2614';
/** Drawn this many times larger, then shrunk, so the engraved lines come out fine and smooth. */
const SS = 2;
const GROUND = 300;

/** Is this pixel inked, for a tone `l` (0 black .. 1 white)? Three line screens at different angles, then solid. */
function inked(x: number, y: number, l: number): boolean {
  if (l < 0.16) return true;
  const p = 4 * SS;
  if (l < 0.78 && (x + y) % p < 1.1 * SS) return true;
  if (l < 0.55 && ((x - y) % p + p) % p < 1.05 * SS) return true;
  if (l < 0.34 && y % (3 * SS) < 1.05 * SS) return true;
  return false;
}

/** Paints `paint` big, off-screen, and engraves it: each pixel becomes ink or paper by its tone, the animal's shape kept. */
function engraved(paint: (ctx: CanvasRenderingContext2D) => void): HTMLCanvasElement {
  const { canvas, ctx } = makeCanvas(ART.w * SS, ART.h * SS);
  ctx.scale(SS, SS);
  paint(ctx);
  const img = ctx.getImageData(0, 0, canvas.width, canvas.height);
  const px = img.data;
  for (let y = 0; y < canvas.height; y++) {
    for (let x = 0; x < canvas.width; x++) {
      const i = (y * canvas.width + x) * 4;
      const a = px[i + 3]!;
      if (a === 0) continue;
      const l = (0.3 * px[i]! + 0.59 * px[i + 1]! + 0.11 * px[i + 2]!) / 255;
      // Lift the mid tones a little, so the big pale areas stay open paper.
      const c = inked(x, y, Math.min(1, l * 1.2)) ? INK : PAPER;
      px[i] = c[0];
      px[i + 1] = c[1];
      px[i + 2] = c[2];
      px[i + 3] = a < 128 ? a : 255;
    }
  }
  ctx.putImageData(img, 0, 0);
  const out = makeCanvas(ART.w, ART.h);
  out.ctx.imageSmoothingQuality = 'high';
  out.ctx.drawImage(canvas, 0, 0, ART.w, ART.h);
  return out.canvas;
}

const at = (ctx: CanvasRenderingContext2D, x: number, y: number, s: number, paint: () => void): void => {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(s, Math.abs(s));
  paint();
  ctx.restore();
};

/** The garden: a sky of fine ruled lines, bushes hatched in clumps, the ground in long strokes, grass tufts. */
function garden(): HTMLCanvasElement {
  const { canvas, ctx } = makeCanvas(ART.w, ART.h);
  const d = makeDraw(ctx, 61, 0, 0);
  ctx.fillStyle = `rgb(${PAPER.join(',')})`;
  ctx.fillRect(0, 0, ART.w, ART.h);
  const rng = createRng(9);
  for (let y = 8; y < GROUND - 60; y += 5) d.pen.hair([pt(0, y), pt(ART.w, y + (rng() - 0.5))], 0.7, INK_CSS, 0.25 + (y / GROUND) * 0.2);
  // Bushes on the far edge of the lawn: clumps of short curved strokes, dense at their feet.
  for (const [bx, bw, bh] of [[40, 120, 70], [300, 140, 90], [190, 90, 46]] as const) {
    for (let i = 0; i < 260; i++) {
      const u = rng();
      const x = bx - bw / 2 + rng() * bw;
      const top = GROUND - 4 - bh * Math.sqrt(Math.max(0, 1 - ((x - bx) / (bw / 2)) ** 2)) * (0.75 + 0.25 * rng());
      const y = top + u * (GROUND - top);
      d.pen.hair([pt(x, y), pt(x + 3, y - 4), pt(x + 7, y - 2)], 0.9, INK_CSS, 0.35 + 0.5 * u);
    }
  }
  d.pen.hair([pt(0, GROUND), pt(ART.w, GROUND - 4)], 1.3, INK_CSS, 0.8);
  for (let i = 0; i < 46; i++) {
    const y = GROUND + 6 + rng() ** 1.5 * (ART.h - GROUND);
    const x = rng() * ART.w;
    d.pen.hair([pt(x, y), pt(x + 24 + rng() * 50, y + (rng() - 0.5) * 3)], 1, INK_CSS, 0.55);
  }
  for (let i = 0; i < 14; i++) {
    const x = 10 + rng() * (ART.w - 20);
    const y = GROUND + 20 + rng() * (ART.h - GROUND - 30);
    for (let j = -2; j <= 2; j++) d.pen.hair([pt(x, y), pt(x + j * 4, y - 12 - rng() * 10)], 0.9, INK_CSS, 0.7);
  }
  return canvas;
}

/** Rikki-tikki, crouched on the lawn facing left, tail fluffed. */
function mongoose(): HTMLCanvasElement {
  return engraved((ctx) => at(ctx, 268, 446, -0.56, () => drawMongoose(makeDraw(ctx, 62, 0, 0), { ...CROUCH, fluff: 1.45 }, 5)));
}

/** Nag, reared big on the left with his hood spread, and Nagaina behind him. */
function cobras(): HTMLCanvasElement {
  return engraved((ctx) => {
    at(ctx, 150, 336, 0.3, () => drawCobra(makeDraw(ctx, 63, 0, 0), { ...REARED, spread: 0.9, tongue: 0.7 }));
    at(ctx, 56, 456, 0.46, () => drawCobra(makeDraw(ctx, 64, 0, 0), REARED));
  });
}

/** The picture empty (the garden), with the mongoose, and with the mongoose and both cobras. */
export function paintPictures(): HTMLCanvasElement[] {
  const ground = garden();
  const mon = mongoose();
  const snakes = cobras();
  const stage = (layers: readonly HTMLCanvasElement[]): HTMLCanvasElement => {
    const { canvas, ctx } = makeCanvas(ART.w, ART.h);
    for (const l of layers) ctx.drawImage(l, 0, 0);
    return canvas;
  };
  return [stage([ground]), stage([ground, mon]), stage([ground, snakes, mon])];
}
