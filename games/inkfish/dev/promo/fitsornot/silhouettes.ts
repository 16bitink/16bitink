import { drawFish, FISH_TEX } from '../../../src/art/fishArt';
import { drawItem } from '../../../src/art/itemArt';
import { ITEM_SIZE } from '../../../src/art/itemArt';
import { ART_RES } from '../../../src/art/propArt';
import { paintUrchin, URCHIN_REACH } from '../fitsurchin/urchin';
import { labelled, silhouetteOf, type Silhouette } from './nextCard';

/** The next meals' silhouettes, cut from the game's own drawings of them. */

const RES = 3;

/** The urchin as episode 2 draws it (fitsurchin/urchin.ts): the ball of spines, no tube feet. */
export const urchinSilhouette = (): Silhouette => {
  const k = 6;
  const side = Math.ceil(2 * (URCHIN_REACH + 4) * k);
  return silhouetteOf(side, side, (ctx) => {
    ctx.translate(side / 2, side / 2);
    ctx.scale(k, k);
    paintUrchin(ctx, { spin: 0.3, squash: 1, sway: 0, t: 0 }, 7);
  });
};

/** Its white bands: the near-white, unsaturated pixels of the game's clownfish. */
const isBand = (r: number, g: number, b: number): boolean => Math.min(r, g, b) > 200 && Math.max(r, g, b) - Math.min(r, g, b) < 40;

/** The clownfish, its three white bands faintly lit so it reads as a clownfish, not any fish; named on the vote card. */
export const clownfishSilhouette = (): Silhouette =>
  labelled(silhouetteOf(FISH_TEX * RES, FISH_TEX * RES, (ctx) => {
    ctx.scale(RES, RES);
    drawFish(ctx, 'clownfish', 'light', 101);
  }, isBand), 'clownfish');

/** The game's rubber duck decoy (logic/decoy.ts), the item InkFish drops in the water. */
export const duckSilhouette = (): Silhouette => {
  const k = 4;
  const side = ITEM_SIZE * ART_RES * k;
  return labelled(silhouetteOf(side, side, (ctx) => {
    ctx.scale(k, k);
    drawItem(ctx, 'duck', 5);
  }), 'rubber duck');
};
