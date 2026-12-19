import { granite } from '../../../src/art/chapters/savannaPlaceSolids';
import { paintSavannaGround } from '../../../src/art/chapters/savannaPlaceGround';
import { makeDraw, pt } from '../../../src/art/kit';
import { makeCanvas, releaseScratch } from '../../../src/art/pen';
import { BOARD, type LevelDef, type ZoneDef } from '../../../src/level/types';

/**
 * An African savanna edge, by the game's own painter (savannaPlaceGround.ts):
 * dry earth and straw grass with a few stands of tall grass, a few granite
 * boulders (savannaPlaceSolids.ts). One board, painted
 * once, laid on its side (the board's x runs down the video, its y across)
 * so the tall frame is all ground, and graded to dusk in render.ts.
 */

/** Screen px per board px, and canvas px per board px. */
const SCALE = 3.5;
const RES = 4;
/** The board's corner that lands on the screen's top left (board px). */
const ORIGIN = { x: 150, y: 120 } as const;
/** The board spot under a screen spot (the board lies on its side). */
const onBoard = (sx: number, sy: number): { x: number; y: number } => ({ x: ORIGIN.x + sy / SCALE, y: ORIGIN.y + sx / SCALE });
const grass = (sx: number, sy: number, r: number): ZoneDef => ({ kind: 'grass', look: 'tall-grass', shape: 'circle', ...onBoard(sx, sy), r: r / SCALE });
const ROCKS = [{ at: onBoard(260, 470), r: 20 }, { at: onBoard(740, 520), r: 16 }, { at: onBoard(560, 1090), r: 22 }, { at: onBoard(330, 1160), r: 14 }] as const;

const LEVEL: LevelDef = {
  id: 'promo-gulphedgehog', name: 'Savanna edge', snake: 'eggeater', start: { x: 480, y: 270 }, heading: 0, length: 120, target: 340, par: 30,
  prey: [],
  solids: ROCKS.map((k) => ({ kind: 'circle', look: 'rock', ...k.at, r: k.r })),
  zones: [grass(130, 1110, 150), grass(820, 1150, 150), grass(120, 420, 110), grass(830, 430, 110), grass(520, 1330, 150), grass(60, 130, 120), grass(960, 140, 100), grass(500, 1700, 150)],
};

export interface Savanna {
  readonly board: HTMLCanvasElement;
}

export function paintSavanna(): Savanna {
  const board = makeCanvas(Math.ceil(BOARD.w * RES), Math.ceil(BOARD.h * RES));
  board.ctx.scale(RES, RES);
  const d = makeDraw(board.ctx, 4417, 0, 0);
  paintSavannaGround(d, LEVEL);
  for (const k of ROCKS) granite(d, pt(k.at.x, k.at.y), k.r);
  releaseScratch();
  return { board: board.canvas };
}

/** The ground on screen: the board transposed (its x down the screen, its y across), so the shadows still fall down and right. */
export function drawSavanna(ctx: CanvasRenderingContext2D, s: Savanna): void {
  ctx.save();
  ctx.transform(0, SCALE / RES, SCALE / RES, 0, -ORIGIN.y * SCALE, -ORIGIN.x * SCALE);
  ctx.drawImage(s.board, 0, 0);
  ctx.restore();
}
