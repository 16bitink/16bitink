import { curveAt, type Key, ramp } from '../short';
import { pathAt, PERIOD } from './path';
import { BITE_AT, GULP_AT, HEAVES, jawLen, jawWalk, KICK_AT, LOOP_S, lumpSize, NECK_W, seam, SLURP_AT } from '../gulpcapy/story';
import { MEAL_LEN, egretBottom, egretTop, skinBottom, skinTop } from './shape';

/**
 * "How did that fit a whole bird": the capybara short's flooded bank, its
 * green anaconda, its camera and its beats (../gulpcapy/story.ts), and a
 * great egret, all neck and legs, going in tail first:
 *
 *   0     frame 1: the jaws round its body from behind, its neck stretched
 *         up and its bill pointing away, wings half open, eye wide, "!"
 *   0.75  the bite lands; it's lifted, its legs running on air
 *   1.9   heave: the wings fold; its neck folds back on itself, S on S
 *   2.8   heave: over the shoulders and the tucked head
 *   3.65  heave: the bill goes in; only the long black legs are left
 *   4.2   the legs kick like scissors
 *   4.55  the last slurp, like spaghetti
 *   4.9   GULP: the jaws snap shut, an egret-shaped lump, a feather tuft at the lips, "+25"
 *   5.05  "how did THAT fit"; 5.35 the tuft is puffed away; 5.6 "Bigger!"; 6.05 the tongue flicks
 *   6.4   the camera pulls back; the snake crawls on, digesting
 *   8.0   the next egret stands still in the shallows, fishing
 *   11.0  the snake's head rises; 11.35 "!"; 11.55 the strike, which is frame 1.
 *
 * World units are screen px at frame 1; the path is the hen short's.
 * pose.ts has the egret's poses, words.ts the text and sounds.
 */
export { BITE_AT, GULP_AT, HEAVES, KICK_AT, LOOP_S, lumpSize, NECK_W, seam, SLURP_AT };
export type { EyeState } from '../gulpcapy/story';
export { BODY_LEN, jawLen, jawWalk, sideView, snakeEye, SPURT, tongue, wrap } from '../gulpcapy/story';

export const NEXT_EGRET_AT = 8;
export const LOOK_UP_AT = 11;
export const SPOT_AT = 11.35;
export const STRIKE_AT = 11.55;
/** The scissor kick, and the tuft puffed off the lips. */
export const SCISSORS_AT = 4.12;
export const PUFF_AT = 5.35;

const SKIN = 8;
/** The rim where frame 1 finds the jaws: round its tail and the back of its body. */
export const RIM_0 = 232;
/** How wide the jaws gape on frame 1, either side of its axis. */
const FRAME_ONE_GAPE = 104;
export const RIM_FULL = 1120;
const WAIT_RIM = -260;

// ---------------------------------------------------------------- the head along the path

const STRIKE: readonly Key[] = [
  { t: STRIKE_AT, at: PERIOD + WAIT_RIM, rate: 0 },
  { t: LOOP_S, at: PERIOD + RIM_0, rate: 110 },
];
const CRAWL: readonly Key[] = [
  { t: 6.5, at: RIM_FULL, rate: 0 },
  { t: 7.4, at: RIM_FULL + 200 },
  { t: 10.1, at: PERIOD + WAIT_RIM - 110 },
  { t: 11, at: PERIOD + WAIT_RIM, rate: 0 },
  { t: STRIKE_AT, at: PERIOD + WAIT_RIM, rate: 0 },
];
/** Up the body in three heaves, slipping back a little before each; the bill; the legs slurped in. */
const SWALLOW: readonly Key[] = [
  { t: 0, at: RIM_0, rate: 110 },
  { t: BITE_AT, at: 276, rate: 0 },
  { t: HEAVES[0] - 0.12, at: 268, rate: 0 },
  { t: HEAVES[0] + 0.3, at: 352, rate: 0 },
  { t: HEAVES[1] - 0.12, at: 343, rate: 0 },
  { t: HEAVES[1] + 0.32, at: 440, rate: 0 },
  { t: HEAVES[2] - 0.12, at: 431, rate: 0 },
  { t: HEAVES[2] + 0.42, at: 742, rate: 50 },
  { t: SLURP_AT, at: 756, rate: 0 },
  { t: GULP_AT - 0.06, at: 905, rate: 700 },
  { t: GULP_AT + 0.1, at: RIM_FULL, rate: 0 },
];

