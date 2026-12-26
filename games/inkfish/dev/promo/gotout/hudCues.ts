import type { SceneSound } from './contract';
import type { Station } from './art/tract';
import { said, spanOf } from './timeline';

/** When the HUD does what, in seconds of the VIDEO, and its sounds. */

export interface Level {
  readonly scene: number;
  readonly n: number;
  readonly name: string;
  readonly station: Station;
  readonly colour: string;
  /** The level card's window. */
  readonly card: readonly [number, number];
  /** When it gets out: the counter goes up. */
  readonly out: number;
  /** The evidence stamp: lands at `at`, and is gone by `until` (without one it stays to the scene's end). */
  readonly stamp: { readonly text: string; readonly at: number; readonly until?: number };
}

const level = (scene: number, n: number, name: string, station: Station, colour: string, out: string, stamp: string, on: string, off?: string): Level => {
  const from = said(scene, 'level');
  return { scene, n, name, station, colour, card: [from - 0.15, from + 2.25], out: said(scene, out), stamp: { text: stamp, at: said(scene, on), ...(off ? { until: said(scene, off) - 0.1 } : {}) } };
};

export const LEVELS: readonly Level[] = [
  // The gulp was filmed; the throat facts after it weren't.
  level(2, 1, 'THE MOUTH', 'MOUTH', '#ff8a3d', 'out!', 'FILMED', 'filmed', 'he was never'),
  level(3, 2, 'THE GILLS', 'GILLS', '#2fb4e8', 'pop,', 'X-RAY', 'x-ray'),
  level(4, 3, 'THE STOMACH', 'STOMACH', '#ef4f7f', 'alive!', 'COUNTED', 'forty-three'),
  level(5, 4, 'SAME STOMACH', 'STOMACH', '#a566e0', 'climbed out', 'ONE TEST', 'one test'),
  level(7, 5, 'ALL THE WAY', 'EXIT', '#35b866', 'the fastest', 'COUNTED', 'nine out'),
  level(8, 6, 'THE PASSENGER', 'EXIT', '#f2b01e', 'the other end', 'COUNTED', 'a hundred and'),
];

/** The dot sets off this long after the card lands, and takes this long. */
export const DOT = { after: 0.7, takes: 1.1 } as const;

/** How long a stamp with an end takes to fade. */
export const STAMP_FADE_S = 0.25;

/** How much of the level's stamp shows at `t` once it has landed, 1 .. 0. */
export const stampLeft = ({ stamp }: Level, t: number): number =>
  stamp.until === undefined ? 1 : Math.min(1, Math.max(0, (stamp.until - t) / STAMP_FADE_S));

export const hudSounds = (): readonly SceneSound[] =>
  LEVELS.flatMap((l): SceneSound[] => [
    { sfx: 'dash', at: l.card[0], gain: 0.13 },
    { sfx: 'drop', at: l.card[0] + DOT.after + DOT.takes, gain: 0.16 },
    { sfx: 'clang', at: l.stamp.at + 0.12, gain: 0.07 },
    { sfx: 'free', at: l.out + 0.05, gain: 0.14 },
  ]).filter((c) => c.at < spanOf(10).to);
