import type { Crystal, Current } from '../levels/types';
import type { Owned } from './evolve';

/** Body sizes, smallest to full grown, and the points that reach each one. The owner played this pace and called it fine. */
export const SIZES = [0.42, 0.56, 0.76, 1.0, 1.28] as const;
export const POINTS = [0, 15, 45, 90, 150] as const;
export const sizeOf = (step: number): number => SIZES[step - 1]!;
export const pointsFor = (step: number): number => POINTS[step - 1]!;

/** How much room a fish needs on each side. */
export const bodyRadius = (size: number): number => size * 0.7;
export const breaks = (door: Pick<Crystal, 'need'>, step: number, own: Owned): boolean => step + own.jaws + own.horn >= door.need;
/** What is left of a current's push for this fish. */
export const pushOn = (c: Current, step: number, own: Owned): number => c.push * (step >= c.need ? 0.4 : 1) * Math.max(0.12, 1 - own.fins * 0.5);
export const swimSpeed = (own: Owned): number => 6.6 * (1 + own.speed * 0.12);
/** Seconds between two dashes. */
export const dashWait = (own: Owned): number => 2.4 / (1 + own.fins * 0.5 + own.bubble * 0.6);
/** How far away hunters notice you, as a share of the usual distance. */
export const noticed = (own: Owned): number => 1 - own.cloak * 0.25;
export const canEat = (prey: number, you: number, own: Owned): boolean => prey < you * (0.9 + own.jaws * 0.12);
