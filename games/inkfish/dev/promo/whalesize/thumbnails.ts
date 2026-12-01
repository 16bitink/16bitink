import { drawYou } from '../everysize/hud';
import { drawYouFigure } from '../sharksize/art/you';
import { arrow, caption, divider, FULL, RED, sticker, water, YELLOW } from '../thumbnailKit';
import { traceWhale } from './art/contract';
import { drawMeal, prepareMeals } from './art/meals';
import { prepareWhales, whales } from './art/roster';

/**
 * The thumbnails for the eleventh long-form video, "Whale Size Comparison…
 * But Every Whale Is Real" (script.md's Packaging: Test & Compare takes all
 * three). Captions in the cartoon face, X not ×, 0–3 words.
 * - A: the blue whale mid-lunge, throat ballooned and mouth wide (warm
 *      pink-red inside, a pink krill cloud), cropped by the right and bottom
 *      edges, a tiny "you" under the yellow arrow in front of it, "98 FT";
 * - B: the blue whale side-on across the frame, a dashed 110 ft ghost
 *      stretching past its tail and off the edge, "NOT 110 FT" with the 110
 *      red under a fat black strike;
 * - C: a split on a hard red divider: the blue whale's head and eye, warm-lit
 *      on blue, against a huge grey dashed Perucetus on warm orange-brown with
 *      the fat yellow arrow on it, "HEAVIER?".
 */
export const WHALESIZE_THUMBNAILS = ['A', 'B', 'C'] as const;
export type WhalesizeThumbnail = (typeof WHALESIZE_THUMBNAILS)[number];

const W = 1280;
const H = 720;
const BLACK = '#111014';

/** Rewrites the pixels of `c` inside `box` that `pick` accepts with what `paint` returns (r, g, b), alpha kept. */
function recolor(
  c: CanvasRenderingContext2D, box: { x: number; y: number; w: number; h: number },
  pick: (r: number, g: number, b: number) => boolean, paint: (x: number, y: number, r: number, g: number, b: number) => readonly [number, number, number],
): void {
  const image = c.getImageData(box.x, box.y, box.w, box.h);
  const px = image.data;
  for (let i = 0; i < px.length; i += 4) {
    if (px[i + 3]! < 10 || !pick(px[i]!, px[i + 1]!, px[i + 2]!)) continue;
    const k = i / 4;
    const [r, g, b] = paint(box.x + (k % box.w), box.y + Math.floor(k / box.w), px[i]!, px[i + 1]!, px[i + 2]!);
    px[i] = r;
    px[i + 1] = g;
    px[i + 2] = b;
  }
  c.putImageData(image, box.x, box.y);
}

const lum = (r: number, g: number, b: number): number => (0.3 * r + 0.59 * g + 0.11 * b) / 255;

/** Captions side by side in the cartoon face, each its own colour, centred on x; returns each word's centre and width. */
function words(ctx: CanvasRenderingContext2D, parts: readonly (readonly [string, string])[], x: number, y: number, size: number): { x: number; w: number }[] {
  ctx.save();
  ctx.font = `400 ${size}px "Luckiest Guy"`;
  const gap = size * 0.25;
  const widths = parts.map(([s]) => ctx.measureText(s).width);
  ctx.restore();
  let left = x - (widths.reduce((s, w) => s + w, 0) + gap * (parts.length - 1)) / 2;
  return parts.map(([s, fill], i) => {
    const w = widths[i]!;
    caption(ctx, s, left + w / 2, y, size, w + 4, fill, 'cartoon');
    const at = { x: left + w / 2, w };
    left += w + gap;
    return at;
  });
}

/** A fat black strike through a word, red-edged under it so it reads on any colour. */
function strikeThrough(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, size: number): void {
  ctx.save();
  ctx.lineCap = 'round';
  ctx.translate(x, y);
  ctx.rotate(-0.12);
  ctx.strokeStyle = '#ffffff';
  ctx.lineWidth = size * 0.2;
  ctx.beginPath();
  ctx.moveTo(-w / 2 - 14, 0);
  ctx.lineTo(w / 2 + 14, 0);
  ctx.stroke();
  ctx.strokeStyle = BLACK;
  ctx.lineWidth = size * 0.13;
  ctx.stroke();
  ctx.restore();
}

/** A dashed ghost outline facing left, snout tip at (x, y): a pale fill and a fat dashed line (black under, then `colour`). */
function ghost(ctx: CanvasRenderingContext2D, x: number, y: number, len: number, build: Parameters<typeof traceWhale>[2], colour: string, fill: string, ribs = false): void {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(-1, 1);
  traceWhale(ctx, len, build);
  ctx.fillStyle = fill;
  ctx.fill();
  ctx.setLineDash([46, 26]);
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  ctx.lineWidth = 22;
  ctx.strokeStyle = BLACK;
  ctx.stroke();
  ctx.lineWidth = 13;
  ctx.strokeStyle = colour;
  ctx.stroke();
  if (ribs) {
    // The fossil ribs inside, as in the twist.
    ctx.clip();
    ctx.setLineDash([]);
    ctx.strokeStyle = 'rgba(255,245,225,0.45)';
    ctx.lineWidth = 12;
    for (let k = 0; k < 12; k++) {
      ctx.beginPath();
      ctx.arc(-len * (0.24 + k * 0.042), 0, len * 0.11, Math.PI * 0.2, Math.PI * 0.8);
      ctx.stroke();
    }
  }
  ctx.restore();
}

// ---------------------------------------------------------------- A · the giant and you

const GIANT_POSE = { x: 470, y: 150, length: 2700, gulp: 1, t: 0.4, beat: 0, tilt: 0 } as const;
/** Round the open mouth at GIANT_POSE (found on the render). */
const GIANT_MOUTH = { x: 470, y: 150, w: 520, h: 570 } as const;

