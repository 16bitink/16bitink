import { INK, makeCanvas, Pen, type Pt } from '../../../../src/art/pen';
import { createRng } from '../../../../src/logic/rng';
import { blotchOf, clamp01, curve, paintBlotch, shade, washOf, type Blotch, type Stops } from './baleenKit';
import { paintFaded } from './contract';

/**
 * Argentinosaurus for the twist's dinosaur check: a titanosaur side-on,
 * facing left, in the house's painted pen and ink but kept quiet (it's a
 * comparison figure beside the blue whale, not a hero). A small head on a
 * long neck held forward and up, a deep barrel body with the hips a little
 * lower than the shoulders' hump, four pillar legs on round elephant pads,
 * a long tail tapering to a whip. Muted warm brown-grey, lit from above,
 * the far legs in shadow, skin folds at the neck's root, the knees and the
 * belly, a pebbly hide.
 *
 * Local units: 1,000 nose to tail tip, the feet on y = 0, x = 0 halfway
 * between the nose and the tail tip (as the placeholder was placed).
 */

const L = 1000;

/** The near side's outline, nose first, over the top, round the tail and back along the underside. */
const OUTLINE: readonly Pt[] = curve([
  { x: -500, y: -393 }, { x: -497, y: -404 }, { x: -487, y: -412 }, { x: -472, y: -416 }, { x: -458, y: -413 }, { x: -446, y: -404 },
  { x: -410, y: -386 }, { x: -360, y: -362 }, { x: -300, y: -334 }, { x: -240, y: -304 }, { x: -190, y: -284 }, { x: -140, y: -276 },
  { x: -80, y: -278 }, { x: -20, y: -272 }, { x: 40, y: -262 }, { x: 100, y: -252 }, { x: 170, y: -236 }, { x: 250, y: -210 },
  { x: 330, y: -183 }, { x: 410, y: -158 }, { x: 465, y: -142 }, { x: 500, y: -134 }, { x: 470, y: -131 }, { x: 410, y: -140 },
  { x: 330, y: -152 }, { x: 250, y: -168 }, { x: 175, y: -186 }, { x: 125, y: -192 }, { x: 80, y: -154 }, { x: 20, y: -126 },
  { x: -60, y: -120 }, { x: -125, y: -132 }, { x: -178, y: -160 }, { x: -220, y: -200 }, { x: -270, y: -244 }, { x: -335, y: -292 },
  { x: -400, y: -338 }, { x: -446, y: -368 }, { x: -470, y: -382 }, { x: -490, y: -385 }, { x: -500, y: -393 },
], 5);

/** A pillar leg: its outline from a few (x at the top, at the knee, at the ankle, at the pad) widths. */
function legOf(cx: number, top: number, w: readonly [number, number, number, number], lean = 0): Pt[] {
  const [wt, wk, wa, wp] = w;
  const y = (u: number): number => top * (1 - u);
  const front = curve([
    { x: cx - wt / 2, y: y(0) }, { x: cx - wk / 2 + lean * 0.5, y: y(0.55) }, { x: cx - wa / 2 + lean, y: y(0.9) }, { x: cx - wp / 2 + lean, y: 0 },
  ], 6);
  const back = curve([
    { x: cx + wp / 2 + lean, y: 0 }, { x: cx + wa / 2 + lean, y: y(0.9) }, { x: cx + wk / 2 + lean * 0.5, y: y(0.55) }, { x: cx + wt / 2, y: y(0) },
  ], 6);
  return [...front, ...back];
}

const NEAR_HIND = legOf(82, -215, [112, 76, 62, 84], -6);
const NEAR_FORE = legOf(-138, -190, [82, 64, 54, 72], 2);
const FAR_HIND = legOf(122, -200, [96, 68, 56, 76], 4);
const FAR_FORE = legOf(-100, -180, [72, 58, 50, 66], 6);

const SKIN = '#77654e';
const FAR_SKIN = '#54483a';
const LIGHT = '#e4d6b8';
const LIGHT_RGB = '232,218,186';
const SHADOW_RGB = '30,22,14';
const SHADE: Stops = [[0, `rgba(${LIGHT_RGB},0.36)`], [0.25, `rgba(${LIGHT_RGB},0.1)`], [0.55, `rgba(${SHADOW_RGB},0.06)`], [0.85, `rgba(${SHADOW_RGB},0.36)`], [1, `rgba(${SHADOW_RGB},0.46)`]];

const MOTTLE: readonly Blotch[] = (() => {
  const rng = createRng(3301);
  return Array.from({ length: 160 }, () => {
    const x = -470 + rng() * 940;
    const y = -400 + rng() * 280;
    return blotchOf(rng, x, y, 3 + rng() * 10, rng() < 0.5 ? '120,104,80' : '176,160,128', 0.25, false, 1.4);
  });
})();

