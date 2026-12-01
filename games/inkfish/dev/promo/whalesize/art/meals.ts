import type { FishShape } from '../../../../src/art/fishArt';
import { BOIL_FPS, BOIL_FRAMES } from '../../../../src/art/textures';
import { drawAnimal, plankton } from '../../foodchain/cast';
import { drawCapeFurSeal, prepareSeal } from '../../seal/art/capeFurSeal';
import { drawSquid } from '../../sharksize/art/squid';
import { makeSprite, type Sprite } from '../../sprites';
import { drawSwimmer } from '../../swimmer';
import { drawAmphipod, drawCapelin, drawHalibut, drawSalmon } from './mealsPainted';

/**
 * The meals each whale gulps, at their real size, placed by the body's
 * centre, `len` px long, facing `facing`. Reused: the game's own fish
 * (sardine for herring, mackerel, mullet for the dolphin's fish, anchovy
 * for the vaquita's small fish, cod), foodchain's krill and copepods,
 * sharksize's squid (the giant squid too, scaled), the seal short's Cape
 * fur seal (the orca's menu icon only). Painted for this video
 * (mealsPainted.ts): salmon, halibut, capelin, amphipods. The swarms (krill, copepods,
 * amphipods) are clouds `len` across: glitter plus a few drawn big enough
 * to read. No gore: meals vanish whole.
 */

export type MealId =
  | 'smallFish' | 'herring' | 'mackerel' | 'fish' | 'salmon' | 'cod' | 'halibut' | 'squid' | 'giantSquid' | 'capelin' | 'seal'
  | 'krill' | 'copepods' | 'amphipods';

export const SWARMS: readonly MealId[] = ['krill', 'copepods', 'amphipods'];

/** Which meals are still placeholders (the kit and MISSING.md). */
export const MISSING_MEALS: readonly MealId[] = [];

const boilOf = (t: number): number => ((Math.floor(t * BOIL_FPS) % BOIL_FRAMES) + BOIL_FRAMES) % BOIL_FRAMES;

const GAME: Partial<Record<MealId, readonly [FishShape, number]>> = {
  smallFish: ['anchovy', 8], herring: ['sardine', 8], mackerel: ['mackerel', 8], fish: ['mullet', 8], cod: ['cod', 8],
};
const sprites = new Map<MealId, Sprite>();

function spriteOf(id: MealId): Sprite {
  let s = sprites.get(id);
  if (!s) {
    const [shape, res] = GAME[id]!;
    s = makeSprite(shape, res);
    sprites.set(id, s);
  }
  return s;
}

export async function prepareMeals(): Promise<void> {
  await plankton.prepare();
  prepareSeal();
  for (const id of Object.keys(GAME) as MealId[]) spriteOf(id);
}

type Painted = (ctx: CanvasRenderingContext2D, x: number, y: number, len: number, facing: 1 | -1, t: number) => void;

const PAINTED: Partial<Record<MealId, Painted>> = { salmon: drawSalmon, halibut: drawHalibut, capelin: drawCapelin, amphipods: drawAmphipod };

/** A cloud `len` across: glitter, plus a handful drawn at `each` px so the kind reads. */
function drawSwarm(ctx: CanvasRenderingContext2D, id: MealId, x: number, y: number, len: number, t: number, each: number): void {
  ctx.save();
  for (let i = 0; i < 70; i++) {
    const a = i * 2.39996 + t * 0.4;
    const r = (len / 2) * Math.sqrt((i + 0.5) / 70);
    ctx.globalAlpha = 0.45 + 0.4 * Math.sin(t * 5 + i);
    ctx.fillStyle = id === 'krill' ? '#f2a08a' : id === 'amphipods' ? '#e9c7a2' : '#f6f0c8';
    ctx.beginPath();
    ctx.arc(x + Math.cos(a) * r, y + Math.sin(a) * r * 0.6, 1.4 + (i % 3), 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
  if (each < 6) return;
  for (let i = 0; i < 5; i++) {
    const a = i * 1.257 + t * 0.6;
    const px = x + Math.cos(a) * len * 0.28;
    const py = y + Math.sin(a) * len * 0.16;
    if (id === 'krill') drawAnimal(ctx, 'krill', { x: px, y: py, length: each, facing: i % 2 ? 1 : -1, beat: t * 9, effort: 0.6 }, t, { kick: 0.5 + 0.5 * Math.sin(t * 7 + i) });
    else if (id === 'copepods') drawAnimal(ctx, 'copepod', { x: px, y: py, length: each, facing: i % 2 ? 1 : -1, beat: t * 9, effort: 0.6 }, t, { kick: 0.5 + 0.5 * Math.sin(t * 8 + i) });
    else drawAmphipod(ctx, px, py, each, i % 2 ? 1 : -1, t + i);
  }
}

/** Draws meal `id`, its body centre at (x, y), `len` px long (a swarm: `len` across). */
export function drawMeal(ctx: CanvasRenderingContext2D, id: MealId, x: number, y: number, len: number, facing: 1 | -1, t: number): void {
  if (len < 1.5) return;
  const beat = t * 9;
  const game = GAME[id];
  const painted = PAINTED[id];
  if (game) drawSwimmer(ctx, spriteOf(id), { j: 0, shape: game[0], age: 0, x, y, length: len, facing, tilt: 0, beat, effort: 0.6 }, boilOf(t));
  else if (SWARMS.includes(id)) drawSwarm(ctx, id, x, y, len, t, Math.min(90, len * 0.18));
  else if (painted) painted(ctx, x, y, len, facing, t);
  else if (id === 'squid' || id === 'giantSquid') drawSquid(ctx, x, y, len, facing, t);
  else if (id === 'seal') drawCapeFurSeal(ctx, { x, y, len, rot: 0, face: facing, beat }, { mood: 'nervous', gape: 0 }, boilOf(t));
}
