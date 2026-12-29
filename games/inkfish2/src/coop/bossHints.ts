/** Where to go next at the boss of chapter 1, for the signs in the sea. Plain numbers, so a test can check that every place can be reached. */
import type { Point } from '../levels/types';
import { lampsFor, trialOf, type BossAt } from './boss';
import { GIANT_SIZE } from './giant';
import type { Hint } from './hint';
import { clearLine, SPRINGS, type Spot } from './light';

/** Behind a crystal, so far from its edge. */
const BEHIND = 2.2;
/** The giant needs this much room to run up to a crystal. */
const RUN_UP = 7;
/** On its shoulders: easy to reach from either side, and even the smallest fish touches it there. */
const [ALONG, OVER] = [GIANT_SIZE * 1.1, GIANT_SIZE * 0.78];
/** The light reaches a little farther than the signs say, so nobody has to be exact. */
const SURE = SPRINGS - 0.8;
const ROOM = 1.5;
const GRID = 1;
const HIDE = 'Hide here';

/** Where a fish bends the light of this lamp to the giant: halfway, in open water, off its body. */
export function standFor(solid: (x: number, y: number) => number, lamp: Spot, boss: Spot, surface: number): Spot | undefined {
  let best: Spot | undefined;
  let worst = Infinity;
  for (let x = Math.min(lamp.x, boss.x) - 6; x <= Math.max(lamp.x, boss.x) + 6; x += GRID) {
    for (let y = boss.y - 6; y < surface - 1.5; y += GRID) {
      const far = Math.max(Math.hypot(x - lamp.x, y - lamp.y), Math.hypot(x - boss.x, y - boss.y));
      if (far > SURE || far >= worst || Math.hypot((x - boss.x) / 7, (y - boss.y) / 4) < 1 || solid(x, y) < ROOM) continue;
      if (!clearLine(solid, lamp, { x, y }) || !clearLine(solid, { x, y }, boss)) continue;
      best = { x, y };
      worst = far;
    }
  }
  return best;
}
export interface BossGround {
  readonly lamps: readonly Point[];
  readonly surface: number;
  readonly crystals: readonly { readonly x: number; readonly y: number; readonly r: number }[];
  readonly broken: readonly boolean[];
  solid(x: number, y: number): number;
}
/** `before`: the signs until now. The hiding place stays where it is while the giant comes running. */
export function bossHints({ mood, round }: Pick<BossAt, 'mood' | 'round'>, giant: Spot, { lamps, surface, crystals, broken, solid }: BossGround, before: readonly Hint[] = []): readonly Hint[] {
  if (mood === 'hunts') {
    const far = (c: { readonly x: number }): number => Math.abs(c.x - giant.x);
    const spot = (c: BossGround['crystals'][number], from: number): Hint => ({ x: c.x + Math.sign(c.x - from) * (c.r + BEHIND), y: c.y, text: HIDE });
    const kept = before.find((h) => h.text === HIDE && crystals.some((c, i) => !broken[i] && spot(c, giant.x).x === h.x));
    if (kept) return [kept];
    const c = crystals.filter((q, i) => !broken[i] && far(q) > RUN_UP).sort((a, b) => far(a) - far(b))[0];
    return c ? [spot(c, giant.x)] : [];
  }
  if (mood === 'cracked') {
    return lampsFor(lamps, round, giant).flatMap((i) => {
      const at = standFor(solid, { x: lamps[i]![0], y: lamps[i]![1] }, giant, surface);
      return at ? [{ ...at, text: 'Stand in the light' }] : [];
    });
  }
  if (mood === 'loose') return [-1, 1].map((side) => ({ x: giant.x + side * ALONG, y: giant.y + OVER, text: trialOf(round).sides ? 'One of you here' : 'Push here' }));
  return [];
}
