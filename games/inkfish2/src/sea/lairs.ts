/** Where the giants of the open sea sleep. Each is woken on purpose, at its light. Plain numbers, no graphics. */
import { alongAt, deepAt, put, putCrystal } from './wide';
import type { Crystal, Drop, EelHole, Point, Root } from '../levels/types';

export type BossId = 'reefback' | 'oldeel' | 'hailback' | 'warden';
export interface Lair {
  readonly id: BossId;
  readonly region: number;
  readonly name: string;
  /** What to call it in a sentence, and where it sleeps. */
  readonly the: string;
  readonly where: string;
  /** The size at which it can be woken. */
  readonly need: number;
  /** Where its middle may go. */
  readonly arena: { readonly left: number; readonly right: number; readonly low: number; readonly high: number };
  /** Its light. */
  readonly wake: Point;
  readonly size?: number;
  readonly crystals?: readonly Crystal[];
  readonly icicles?: readonly Point[];
  readonly drops?: readonly Drop[];
  /** It gives up after this many hits, and how they are counted. */
  readonly count: number;
  readonly hits: string;
  /** What it leaves you for good. */
  readonly gift: { readonly name: string; readonly does: string };
}

const hard = (r: number) => ([x, y]: Point): Crystal => ({ x, y, r, need: 99 });
const PLAN: readonly Lair[] = [
  {
    id: 'reefback', region: 0, name: 'The Reef Giant', the: 'the Reef Giant', where: 'in the Sunny Arches', need: 3,
    arena: { left: 226, right: 256, low: -7, high: 2.5 }, wake: [240, 0.5], crystals: ([[232, -0.5], [240, -5.5], [249, 0], [252.5, -3.6]] as const).map(hard(1.7)), count: 3,
    hits: 'Giant hits', gift: { name: 'Giant\'s roar', does: 'Your dash frightens the hunters around you.' },
  },
  {
    id: 'oldeel', region: 1, name: 'The Old Eel', the: 'the Old Eel', where: 'in the Tangled Bay', need: 5,
    arena: { left: 486, right: 530, low: -20, high: -2 }, wake: [510, -15], count: 3,
    hits: 'Tail bitten', gift: { name: 'Eel sense', does: 'Your map shows pearls and hollow walls near you.' },
  },
  {
    id: 'hailback', region: 2, name: 'The Hailback', the: 'the Hailback', where: 'at the Blue Fjord', need: 7, size: 3.9,
    arena: { left: 884, right: 917, low: -5.5, high: -1.6 }, wake: [901, -1.5], icicles: [[889, -1], [892, -1], [895, -1], [907, -1], [910, -1], [913, -1]], count: 5,
    hits: 'Ice knocked off', gift: { name: 'Hail armour', does: 'You have two more lives.' },
  },
  {
    id: 'warden', region: 3, name: 'The Warden', the: 'the Warden', where: 'in the Throne Room', need: 9, size: 4.4,
    arena: { left: 1270, right: 1308, low: -60.5, high: -56 }, wake: [1289, -55.5],
    drops: [{ x: 1275, y: -50.2, plate: [1267.5, -63.1] }, { x: 1285, y: -50.2, plate: [1293, -63.1] }, { x: 1295, y: -50.2, plate: [1309, -63.1] }], count: 3,
    hits: 'Stones swallowed', gift: { name: 'Ruler of the Sea', does: 'You shine like gold. Every small fish knows your name.' },
  },
];
/** Laid out in the sea. */
export const LAIRS: readonly Lair[] = PLAN.map((l) => {
  const { left, right, low, high } = l.arena;
  const middle = (left + right) / 2;
  return {
    ...l, wake: put(l.wake), arena: { left: alongAt(left), right: alongAt(right), low: deepAt(middle, low), high: deepAt(middle, high) },
    ...(l.crystals ? { crystals: l.crystals.map(putCrystal) } : {}), ...(l.icicles ? { icicles: l.icicles.map(put) } : {}),
    ...(l.drops ? { drops: l.drops.map((d) => ({ x: alongAt(d.x), y: deepAt(d.x, d.y), plate: put(d.plate) })) } : {}),
  };
});
/** On the plan, as the rest of the rock. The Old Eel comes out of these: its head from one, its tail from another. */
export const EEL_HOLES: readonly EelHole[] = [
  { x: 497, y: -17, toward: 60, old: true }, { x: 504, y: -17, toward: 90, old: true }, { x: 518.5, y: -18, toward: 95, old: true }, { x: 526, y: -12, toward: 175, old: true },
  { x: 505, y: -11, toward: -85, old: true }, { x: 512, y: -8, toward: -80, old: true }, { x: 528, y: -4, toward: -100, old: true },
];
export const EEL_ROOTS: readonly Root[] = [
  { path: [[501, -25], [500.6, -20], [498.4, -17.6]], r: 0.8, tip: 0.45 }, { path: [[515.5, -5], [514.6, -8.5], [512.4, -10.2]], r: 0.7, tip: 0.45 },
  { path: [[523, -25], [522.6, -16], [523.8, -11.4]], r: 0.8, tip: 0.45 }, { path: [[531, 1.4], [529, -2.2], [526.8, -3.2]], r: 0.7, tip: 0.45 },
  { path: [[501.6, -6], [501.4, -10], [503.2, -12]], r: 0.7, tip: 0.45 },
];