/** The belly line the near legs come out from (their tops are hidden in the body's shading above it). */
const BELLY_Y = -140;

function paintLeg(pen: Pen, leg: readonly Pt[], colour: string, near: boolean, ink: number): void {
  const { ctx } = pen;
  washOf(pen, leg, colour, 0.94, 0);
  const xs = leg.map((p) => p.x);
  const x0 = Math.min(...xs);
  const x1 = Math.max(...xs);
  const top = Math.min(...leg.map((p) => p.y));
  pen.clipped(leg, () => {
    for (const b of MOTTLE.slice(0, 40)) paintBlotch(ctx, b, { x: x0 + ((b.x + 470) % (x1 - x0)), y: BELLY_Y + ((b.y + 400) / 280) * -BELLY_Y });
    // Above the belly line it takes the body's own light, so the thigh melts into the flank; below, the belly's shadow, then lit, darker at the pad.
    ctx.save();
    ctx.beginPath();
    ctx.rect(x0 - 5, top - 5, x1 - x0 + 10, BELLY_Y - top + 5);
    ctx.clip();
    shade(ctx, leg, -290, -120, SHADE);
    ctx.restore();
    ctx.save();
    ctx.beginPath();
    ctx.rect(x0 - 5, BELLY_Y, x1 - x0 + 10, -BELLY_Y + 5);
    ctx.clip();
    shade(ctx, leg, BELLY_Y, 0, [[0, `rgba(${SHADOW_RGB},0.46)`], [0.3, `rgba(${SHADOW_RGB},0.2)`], [0.55, `rgba(${SHADOW_RGB},0.04)`], [0.88, `rgba(${SHADOW_RGB},0.1)`], [1, `rgba(${SHADOW_RGB},0.32)`]]);
    ctx.restore();
    // Lit at the front, rounding into shadow at the back, only below the belly.
    ctx.save();
    ctx.beginPath();
    ctx.rect(x0 - 5, BELLY_Y, x1 - x0 + 10, -BELLY_Y + 5);
    ctx.clip();
    const g = ctx.createLinearGradient(x0, 0, x1, 0);
    g.addColorStop(0, `rgba(${LIGHT_RGB},${near ? 0.2 : 0.04})`);
    g.addColorStop(0.45, 'rgba(0,0,0,0)');
    g.addColorStop(1, `rgba(${SHADOW_RGB},0.38)`);
    ctx.fillStyle = g;
    ctx.fillRect(x0, BELLY_Y, x1 - x0, -BELLY_Y);
    ctx.restore();
    // Creases at the knee and the ankle, the wrinkled pad.
    for (const at of [0.48, 0.53, 0.58, 0.86, 0.9, 0.94]) {
      const y = top * (1 - at);
      const w = 0.5 + 0.5 * Math.sin(at * 40);
      pen.hair(curve([{ x: x0 + 4, y: y - 3 }, { x: (x0 + x1) / 2, y: y + 3 + w * 2 }, { x: x1 - 4, y: y - 2 }], 4), 1 * ink, INK, near ? 0.3 : 0.16);
    }
    pen.stipple(leg, 220, (_x, y) => (y > BELLY_Y ? 0.5 : 0.2 + 0.5 * clamp01((y + 280) / 160)), 0.9 * ink, INK);
  });
  // Inked only where the leg shows below the belly.
  const visible = (pts: readonly Pt[]): Pt[] => pts.filter((p) => p.y > BELLY_Y - 12);
  const half = Math.floor(leg.length / 2);
  pen.stroke(visible(leg.slice(0, half)), 2.6 * ink, INK, 1, false);
  pen.stroke(visible(leg.slice(half)), 2.6 * ink, INK, 1, false);
  pen.hair([{ x: x0 + 2, y: -1 }, { x: x1 - 2, y: -1 }], 2 * ink, INK, 0.7);
  if (!near) return;
  for (let k = 0; k < 3; k++) pen.dot(x0 + 7 + k * 10, -5, 3.4, '#2e261e', 0.85);
}

