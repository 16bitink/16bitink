import { createRng } from '../../../src/logic/rng';
import { BOARD, type LevelDef } from '../../../src/level/types';
import { crownShadow, paintCrown, type CrownLook } from '../../../src/art/chapters/rainforestPlaceCrown';
import { paintFloor } from '../../../src/art/chapters/rainforestPlaceFloor';
import { BARK, BARK_DARK, BARK_LIT, CROWN_LEAF, FERN, FERN_DEEP } from '../../../src/art/chapters/rainforestPlaceKit';
import { edge, makeDraw, pt, skin } from '../../../src/art/kit';
import { INK } from '../../../src/art/palette';
import { makeCanvas, releaseScratch } from '../../../src/art/pen';
import { VIDEO } from '../short';

/**
 * The Rainforest's own canopy and floor (src/art/chapters/rainforestPlace*),
 * painted once for the video: a strip of crowns seen from above that the
 * camera slides along, the forest floor far below it, and the limb the snake
 * leaps from. World coordinates are video px (the strip is WORLD_W wide and
 * VIDEO.height tall; the game's art units are 2 px each).
 */
export const WORLD_W = 3240;
/** Canvas px per world px (the zoom into the canopy never passes ~1.5). */
export const RES = 1.25;
const ART = 2;

export interface Crown {
  readonly x: number;
  readonly y: number;
  readonly r: number;
  readonly look: CrownLook;
}

/** Crown A and B of the measuring shot, 680 px (10 m) apart, and the gap the camera dives into. */
export const TREE_A: Crown = { x: 2000, y: 790, r: 235, look: 'tall' };
export const TREE_B: Crown = { x: 2680, y: 790, r: 235, look: 'tall' };
export const DIVE_GAP = { x: 2700, y: 1150, r: 190 } as const;
/** The limb the snake leaps from: the world point its tail is on at frame 1, and where the limb starts. */
export const BRANCH = { root: { x: -20, y: 1190 }, tip: { x: 240, y: 1120 } } as const;

const FIXED: readonly Crown[] = [
  { x: -150, y: 1080, r: 330, look: 'tall' },
  { x: 330, y: 1740, r: 270, look: 'fig' },
  { x: -80, y: 330, r: 300, look: 'crown' },
  { x: 520, y: 190, r: 250, look: 'crown' },
  { x: 1060, y: 300, r: 270, look: 'fig' },
  { x: 960, y: 1380, r: 250, look: 'crown' },
  { x: 1020, y: 1800, r: 220, look: 'crown' },
  TREE_A,
  TREE_B,
];
/** Places crowns are kept clear of, besides the fixed ones: the gap behind the snake at frame 1 and the dive's gap. */
const KEEP_CLEAR: readonly { x: number; y: number; r: number }[] = [{ x: 640, y: 780, r: 170 }, DIVE_GAP];

const LOOKS: readonly CrownLook[] = ['crown', 'crown', 'fig', 'crown', 'tall'];
const ORDER: Record<CrownLook, number> = { crown: 0, fig: 1, tall: 2 };

/** Every crown of the strip: the fixed ones, then a spread of others filling the rest with room for dark gaps. */
export function crowns(): Crown[] {
  const rng = createRng(5051);
  const out = [...FIXED];
  const apart = (c: Crown): boolean =>
    out.every((o) => Math.hypot(o.x - c.x, o.y - c.y) > (o.r + c.r) * 0.82) &&
    KEEP_CLEAR.every((k) => Math.hypot(k.x - c.x, k.y - c.y) > k.r + c.r * 0.9);
  for (let tries = 0; tries < 400; tries++) {
    const c: Crown = { x: 1150 + rng() * (WORLD_W - 1150), y: 80 + rng() * 1760, r: 190 + rng() * 90, look: LOOKS[Math.floor(rng() * LOOKS.length)]! };
    if (apart(c)) out.push(c);
  }
  return out.sort((a, b) => ORDER[a.look] - ORDER[b.look]);
}

const level = (id: string): LevelDef => ({ id }) as unknown as LevelDef;

/** One floor tile (the game's, 960 × 540 art units) turned upright: 1080 × 1920 video px at `res` canvas px per px. */
function floorTile(id: string, res: number): HTMLCanvasElement {
  const tile = makeCanvas(Math.ceil(BOARD.w * ART), Math.ceil(BOARD.h * ART));
  tile.ctx.scale(ART, ART);
  paintFloor(makeDraw(tile.ctx, 7, 0, 0), level(id));
  const out = makeCanvas(Math.ceil(VIDEO.width * res), Math.ceil(VIDEO.height * res));
  out.ctx.translate(VIDEO.width * res, 0);
  out.ctx.rotate(Math.PI / 2);
  out.ctx.scale(res, res);
  out.ctx.drawImage(tile.canvas, 0, 0);
  releaseScratch();
  return out.canvas;
}

