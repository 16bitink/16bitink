/** A painted wall that shows an order of colours, and shells elsewhere that want to be touched in that order. Somebody has to keep looking at the wall. Runs on the host's device. */
import { partySize } from '../party/rules';
import type { Mate } from './team';
import type { Point } from '../levels/types';

export const TONES = [{ name: 'pink', color: '#ff7fd0' }, { name: 'gold', color: '#ffc85a' }, { name: 'green', color: '#6dff8a' }, { name: 'blue', color: '#5a9bff' }] as const;
export interface WallDef { readonly at: Point; /** One for each colour, in the order of `TONES`. */ readonly shells: readonly Point[]; /** A second picture far from the first. Each then shows only every other place of the order, so two have to tell each other. */ readonly also?: Point }
/** You look at it from this near. */
export const LOOKS = 2.6;
const TOUCHES = 0.9;
/** Seconds nobody looks before the picture changes. */
const FORGETS = 2.5;
/** The same with two pictures: whoever has read theirs may leave it, talk, and dive for the shells on their side. */
const REMEMBERS = 30;
/** Which of the two pictures shows place `k` of the order. */
export const pictureOf = (k: number): number => k % 2;

export interface Wall {
  /** Which shell comes when. Empty while nobody looks. */
  readonly order: readonly number[];
  /** How many of them have been touched in the right order. */
  readonly sung: number;
  readonly done: boolean;
  step(dt: number, all: readonly Mate[], free: (p: Mate) => boolean, alone: boolean): void;
}
const near = (p: Mate, [x, y]: Point, r: number): boolean => Math.hypot(p.x - x, p.y - y) < r + partySize(p.points);

export function makeWall({ at, shells, also }: WallDef, random: () => number): Wall {
  const pictures = also ? [at, also] : [at];
  const patience = also ? REMEMBERS : FORGETS;
  const shuffled = (): number[] => shells.map((_, i) => ({ i, k: random() })).sort((a, b) => a.k - b.k).map(({ i }) => i);
  let order = shuffled();
  let sung = 0;
  let seen = false;
  let unseen = 0;
  /** Who is at which shell, so a touch counts once. */
  let touched = new Set<string>();
  const isDone = (): boolean => sung >= shells.length;
  return {
    get order() {
      return seen || isDone() ? order : [];
    },
    get sung() {
      return sung;
    },
    get done() {
      return isDone();
    },
    step(dt, all, free, alone) {
      if (isDone()) return;
      const looks = all.some((p) => free(p) && pictures.some((q) => near(p, q, LOOKS)));
      unseen = looks ? 0 : unseen + dt;
      // Alone you may look, remember, and swim over.
      seen = looks || (alone && seen) || (seen && unseen < patience);
      if (!seen && unseen >= patience && unseen - dt < patience) {
        order = shuffled();
        sung = 0;
      }
      const now = new Set<string>();
      for (const p of all) {
        if (!free(p)) continue;
        for (const [i, s] of shells.entries()) {
          if (!near(p, s, TOUCHES)) continue;
          now.add(`${p.id} ${i}`);
          if (!seen || touched.has(`${p.id} ${i}`) || order.indexOf(i) < sung) continue;
          sung = order[sung] === i ? sung + 1 : 0;
        }
      }
      touched = now;
    },
  };
}