/** Where the rim of the mouth is along the path, u: on the egret (u = its `a`) while swallowing, then crawling on to the next one. */
export function headU(t: number): number {
  if (t >= STRIKE_AT) return curveAt(STRIKE, t).at;
  return t >= 6.5 ? curveAt(CRAWL, t).at : curveAt(SWALLOW, t).at;
}

/** The rim on the meal, for reading the lump: stays put once the meal is whole inside. */
export const mealRim = (t: number): number => Math.min(RIM_FULL, t < NEXT_EGRET_AT ? headU(t) : RIM_FULL);

/** The gape when there's nothing to open round: wide through the strike, two chews after the gulp. */
export function freeGape(t: number): number {
  const u = seam(t);
  if (u >= -0.5 && u < 0.7) return FRAME_ONE_GAPE * Math.min(ramp(u, -0.5, -0.02), 1 - ramp(u, 0.2, BITE_AT));
  let open = 0;
  for (const c of [GULP_AT + 0.4, GULP_AT + 0.8]) if (t > c && t < c + 0.2) open = Math.max(open, 26 * Math.sin((Math.PI * (t - c)) / 0.2));
  return open;
}

export interface JawFrame {
  /** Half openings at the tips and at the hinges, above and below the axis. */
  readonly tipTop: number;
  readonly tipBottom: number;
  readonly hingeTop: number;
  readonly hingeBottom: number;
  /** How far behind the rim the hinges are, along the axis. */
  readonly reach: number;
}

/** Inside, the bundle of folded wings, neck and legs pushes the skin out further than the bird's own outline: cartoon honest. */
const PUFF = 1.32;

const smoothMax = (a: number, b: number): number => (a ** 6 + b ** 6) ** (1 / 6);
const withSkin = (v: number): number => v + (v > 0 ? SKIN : 0);

/** The body's half widths at egret place `a` for a meal scaled `size`. */
export const swellTop = (a: number, size: number): number => smoothMax(NECK_W / 2, size * PUFF * withSkin(skinTop(a)));
export const swellBottom = (a: number, size: number): number => smoothMax(NECK_W / 2, size * PUFF * withSkin(skinBottom(a)));

/** The jaws as they sit on the meal at time t. */
export function jawsAt(t: number): JawFrame {
  const swallowing = t < GULP_AT + 0.4 || seam(t) > -1;
  const rim = seam(t) < 0 && t > 8 ? 0 : t < GULP_AT + 0.4 ? headU(t) : MEAL_LEN + 900;
  const walk = jawWalk(t);
  const free = freeGape(t);
  const tipTop = Math.max(free, swallowing ? withSkin(egretTop(rim + walk)) : 0);
  const tipBottom = Math.max(free * 1.05, swallowing ? withSkin(egretBottom(rim - walk)) : 0);
  const len = jawLen(t);
  let reach = len;
  let hingeTop = NECK_W / 2;
  let hingeBottom = NECK_W / 2;
  const size = lumpSize(t);
  for (let i = 0; i < 3; i++) {
    const a = mealRim(t) - reach;
    hingeTop = swellTop(a, size);
    hingeBottom = swellBottom(a, size);
    const rise = Math.max(Math.abs(tipTop - hingeTop), Math.abs(tipBottom - hingeBottom));
    reach = Math.sqrt(Math.max(len * len * 0.3, len * len - rise * rise));
  }
  return { tipTop, tipBottom, hingeTop, hingeBottom, reach };
}

/** Only its legs still sticking out: the rest in. */
export const onlyLegsLeft = (t: number): boolean => headU(t) >= 720 && headU(t) < MEAL_LEN && t < GULP_AT;

/** Used by the test: where the head would be next on the path. */
export const headPoint = (t: number): ReturnType<typeof pathAt> => pathAt(headU(t));