/** The forest floor on its own, for the shot that looks down at it. */
export function bakeFloor(res = 1.5): HTMLCanvasElement {
  return floorTile('rainforest-6', res);
}

/** The canopy strip: floor far below, every crown's shadow, then the crowns, the emergents last. */
export function bakeCanopy(): HTMLCanvasElement {
  const { canvas, ctx } = makeCanvas(Math.ceil(WORLD_W * RES), Math.ceil(VIDEO.height * RES));
  for (let i = 0; i * VIDEO.width < WORLD_W; i++) {
    ctx.drawImage(floorTile(`rainforest-${3 + i}`, RES), i * VIDEO.width * RES, 0);
  }
  ctx.save();
  ctx.scale(RES * ART, RES * ART);
  const d = makeDraw(ctx, 21, 0, 0, INK);
  const all = crowns();
  for (const c of all) crownShadow(d, pt(c.x / ART, c.y / ART), c.r / ART, c.look);
  for (const c of all) paintCrown(d, pt(c.x / ART, c.y / ART), c.r / ART, c.look);
  ctx.restore();
  releaseScratch();
  return canvas;
}

/** The limb: bark thick at the crown, thinning to a fork at its tip, a few leaves on it. Drawn in world px on its own canvas. */
export interface Limb {
  readonly canvas: HTMLCanvasElement;
  /** World px of the canvas' top-left corner. */
  readonly x: number;
  readonly y: number;
}

export function bakeLimb(): Limb {
  const pad = 120;
  const x0 = BRANCH.root.x - pad;
  const y0 = BRANCH.tip.y - 260;
  const w = BRANCH.tip.x - BRANCH.root.x + pad * 2;
  const h = 620;
  const res = 1.5;
  const { canvas, ctx } = makeCanvas(Math.ceil(w * res), Math.ceil(h * res));
  ctx.scale(res, res);
  ctx.translate(-x0, -y0);
  const d = makeDraw(ctx, 33, 0, 0, INK);
  const rng = createRng(909);
  const spine = Array.from({ length: 24 }, (_, i) => {
    const u = i / 23;
    return pt(
      BRANCH.root.x + (BRANCH.tip.x - BRANCH.root.x) * u,
      BRANCH.root.y + (BRANCH.tip.y - BRANCH.root.y) * u - Math.sin(u * Math.PI) * 30 + Math.sin(u * 9) * 5,
    );
  });
  const width = (u: number): number => 104 - 62 * u;
  const top = spine.map((p, i) => pt(p.x, p.y - width(i / 23) / 2));
  const bot = spine.map((p, i) => pt(p.x, p.y + width(i / 23) / 2));
  const shape = [...top, ...[...bot].reverse()];
  const shadow = shape.map((p) => pt(p.x + 70, p.y + 110));
  d.pen.fill(shadow, '#0b1712', 0.34);
  skin(d, shape, BARK, 0.9);
  d.pen.crescent(shape, pt(-3, -4), () => d.pen.fill(shape, BARK_DARK, 0.5));
  d.pen.hair(top.map((p) => pt(p.x, p.y + 9)), 1.4, BARK_LIT, 0.8);
  edge(d, shape, 2.4);
  const tip = spine[spine.length - 1]!;
  for (const [da, len] of [[-0.55, 70], [0.35, 52]] as const) {
    const twig = [tip, pt(tip.x + Math.cos(da) * len * 0.5, tip.y + Math.sin(da) * len * 0.5 - 4), pt(tip.x + Math.cos(da) * len, tip.y + Math.sin(da) * len)];
    d.pen.hair(twig, 4, BARK_DARK, 1);
    d.pen.hair(twig, 1.6, BARK_LIT, 0.8);
  }
  for (let i = 0; i < 9; i++) {
    const at = spine[6 + Math.floor(rng() * 17)]!;
    const a = rng() * Math.PI * 2;
    const leaf = Array.from({ length: 14 }, (_, k) => {
      const q = (k / 14) * Math.PI * 2;
      return pt(at.x + 20 * Math.cos(a) + Math.cos(q) * 20 * Math.cos(a) - Math.sin(q) * 8 * Math.sin(a), at.y + 20 * Math.sin(a) + Math.cos(q) * 20 * Math.sin(a) + Math.sin(q) * 8 * Math.cos(a));
    });
    d.pen.fill(leaf, i % 3 === 0 ? FERN : CROWN_LEAF.lit, 0.95);
    d.pen.hair([...leaf, leaf[0]!], 1, FERN_DEEP, 0.8);
  }
  releaseScratch();
  return { canvas, x: x0, y: y0 };
}
