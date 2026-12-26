import type { BiomeName } from '../engine/biomes';
import type { Crystal, Current } from '../levels/types';
import type { Owned } from './evolve';

/** Body sizes, smallest to full grown, and the points that reach each one. The owner played this pace and called it fine. */
export const SIZES = [0.42, 0.56, 0.76, 1.0, 1.28] as const;
export const POINTS = [0, 15, 45, 90, 150] as const;
export const sizeOf = (step: number): number => SIZES[step - 1]!;
export const pointsFor = (step: number): number => POINTS[step - 1]!;

/** How much room a fish needs on each side. */
export const bodyRadius = (size: number): number => size * 0.7;
/** How many sizes sooner your cards let you break crystal. */
export const force = (own: Owned): number => own.jaws + own.horn + own.ram;
export const breaks = (door: Pick<Crystal, 'need' | 'ram'>, step: number, own: Owned): boolean => (door.ram ? own.ram > 0 : step + force(own) >= door.need);
/** What is left of a current's push for this fish. */
export const pushOn = (c: Current, step: number, own: Owned): number => c.push * (step >= c.need ? 0.4 : 1) * Math.max(0.12, 1 - own.fins * 0.5);
export const swimSpeed = (own: Owned): number => 6.6 * (1 + own.speed * 0.12);
/** Seconds between two dashes. */
export const dashWait = (own: Owned): number => 2.4 / (1 + own.fins * 0.5 + own.bubble * 0.6);
/** How far away hunters notice you, as a share of the usual distance. */
export const noticed = (own: Owned): number => 1 - own.cloak * 0.25;
/** What is no bigger than you is a meal. Strong jaws take what is a bit bigger. */
export const canEat = (prey: number, you: number, own: Owned): boolean => prey <= you * (1 + own.jaws * 0.15);
/**
 * A hunter that can bite you must look bigger than you: at least this many times your size.
 * Hunters have slimmer fins than you, so at the same size they look smaller, most of all in the forest.
 */
export const LOOKS_BIGGER: Readonly<Record<BiomeName, number>> = { reef: 1.15, forest: 1.25, ice: 1.1, city: 1.1 };