function drawGiant(ctx: CanvasRenderingContext2D): void {
  water(ctx, FULL, { x: 260, y: 0 });
  const blue = whales().blue;
  // The krill cloud it lunges into, pink, in front of the mouth.
  drawMeal(ctx, 'krill', 470, 330, 380, 1, 0.3);
  sticker(ctx, (c) => {
    blue.draw(c, GIANT_POSE);
    // The open mouth painted warm pink-red, darkest deep inside, so it reads at 168 px.
    recolor(c, GIANT_MOUTH, (r, g, b) => lum(r, g, b) < 0.3 && b - r < 120, (x, y, r, g, b) => {
      const deep = Math.min(1, Math.max(0, (x - GIANT_MOUTH.x) / GIANT_MOUTH.w));
      const shade = 0.6 + 1.5 * lum(r, g, b);
      return [Math.min(255, (240 - 110 * deep) * shade), Math.min(255, (70 - 35 * deep) * shade), Math.min(255, (90 - 35 * deep) * shade)];
    });
  }, { outline: 6 });
  // Tiny you, in front of the mouth, under the fat arrow, with a warm glow so it reads.
  const feet = { x: 190, y: 650 };
  ctx.save();
  const glow = ctx.createRadialGradient(feet.x, feet.y - 50, 10, feet.x, feet.y - 50, 160);
  glow.addColorStop(0, 'rgba(255,226,80,0.7)');
  glow.addColorStop(1, 'rgba(255,210,31,0)');
  ctx.fillStyle = glow;
  ctx.fillRect(0, 400, 400, 320);
  ctx.restore();
  sticker(ctx, (c) => drawYouFigure(c, feet.x, feet.y, 95, 0), { outline: 4 });
  drawYou(ctx, feet.x, feet.y - 110, 0, 1, 0.8, '400 46px "Luckiest Guy"');
  caption(ctx, '98 FT', 250, 120, 160, 460, YELLOW, 'cartoon');
}

// ---------------------------------------------------------------- B · the myth

function drawMyth(ctx: CanvasRenderingContext2D): void {
  water(ctx, FULL, { x: 640, y: 0 });
  const blue = whales().blue;
  // The real 98 ft blue whale (29.9 m) and its 110 ft ghost (33.6 m), from the same snout tip: the ghost runs off the right edge.
  const len = 1150;
  const snout = { x: 90, y: 330 };
  ghost(ctx, snout.x, snout.y - 20, len * (33.6 / 29.9) * 1.12, blue.build, '#ffffff', 'rgba(230,248,255,0.2)');
  sticker(ctx, (c) => blue.draw(c, { x: snout.x, y: snout.y, length: len, gulp: 0.15, t: 0.2, beat: 0.6, tilt: 0.03 }), { outline: 6 });
  const at = words(ctx, [['NOT', '#ffffff'], ['110', RED], ['FT', '#ffffff']], 540, 560, 170);
  strikeThrough(ctx, at[1]!.x, 550, at[1]!.w, 170);
}

// ---------------------------------------------------------------- C · the challenger

const SPLIT = 560;

function drawChallenger(ctx: CanvasRenderingContext2D): void {
  // Left: the blue whale's head and eye, warm-lit, on bright blue.
  water(ctx, { x: 0, y: 0, width: SPLIT, height: H }, { x: 120, y: 0 });
  const blue = whales().blue;
  sticker(ctx, (c) => blue.draw(c, { x: 40, y: 330, length: 2200, gulp: 0, t: 0.2, beat: 0, tilt: 0.02 }), {
    outline: 6, tint: '#ffd8a8', clip: { x: 0, y: 0, width: SPLIT, height: H },
  });
  // Right: warm orange-brown ground, the huge dashed fossil giant.
  ctx.save();
  const ground = ctx.createLinearGradient(SPLIT, 0, W, H);
  ground.addColorStop(0, '#e08a3a');
  ground.addColorStop(0.6, '#b45a24');
  ground.addColorStop(1, '#6e3516');
  ctx.fillStyle = ground;
  ctx.fillRect(SPLIT, 0, W - SPLIT, H);
  const sun = ctx.createRadialGradient(1100, 80, 20, 1100, 80, 520);
  sun.addColorStop(0, 'rgba(255,220,150,0.7)');
  sun.addColorStop(1, 'rgba(255,200,120,0)');
  ctx.fillStyle = sun;
  ctx.fillRect(SPLIT, 0, W - SPLIT, H);
  ctx.beginPath();
  ctx.rect(SPLIT, 0, W - SPLIT, H);
  ctx.clip();
  const peru = whales().perucetus.build;
  ctx.translate(0, 390);
  ctx.scale(1, 1.25);
  ghost(ctx, SPLIT + 70, 0, 1000, peru, '#e9e4da', 'rgba(70,60,55,0.45)', true);
  ctx.restore();
  divider(ctx, SPLIT);
  // The arrow points up into the giant; the caption sits top right, clear of the duration badge (bottom right).
  arrow(ctx, SPLIT + 120, 640, 180, -0.75);
  caption(ctx, 'HEAVIER?', 915, 105, 140, 640, YELLOW, 'cartoon');
}

export async function drawWhalesizeThumbnail(ctx: CanvasRenderingContext2D, id: WhalesizeThumbnail): Promise<void> {
  await prepareWhales();
  await prepareMeals();
  ctx.save();
  if (id === 'A') drawGiant(ctx);
  else if (id === 'B') drawMyth(ctx);
  else drawChallenger(ctx);
  ctx.restore();
}
