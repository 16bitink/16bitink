import { drawYou } from '../everysize/hud';
import { drawOrcaHead, prepareHead } from '../orcastomach/art/orcaHead';
import { drawStingray } from '../sharksize/art/stingray';
import { drawYouFigure } from '../sharksize/art/you';
import { arrow, caption, divider, FULL, sticker, water, YELLOW } from '../thumbnailKit';
import { animals, prepareAnimals } from './art/roster';

/**
 * The thumbnails for the twelfth long-form video, "Everything an Orca
 * Hunts… Size Comparison" (script.md's Packaging: Test & Compare takes all
 * three). Captions in the cartoon face, white or yellow with a fat black
 * outline, X not ×, 0–3 words. The orca's ink stays light and its white
 * patches clean (heavy hatching reads as a net at 168 px); no blood.
 * - mouth: an orca head-on, lunging up at us, jaws wide and warm pink-red
 *          inside, cropped by the top and right edges, a silver herring ball
 *          bursting round it; a small harbour seal with a big shiny eye on a
 *          bit of ice, lower left, looking up at it; "EVERYTHING";
 * - ends:  a split on a hard red divider: one small herring with a big eye on
 *          bright blue, "1 FT"; a blue whale's huge head and eye on deep blue
 *          ringed by orcas, "72 FT"; the fat yellow arrow between;
 * - never: an orca side-on at eye level, warm-lit, a stingray held across its
 *          jaws like a gift, toward a tiny YOU under the yellow arrow; "NEVER?".
 */
export const ORCAHUNT_THUMBNAILS = ['mouth', 'ends', 'never'] as const;
/** The ~4.5-minute cut's (cut5/): mouth's picture, captioned with its hook "ALL BUT ONE". */
export const ORCAHUNT_CUT_THUMBNAILS = ['allbutone'] as const;
export type OrcahuntThumbnail = (typeof ORCAHUNT_THUMBNAILS)[number] | (typeof ORCAHUNT_CUT_THUMBNAILS)[number];

const W = 1280;
const H = 720;

// ---------------------------------------------------------------- the painted PNGs, drawn directly

interface Png {
  readonly img: HTMLImageElement;
  /** The eye, in the PNG's px (facing right). */
  readonly eye: { readonly x: number; readonly y: number };
}

const PNG_URLS = import.meta.glob('./art/cut/*.png', { eager: true, query: '?url', import: 'default' }) as Record<string, string>;
const EYES = { herring: { x: 490, y: 105 }, harbourSeal: { x: 556, y: 46 } } as const;
type PngId = keyof typeof EYES;
const pngs: Partial<Record<PngId, Png>> = {};

async function loadPngs(): Promise<void> {
  await Promise.all((Object.keys(EYES) as PngId[]).map(async (id) => {
    if (pngs[id]) return;
    const url = PNG_URLS[`./art/cut/${id}.png`];
    if (!url) throw new Error(`orcahunt thumbnails: art/cut/${id}.png is missing`);
    const img = new Image();
    img.src = url;
    await img.decode();
    pngs[id] = { img, eye: EYES[id] };
  }));
}

interface Place {
  /** The PNG's middle on screen. */
  readonly x: number;
  readonly y: number;
  /** Px across. */
  readonly width: number;
  readonly angle?: number;
  /** -1 mirrors it to face left. */
  readonly face?: 1 | -1;
  /** The eye's radius over `width`: 0 keeps the painted eye. */
  readonly eye?: number;
}

/** A painted PNG at a place, with an optional big shiny cartoon eye over the painted one. */
function drawPng(ctx: CanvasRenderingContext2D, id: PngId, p: Place): void {
  const { img, eye } = pngs[id]!;
  const k = p.width / img.naturalWidth;
  ctx.save();
  ctx.translate(p.x, p.y);
  ctx.rotate(p.angle ?? 0);
  ctx.scale((p.face ?? 1) * k, k);
  ctx.translate(-img.naturalWidth / 2, -img.naturalHeight / 2);
  ctx.drawImage(img, 0, 0);
  if (p.eye) bigEye(ctx, eye.x, eye.y, (p.eye * p.width) / k);
  ctx.restore();
}

