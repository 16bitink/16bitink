import { FRAME, GROUND } from '../../../src/art/frame';
import { contact } from '../../../src/art/kit';
import { bakeSprite, crabSprite, drawSprite, shellSprite, type Sprite } from '../sprites';
import { BLUE_CAP, CAP_COLOURS, type CapColours, drawTrash, drawTrashLip, TRASH_MOUTH, type TrashKind, type TrashMouth } from './art/trash';
import type { CrabPlace, HomeId } from './story';

/**
 * The game's own hermit crab (crabArt.ts, the player's orange) and what it
 * lives in, baked at two sizes: big for the hero in its blue cap, small for
 * the crowd and the photos. The trash homes share the game's shell frame.
 * A trash home also has its opening and a lip: the crab is drawn tucked
 * into the opening (its back half hidden inside) and the lip over it, so it
 * comes out of the cap rather than standing in front of it.
 */
export interface Home {
  readonly sprite: Sprite;
  /** The shadow inside and the near rim, drawn over the crab. */
  readonly lip?: Sprite;
  readonly mouth?: TrashMouth;
  /** Drawing units the crab sits back from where it stands at a shell, so its body is in the opening. */
  readonly seat: number;
}

export interface CrabSet {
  readonly back: Sprite;
  readonly front: Sprite;
  readonly homes: Readonly<Record<HomeId, Home>>;
}

export interface Cast {
  readonly big: CrabSet;
  readonly small: CrabSet;
}

/** The colours a crowd cap can be, by home id. */
const CAP_BY_ID: Readonly<Record<string, CapColours>> = {
  cap: BLUE_CAP, cap1: CAP_COLOURS[1]!, cap2: CAP_COLOURS[2]!, cap3: CAP_COLOURS[3]!, cap4: CAP_COLOURS[4]!, cap5: CAP_COLOURS[5]!,
};

/** How far back the crab sits in each kind of trash: its head shield's middle just right of the opening's middle. */
const SEAT: Readonly<Record<TrashKind, number>> = { cap: -12, can: -19, jar: -18 };

function trashHome(kind: TrashKind, res: number, seed: number, colours: CapColours = BLUE_CAP): Home {
  const sprite = bakeSprite(FRAME, res, GROUND, seed, (d) => {
    contact(d, kind === 'can' ? -40 : kind === 'cap' ? -2 : -14, kind === 'can' ? 62 : 40);
    drawTrash(d, kind, colours);
  });
  const lip = bakeSprite(FRAME, res, GROUND, seed + 3, (d) => drawTrashLip(d, kind, colours));
  return { sprite, lip, mouth: TRASH_MOUTH[kind], seat: SEAT[kind] };
}

/** The game's crab and its homes at `res` canvas px per unit; `allCaps` false bakes only the blue cap (the big set). */
function crabSet(res: number, allCaps: boolean): CrabSet {
  const ids = allCaps ? Object.keys(CAP_BY_ID) : ['cap'];
  const blue = trashHome('cap', res, 900);
  const caps = Object.fromEntries(Object.keys(CAP_BY_ID).map((id, i) => [id, ids.includes(id) ? (id === 'cap' ? blue : trashHome('cap', res, 900 + i * 7, CAP_BY_ID[id])) : blue]));
  return {
    back: crabSprite('back', res),
    front: crabSprite('front', res),
    homes: {
      ...(caps as Record<'cap' | 'cap1' | 'cap2' | 'cap3' | 'cap4' | 'cap5', Home>),
      can: trashHome('can', res, 960),
      jar: trashHome('jar', res, 970),
      whelk: { sprite: shellSprite('whelk', res), seat: 0 },
    },
  };
}

/** Big: up to ~8 screen px per unit in the close-up. Small: the crowd and the photos. */
export const makeCast = (): Cast => ({ big: crabSet(6, false), small: crabSet(2.5, true) });

/** Clips to the home's opening and everything in front of it (right of its middle), in the home's drawing units. */
function clipToOpening(ctx: CanvasRenderingContext2D, c: CrabPlace, m: TrashMouth): void {
  ctx.scale(c.facing * c.k, c.k);
  ctx.translate(0, -GROUND);
  ctx.beginPath();
  ctx.ellipse(m.x, m.y, m.rx * m.lip, m.ry * m.lip, 0, 0, Math.PI * 2);
  ctx.rect(m.x, -FRAME, FRAME, FRAME * 2);
  ctx.clip();
  ctx.translate(0, GROUND);
  ctx.scale(1 / (c.facing * c.k), 1 / c.k);
}

/**
 * A crab at home, standing on its ground point (the game's FOOT, under the
 * opening). In a shell: far legs, the shell, then head, legs and claw. In
 * trash: the home, then the crab clipped to its opening (the back of its
 * body hidden inside), then the lip and the shadow inside over it. `tuck`
 * slides the crab back into the opening; `rot` rocks the whole thing about
 * its middle.
 */
export function drawCrabAt(ctx: CanvasRenderingContext2D, set: CrabSet, c: CrabPlace, boil: number): void {
  const legs = c.legs ?? boil;
  const home = set.homes[c.home];
  ctx.save();
  ctx.translate(c.x, c.y);
  if (c.rot) {
    // About the home's middle, which sits ~30 units back and ~35 up from the ground point.
    const mx = -30 * c.k * c.facing;
    const my = -35 * c.k;
    ctx.translate(mx, my);
    ctx.rotate(c.rot);
    ctx.translate(-mx, -my);
  }
  const alpha = c.alpha ?? 1;
  const back = c.facing * c.k * (home.seat - 12 * (c.tuck ?? 0));
  const crab = { x: back, y: 0, scale: c.k, facing: c.facing, alpha };
  const shell = { x: 0, y: 0, scale: c.k, facing: c.facing, alpha };
  if (home.mouth && home.lip) {
    drawSprite(ctx, home.sprite, boil, shell);
    ctx.save();
    clipToOpening(ctx, c, home.mouth);
    drawSprite(ctx, set.back, legs, crab);
    drawSprite(ctx, set.front, legs, crab);
    ctx.restore();
    drawSprite(ctx, home.lip, boil, shell);
  } else {
    drawSprite(ctx, set.back, legs, crab);
    drawSprite(ctx, home.sprite, boil, shell);
    drawSprite(ctx, set.front, legs, crab);
  }
  ctx.restore();
}
