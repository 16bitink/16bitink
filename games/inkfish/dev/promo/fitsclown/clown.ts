import { drawFish, FISH_TEX, bodyProportions } from '../../../src/art/fishArt';
import { bezier, bottomAt, C, heightAt, topAt, xAt, type Anatomy, type Kit } from '../../../src/art/fish/kit';
import { ANATOMY } from '../../../src/art/fish/registry';
import { ellipse, INK, makeCanvas, Pen, type Pt } from '../../../src/art/pen';
import { BOIL_FRAMES } from '../../../src/art/textures';
import { frameSeed, type Sprite } from '../sprites';

/**
 * The clownfish: the game's species (same body, fins and three bands),
 * painted richer because here it fills half the frame: a full orange wash
 * darker on the back and golden under the belly, crisp white bands with ink
 * edges, a black trim on the fins, a real eye with a catchlight, a smirk.
 */

const ORANGE = '#f47a1c';
const RUST = '#c23f0e';
const GOLD = '#ffb84a';
const WHITE = '#fffdf6';
const BAND_SHADE = '#8fa3c4';
/** Its closed lid. */
export const CLOWN_LID = '#e8691a';
/** Bands as the game has them: from, to (0 nose .. 1 tail), forward bulge. */
const BANDS: readonly (readonly [number, number, number])[] = [[0.24, 0.335, 6], [0.5, 0.6, 9], [0.88, 0.95, 2]];

function shadeBody(k: Kit): void {
  const { ctx } = k.pen;
  const g = ctx.createLinearGradient(0, C - k.a.hh, 0, C + k.a.hh);
  g.addColorStop(0, RUST);
  g.addColorStop(0.28, ORANGE);
  g.addColorStop(0.62, '#fb9330');
  g.addColorStop(1, GOLD);
  k.pen.clipped(k.body, () => {
    ctx.globalAlpha = 0.97;
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, FISH_TEX, FISH_TEX);
  });
}

/** Rows of small scale arcs, fading out towards the belly. */
function scales(k: Kit): void {
  k.pen.clipped(k.body, () => {
    for (let r = -5; r <= 4; r++) {
      for (let i = 0; i < 17; i++) {
        const t = 0.3 + i * 0.04 + (r % 2 === 0 ? 0 : 0.02);
        const p = { x: k.x(t), y: C + r * 5 };
        k.pen.hair([{ x: p.x + 1, y: p.y - 2.2 }, { x: p.x - 1.6, y: p.y }, { x: p.x + 1, y: p.y + 2.2 }], 0.4, RUST, 0.5 - 0.05 * (r + 5));
      }
    }
    // The light along its back.
    k.pen.hair(Array.from({ length: 14 }, (_, i) => ({ x: k.x(0.1 + i * 0.05), y: topAt(k.a, 0.1 + i * 0.05) + 6 })), 1.6, '#ffd9a0', 0.5);
  });
}

function bands(k: Kit): void {
  k.pen.clipped(k.body, () => {
    for (const [t0, t1, bulge] of BANDS) {
      const edge = (t: number): Pt[] => bezier({ x: k.x(t), y: topAt(k.a, t) - 6 }, { x: k.x(t) + bulge, y: C }, { x: k.x(t), y: bottomAt(k.a, t) + 6 }, 12);
      const [front, back] = [edge(t0), edge(t1)];
      const shape = [...front, ...[...back].reverse()];
      k.pen.fill(shape, WHITE, 1);
      // A cool shade in the lower third, so the white is round, not a sticker.
      k.pen.clipped(shape, () => k.pen.hatch(shape, 1.9, 0.5, 0.45, { onlyBelow: C + k.a.hh * 0.35, alpha: 0.55, color: BAND_SHADE }));
      k.pen.stroke(front, 2, INK, 1, false);
      k.pen.stroke(back, 2, INK, 1, false);
    }
  });
}

/** A lopsided smirk, turned up into the cheek. */
function smirk(k: Kit): void {
  const nx = xAt(k.a, 0);
  const y = C + 6;
  k.pen.stroke(bezier({ x: nx - 1, y: y - 2 }, { x: nx - 8, y: y + 7 }, { x: nx - 17, y: y - 1 }, 10), 1.5, INK, 1, false);
  k.pen.stroke(bezier({ x: nx - 15, y: y - 4 }, { x: nx - 19, y: y - 2 }, { x: nx - 18, y: y + 3 }, 5), 1, INK, 0.9, false);
}

export const CLOWN: Anatomy = {
  ...ANATOMY.clownfish, wash: ORANGE, finWash: ORANGE, finAlpha: 0.92, mouth: 'none', dorsal2: { from: 0.48, to: 0.74, height: 0.5 }, anal: { from: 0.54, to: 0.72, height: 0.5 }, gills: 'none', eye: { t: 0.14, r: 9.5 },
  extras: (k) => {
    shadeBody(k);
    scales(k);
    bands(k);
  },
  face: smirk,
};