/** A big glossy eye: a white ring, a dark iris, two catchlights. */
function bigEye(ctx: CanvasRenderingContext2D, x: number, y: number, r: number): void {
  ctx.save();
  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  ctx.arc(x, y, r * 1.25, 0, Math.PI * 2);
  ctx.fill();
  ctx.lineWidth = r * 0.22;
  ctx.strokeStyle = '#111014';
  ctx.stroke();
  ctx.fillStyle = '#16130f';
  ctx.beginPath();
  ctx.arc(x + r * 0.12, y - r * 0.05, r * 0.95, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  ctx.arc(x + r * 0.42, y - r * 0.38, r * 0.34, 0, Math.PI * 2);
  ctx.arc(x - r * 0.2, y + r * 0.35, r * 0.14, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

/** Rewrites the pixels of `c` that `pick` accepts with what `paint` returns (r, g, b), alpha kept. */
function recolor(
  c: CanvasRenderingContext2D, pick: (r: number, g: number, b: number) => boolean, paint: (r: number, g: number, b: number) => readonly [number, number, number],
): void {
  const image = c.getImageData(0, 0, c.canvas.width, c.canvas.height);
  const px = image.data;
  for (let i = 0; i < px.length; i += 4) {
    if (px[i + 3]! < 10 || !pick(px[i]!, px[i + 1]!, px[i + 2]!)) continue;
    const [r, g, b] = paint(px[i]!, px[i + 1]!, px[i + 2]!);
    px[i] = r;
    px[i + 1] = g;
    px[i + 2] = b;
  }
  c.putImageData(image, 0, 0);
}

/** The mouth's pale pink lining and tongue pushed to a warm pink-red (teeth, white patches and the black untouched). */
function warmMouth(c: CanvasRenderingContext2D): void {
  recolor(c, (r, g, b) => r > 150 && r - g > 22 && r - b > 10, (r, g, b) => {
    const light = r / 255;
    return [Math.min(255, 255 * (0.55 + 0.45 * light)), g * 0.42, b * 0.52];
  });
}

/** A small seeded rng, so the herring ball lands the same every render. */
function rng(seed: number): () => number {
  let s = seed >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 2 ** 32;
  };
}

// ---------------------------------------------------------------- mouth · EVERYTHING

/** Jaws at 0.78, not 1: wider and the upper lip hides the white eye patches, the one mark that says "orca" at 168 px. */
const HEAD = { x: 850, y: 420, size: 960, tilt: -0.13, jaw: 0.78, lid: 0 } as const;

/** Herring bursting out round the head: radial, small, silver, along its left edge and in front of it. */
function herringBall(ctx: CanvasRenderingContext2D, front: boolean): void {
  const r = rng(front ? 11 : 5);
  const n = front ? 12 : 40;
  for (let i = 0; i < n; i++) {
    const a = Math.PI * (0.55 + r() * 1.05);
    const d = front ? 400 + r() * 120 : 470 + r() * 330;
    const x = HEAD.x + Math.cos(a) * d * 1.08;
    const y = HEAD.y + Math.sin(a) * d * 0.95;
    if (x < 40 || y > 690 || y < 30) continue;
    if (x < 470 && y > 470) continue; // keep the seal's corner clear
    if (x < 640 && y < 170) continue; // and the caption's
    if (front && y < 190) continue; // and the white eye patches
    const out = a + (r() - 0.5) * 0.7;
    const face = Math.cos(out) >= 0 ? 1 : -1;
    drawPng(ctx, 'herring', { x, y, width: 90 + r() * 55, angle: face === 1 ? out : out - Math.PI, face });
  }
}

function drawMouth(ctx: CanvasRenderingContext2D, label = 'EVERYTHING'): void {
  water(ctx, FULL, { x: 200, y: 0 });
  herringBall(ctx, false);
  sticker(ctx, (c) => {
    drawOrcaHead(c, HEAD);
    warmMouth(c);
  }, { outline: 7 });
  herringBall(ctx, true);
  // The seal on its bit of ice, lower left, looking up at the jaws.
  const floe = { x: 200, y: 640 };
  sticker(ctx, (c) => {
    const top = [[-185, -6], [-120, -30], [40, -38], [180, -16], [150, 10], [-160, 14]] as const;
    c.fillStyle = '#8fd0ec';
    c.beginPath();
    c.moveTo(floe.x - 185, floe.y - 6);
    c.lineTo(floe.x - 160, floe.y + 56);
    c.lineTo(floe.x + 150, floe.y + 60);
    c.lineTo(floe.x + 180, floe.y - 16);
    c.closePath();
    c.fill();
    c.fillStyle = '#f4fcff';
    c.beginPath();
    top.forEach(([dx, dy], i) => (i ? c.lineTo(floe.x + dx, floe.y + dy) : c.moveTo(floe.x + dx, floe.y + dy)));
    c.closePath();
    c.fill();
    drawPng(c, 'harbourSeal', { x: floe.x - 5, y: floe.y - 70, width: 320, angle: -0.38, eye: 0.03 });
  }, { outline: 5 });
  caption(ctx, label, 320, 96, 128, 610, '#ffffff', 'cartoon');
}

// ---------------------------------------------------------------- ends · 1 FT → 72 FT

const SPLIT = 500;
/** The blue whale: snout tip, length, tilt; its painted eye sits this far back (and down) from the snout, over the length (found on the render). */
const WHALE = { x: SPLIT + 70, y: 420, length: 2700, tilt: 0.04 } as const;
const WHALE_EYE_AT = { along: 0.2174, below: 0.0117 } as const;

function ringOrca(ctx: CanvasRenderingContext2D, x: number, y: number, len: number, face: 1 | -1, tilt: number): void {
  animals().orca.draw(ctx, { x, y, length: len, t: 0.3, face, tilt, gulp: 0.2 });
}

function drawEnds(ctx: CanvasRenderingContext2D): void {
  // Left: one herring, big-eyed, on bright blue.
  water(ctx, { x: 0, y: 0, width: SPLIT, height: H }, { x: 220, y: 120 });
  sticker(ctx, (c) => drawPng(c, 'herring', { x: 250, y: 420, width: 300, angle: -0.05, eye: 0.035 }), {
    outline: 6, clip: { x: 0, y: 0, width: SPLIT, height: H },
  });
  // Right: deep blue, the blue whale's head, orcas round it.
  ctx.save();
  ctx.beginPath();
  ctx.rect(SPLIT, 0, W - SPLIT, H);
  ctx.clip();
  const deep = ctx.createLinearGradient(0, 0, 0, H);
  deep.addColorStop(0, '#1670c4');
  deep.addColorStop(1, '#062a63');
  ctx.fillStyle = deep;
  ctx.fillRect(SPLIT, 0, W - SPLIT, H);
  const glow = ctx.createRadialGradient(900, 120, 0, 900, 120, 520);
  glow.addColorStop(0, 'rgba(150,230,255,0.45)');
  glow.addColorStop(1, 'rgba(150,230,255,0)');
  ctx.fillStyle = glow;
  ctx.fillRect(SPLIT, 0, W - SPLIT, H);
  sticker(ctx, (c) => {
    ringOrca(c, 610, 270, 215, -1, 0.25);
    ringOrca(c, 1130, 285, 200, 1, -0.2);
    ringOrca(c, 800, 650, 205, 1, -0.15);
    ringOrca(c, 895, 665, 190, -1, 0.12);
  }, { outline: 4 });
  sticker(ctx, (c) => animals().blue.draw(c, { x: WHALE.x, y: WHALE.y, length: WHALE.length, t: 0.2, gulp: 0, tilt: WHALE.tilt }), { outline: 6 });
  // Its eye, made big enough to meet at 168 px (the painted one is a dot).
  bigEye(ctx, WHALE.x + WHALE_EYE_AT.along * WHALE.length, WHALE.y + WHALE_EYE_AT.below * WHALE.length, 15);
  ctx.restore();
  divider(ctx, SPLIT);
  caption(ctx, '1 FT', 250, 150, 150, 380, '#ffffff', 'cartoon');
  arrow(ctx, SPLIT, 150, 150);
  caption(ctx, '72 FT', 870, 150, 160, 560, YELLOW, 'cartoon');
}

// ---------------------------------------------------------------- never · NEVER?

/** The ray's place against the orca's snout tip, its length and turn (found on the render). */
const RAY = { dx: -95, dy: 120, len: 340, turn: Math.PI / 2, open: 2.4 } as const;

function drawNever(ctx: CanvasRenderingContext2D): void {
  water(ctx, FULL, { x: 820, y: 120 });
  // A warm light on the orca's face.
  ctx.save();
  const warm = ctx.createRadialGradient(760, 360, 20, 760, 360, 520);
  warm.addColorStop(0, 'rgba(255,214,140,0.55)');
  warm.addColorStop(1, 'rgba(255,200,120,0)');
  ctx.fillStyle = warm;
  ctx.fillRect(0, 0, W, H);
  ctx.restore();
  const snout = { x: 560, y: 400 };
  sticker(ctx, (c) => {
    // The ray held across the jaws, its disc face-on and upright, the tail hanging: a gift, not a meal.
    c.save();
    c.translate(snout.x + RAY.dx, snout.y + RAY.dy);
    c.rotate(RAY.turn);
    // The art sees the disc from the side, squashed to 0.3: opened back out so the diamond reads at 168 px.
    c.scale(1, RAY.open);
    drawStingray(c, 0, 0, RAY.len, -1, 0.3);
    c.restore();
    // The orca over it, so the snout tip overlaps the disc's edge: held, not hidden behind.
    animals().orca.draw(c, { x: snout.x, y: snout.y, length: 1500, t: 0.3, gulp: 0.3, tilt: 0.06 });
  }, { outline: 7, tint: '#fff0dc' });
  // Tiny you, lower left, under the fat arrow, with a warm glow so it reads.
  const feet = { x: 200, y: 650 };
  ctx.save();
  const glow = ctx.createRadialGradient(feet.x, feet.y - 50, 10, feet.x, feet.y - 50, 160);
  glow.addColorStop(0, 'rgba(255,226,80,0.7)');
  glow.addColorStop(1, 'rgba(255,210,31,0)');
  ctx.fillStyle = glow;
  ctx.fillRect(0, 400, 420, 320);
  ctx.restore();
  sticker(ctx, (c) => drawYouFigure(c, feet.x, feet.y, 100, 0), { outline: 4 });
  drawYou(ctx, feet.x, feet.y - 115, 0, 1, 0.8, '400 46px "Luckiest Guy"');
  caption(ctx, 'NEVER?', 290, 110, 160, 500, YELLOW, 'cartoon');
}

export async function drawOrcahuntThumbnail(ctx: CanvasRenderingContext2D, id: OrcahuntThumbnail): Promise<void> {
  await prepareAnimals();
  await loadPngs();
  prepareHead();
  ctx.save();
  if (id === 'mouth') drawMouth(ctx);
  else if (id === 'allbutone') drawMouth(ctx, 'ALL BUT ONE');
  else if (id === 'ends') drawEnds(ctx);
  else drawNever(ctx);
  ctx.restore();
}
