import { VIDEO } from '../short';
import { bakeSprite } from '../sprites';
import { paintVeld, type VeldFrame } from '../badger/kalahari';
import type { MeerkatSprites } from './actors';
import { MEERKAT_BODY, MEERKAT_PUP, type MeerkatPose } from './meerkatBody';
import { MEERKAT_HEAD } from './meerkatHead';
import { SCORPION } from './scorpion';

/**
 * The short's cast, baked once at video size: the meerkat (its body in each
 * pose, its head in each), the scorpion (each pose and the bitten-off
 * stinger), and the Kalahari (the badger short's painted veld) in each
 * framing. The sitting body, big in frame 1, is baked finer.
 */
export type Backdrop = 'hook' | 'hunt' | 'pup' | 'snip' | 'pups' | 'fresh' | 'hakuna';

export interface Cast extends MeerkatSprites {
  readonly bg: Readonly<Record<Backdrop, HTMLCanvasElement>>;
}

const frame = (horizon: number, dusk: number, sun: number, tussocks: VeldFrame['tussocks'], tree?: VeldFrame['tree'], extra = 0): VeldFrame => ({
  width: VIDEO.width + extra, height: VIDEO.height + extra, horizon, dusk, sun, tussocks, tree,
});

const RES: Readonly<Record<MeerkatPose, number>> = { sit: 3.4, stand: 2.4, four: 2.4, dig: 2.2, pounce: 2.2, crouch: 2.2 };

export function bakeCast(): Cast {
  const body = Object.fromEntries(MEERKAT_BODY.poses.map((p, i) => [p, bakeSprite(MEERKAT_BODY, p, RES[p], 700 + i * 10)])) as unknown as Cast['body'];
  const head = Object.fromEntries(MEERKAT_HEAD.poses.map((p, i) => [p, bakeSprite(MEERKAT_HEAD, p, 5, 800 + i * 10)])) as unknown as Cast['head'];
  const scorpion = Object.fromEntries(SCORPION.poses.map((p, i) => [p, bakeSprite(SCORPION, p, 5, 900 + i * 10)])) as unknown as Cast['scorpion'];
  const pupBody = Object.fromEntries(MEERKAT_PUP.poses.map((p, i) => [p, bakeSprite(MEERKAT_PUP, p, MEERKAT_PUP.res, 760 + i * 10)])) as Cast['pupBody'];
  return {
    body, pupBody, head, scorpion,
    bg: {
      hook: paintVeld(frame(980, 0, 0.7, [[60, 1500, 200], [1030, 1560, 180]], { x: 900, base: 1000, h: 380 }, 100), 141),
      hunt: paintVeld(frame(760, 0, 0.35, [[90, 1040, 170], [1000, 1100, 150], [980, 1620, 230]], { x: 840, base: 780, h: 330, flip: true }), 143),
      pup: paintVeld(frame(820, 0.2, 0.3, [[70, 1120, 170], [1010, 1150, 160]], { x: 180, base: 840, h: 360 }), 145),
      snip: paintVeld(frame(840, 0, 0.6, [[60, 1180, 170], [1020, 1200, 150]], { x: 880, base: 860, h: 380, flip: true }), 147),
      pups: paintVeld(frame(780, 0, 0.5, [[60, 1060, 160], [1020, 1080, 150], [1010, 1760, 200]], { x: 200, base: 800, h: 340 }), 149),
      fresh: paintVeld(frame(860, 0.35, 0.75, [[70, 1180, 170], [1010, 1220, 160]], { x: 860, base: 880, h: 400 }), 151),
      hakuna: paintVeld(frame(700, 0.15, 0.5, [[100, 960, 150], [990, 990, 140]], undefined), 153),
    },
  };
}