function paint(ctx: CanvasRenderingContext2D, seed: number, ink: number): void {
  const pen = new Pen(ctx, seed, 0.8);
  // Its shadow on the ground.
  const sh = ctx.createRadialGradient(-20, 0, 10, -20, 0, 260);
  sh.addColorStop(0, 'rgba(10,8,6,0.4)');
  sh.addColorStop(1, 'rgba(10,8,6,0)');
  ctx.save();
  ctx.scale(1, 0.04);
  ctx.fillStyle = sh;
  ctx.beginPath();
  ctx.arc(-20, 0, 260, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
  paintLeg(pen, FAR_HIND, FAR_SKIN, false, ink);
  paintLeg(pen, FAR_FORE, FAR_SKIN, false, ink);
  washOf(pen, OUTLINE, SKIN, 0.92, 3);
  pen.clipped(OUTLINE, () => {
    for (const b of MOTTLE) paintBlotch(ctx, b);
    shade(ctx, OUTLINE, -290, -120, SHADE);
    // The neck and tail lit along their tops, shaded beneath, by short strokes across them.
    shade(ctx, OUTLINE, -420, -300, [[0, `rgba(${LIGHT_RGB},0.25)`], [1, 'rgba(0,0,0,0)']]);
    // Skin folds: across the neck's root, down the flank behind the shoulder, along the belly.
    for (let k = 0; k < 7; k++) {
      const x = -250 + k * 16;
      pen.hair(curve([{ x: x - 18, y: -320 + k * 6 }, { x: x - 4, y: -270 + k * 4 }, { x: x + 6, y: -205 + k * 2 }], 5), 1 * ink, INK, 0.28);
    }
    for (let k = 0; k < 5; k++) {
      const x = -95 + k * 22;
      pen.hair(curve([{ x, y: -250 }, { x: x + 8, y: -190 }, { x: x + 2, y: -135 }], 6), 0.9 * ink, INK, 0.16);
    }
    for (let r = 1; r <= 4; r++) pen.hair(curve([{ x: -170, y: -150 - r * 6 }, { x: -60, y: -128 - r * 7 }, { x: 70, y: -162 - r * 6 }], 6), 1 * ink, INK, 0.3 - r * 0.05);
    for (let k = 0; k < 18; k++) {
      const x = 140 + k * 19;
      const top = -238 + (x - 140) * 0.29;
      pen.hair([{ x, y: top + 4 }, { x: x - 4, y: top + 22 - k * 0.6 }], 0.9 * ink, INK, 0.18);
    }
    pen.stipple(OUTLINE, 2200, (_x, y) => 0.2 + 0.5 * clamp01((y + 280) / 160), 0.9 * ink, INK);
    for (let k = 1; k <= 2; k++) pen.hair(OUTLINE.slice(6, 120).map((p) => ({ x: p.x, y: p.y + 4 + k * 5 })), (2.6 - k * 0.8) * ink, LIGHT, 0.3 - k * 0.1);
  });
  pen.stroke(OUTLINE, 3 * ink, INK, 1, true);
  paintLeg(pen, NEAR_HIND, SKIN, true, ink);
  paintLeg(pen, NEAR_FORE, SKIN, true, ink);
  // The thigh and the shoulder: muscle rounding into the body.
  pen.hair(curve([{ x: 30, y: -150 }, { x: 60, y: -232 }, { x: 140, y: -228 }], 6), 1.2 * ink, INK, 0.35);
  pen.hair(curve([{ x: -175, y: -150 }, { x: -150, y: -230 }, { x: -95, y: -238 }], 6), 1.2 * ink, INK, 0.3);
  // The head: a nostril bump high on the snout, the mouth line, a small eye with its catchlight.
  pen.hair(curve([{ x: -500, y: -392 }, { x: -485, y: -390 }, { x: -466, y: -393 }], 3), 1.2 * ink, INK, 0.8);
  pen.dot(-480, -409, 2.4, '#3a3128', 0.8);
  pen.dot(-463, -404, 3.2, '#140f0b', 1);
  pen.dot(-462, -405, 1.1, '#f2eee4', 0.9);
  pen.hair(curve([{ x: -470, y: -408 }, { x: -463, y: -411 }, { x: -456, y: -407 }], 3), 1 * ink, INK, 0.7);
}

const BOX = { x0: -510, x1: 510, y0: -425, y1: 8 } as const;
let sprite: HTMLCanvasElement | null = null;
const RES = 1.3;

function spriteNow(): HTMLCanvasElement {
  if (sprite) return sprite;
  const { canvas, ctx } = makeCanvas(Math.ceil((BOX.x1 - BOX.x0) * RES), Math.ceil((BOX.y1 - BOX.y0) * RES));
  ctx.scale(RES, RES);
  ctx.translate(-BOX.x0, -BOX.y0);
  paint(ctx, 4401, 1);
  sprite = canvas;
  return canvas;
}

/** Argentinosaurus side-on, facing left, placed by the middle of its length on the ground, `len` px nose to tail tip. */
export function drawArgentinosaurus(ctx: CanvasRenderingContext2D, x: number, ground: number, len: number, alpha = 1): void {
  if (alpha <= 0 || len < 4) return;
  const img = spriteNow();
  const k = len / L;
  paintFaded(ctx, alpha, (c) => {
    c.save();
    c.imageSmoothingEnabled = true;
    c.imageSmoothingQuality = 'high';
    c.translate(x, ground);
    c.scale(k, k);
    c.drawImage(img, BOX.x0, BOX.y0, BOX.x1 - BOX.x0, BOX.y1 - BOX.y0);
    c.restore();
  });
}