/** The eye over the game's: white, amber iris, a big pupil glancing back, a catchlight and a cocky brow. */
function paintEye(ctx: CanvasRenderingContext2D, seed: number): void {
  const pen = new Pen(ctx, seed, 0.25);
  const { r, t } = CLOWN.eye;
  const x = xAt(CLOWN, t);
  const y = C - heightAt(CLOWN, t) * 0.3;
  const rim = ellipse(x, y, r, r, 28);
  pen.fill(rim, WHITE, 1);
  pen.fill(ellipse(x - 0.8, y + 0.6, r * 0.72, r * 0.72, 24), '#c8791f', 1);
  pen.fill(ellipse(x - 0.8, y + 1.8, r * 0.55, r * 0.5, 24), '#f2b04a', 0.8);
  pen.fill(ellipse(x - 1, y + 0.4, r * 0.47, r * 0.47, 24), '#14110f', 1);
  pen.fill(ellipse(x + 1.8, y - 2.6, r * 0.2, r * 0.2, 12), '#ffffff', 1);
  pen.fill(ellipse(x - 3.4, y + 3, r * 0.1, r * 0.1, 10), '#ffffff', 0.85);
  pen.stroke([...rim, rim[0]!], 1.5, INK, 1, false);
  pen.stroke(bezier({ x: x - r * 1.05, y: y - r * 1.0 }, { x: x + r * 0.1, y: y - r * 1.75 }, { x: x + r * 1.15, y: y - r * 0.95 }, 10), 2.3, '#5a1d08', 1, false);
}

export function makeClown(res: number): Sprite {
  const side = FISH_TEX * res;
  const frames = Array.from({ length: BOIL_FRAMES }, (_, f) => {
    const { canvas, ctx } = makeCanvas(side, side);
    ctx.scale(res, res);
    drawFish(ctx, 'clownfish', 'light', frameSeed(f), undefined, CLOWN);
    paintEye(ctx, frameSeed(f));
    return canvas;
  });
  return { frames, bodyPx: bodyProportions('clownfish').hl * 2 * res, res };
}

/**
 * Its face head on, peeking over the tentacles: origin between the eyes,
 * `s` screen px per unit (the face ~100 wide). `blink` 0 open .. 1 shut;
 * `look` slides the pupils (-1 left .. 1 right).
 */
export function paintPeek(ctx: CanvasRenderingContext2D, seed: number, blink: number, look: number): void {
  const pen = new Pen(ctx, seed, 0.35);
  const head = Array.from({ length: 40 }, (_, i) => {
    const a = (i / 40) * Math.PI * 2;
    return { x: Math.cos(a) * 54, y: 34 + Math.sin(a) * (Math.sin(a) < 0 ? 62 : 70) };
  });
  // The dorsal fin rising behind.
  const fin = [{ x: -13, y: -20 }, { x: -9, y: -46 }, { x: -3, y: -40 }, { x: 0, y: -54 }, { x: 4, y: -41 }, { x: 10, y: -46 }, { x: 13, y: -20 }];
  pen.fill(fin, ORANGE, 1);
  pen.stroke(fin, 1.8, INK, 1, false);
  pen.fill(head, ORANGE, 1);
  pen.clipped(head, () => {
    pen.fill(ellipse(0, -30, 44, 22, 24), RUST, 0.5);
    pen.fill(ellipse(0, 62, 34, 34, 24), GOLD, 0.6);
    for (const s of [-1, 1]) {
      const cheek = [...bezier({ x: s * 31, y: -34 }, { x: s * 50, y: 20 }, { x: s * 36, y: 110 }, 12), { x: s * 70, y: 110 }, { x: s * 70, y: -34 }];
      pen.fill(cheek, WHITE, 1);
      pen.stroke(bezier({ x: s * 31, y: -34 }, { x: s * 50, y: 20 }, { x: s * 36, y: 110 }, 12), 2.4, INK, 1, false);
    }
    for (let i = 0; i < 7; i++) pen.hair([{ x: -14 + i * 4.6, y: -22 + Math.abs(i - 3) }, { x: -12 + i * 4, y: -12 }], 0.6, RUST, 0.7);
  });
  pen.stroke([...head, head[0]!], 2.4, INK, 1, false);
  for (const s of [-1, 1]) peekEye(pen, s * 25, blink, look);
  pen.stroke(bezier({ x: -11, y: 36 }, { x: 2, y: 46 }, { x: 14, y: 33 }, 10), 1.8, INK, 1, false);
}

function peekEye(pen: Pen, x: number, blink: number, look: number): void {
  const r = 17;
  const rim = ellipse(x, 0, r, r, 28);
  pen.fill(rim, WHITE, 1);
  pen.clipped(rim, () => {
    pen.fill(ellipse(x + look * 5, 1, 11, 11, 24), '#c8791f', 1);
    pen.fill(ellipse(x + look * 6, 1, 7.4, 7.4, 24), '#14110f', 1);
    pen.fill(ellipse(x + look * 6 + 3, -3, 2.9, 2.9, 14), '#ffffff', 1);
    if (blink > 0) pen.fill([{ x: x - r, y: -r }, { x: x + r, y: -r }, { x: x + r, y: -r + 2 * r * blink }, { x: x - r, y: -r + 2 * r * blink }], ORANGE, 1);
  });
  pen.stroke([...rim, rim[0]!], 2, INK, 1, false);
}
