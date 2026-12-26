/** The stretch of sea this short happens in: a sunny reef, a rose garden, then a drop into deep water. And its light. */
import { BIOMES } from '../../../src/engine/biomes';
import type { Terrain } from '../../../src/levels/types';
import type { SeaLight, Vec } from '../sea3d';
import { lerp } from '../timing';

export const SEA: Terrain = {
  world: { left: -34, right: 74, bottom: -56, top: 14 },
  surface: 10,
  ground: [[-34, -1.5], [-12, -2.6], [2, -2.9], [14, -2.6], [22, -3.2], [26, -8], [29, -48], [56, -50], [60, -10], [74, -3]],
  masses: [],
  caves: [],
  // No spring is drawn: it only keeps the jellyfish out of the way of the first scene.
  springs: [{ x: 4, y: -3, half: 9 }],
};
export const SEA_SEED = 12;

const { sun, low, high, under } = BIOMES.reef.light;
const DAY: SeaLight = { sun, low, high, under, fog: [0.01, 0.037, 0.456], dusk: 0 };
const ROSE: SeaLight = { sun: [1.35, 0.9, 0.85], low: [0.5, 0.08, 0.36], high: [0.95, 0.4, 0.75], under: [[0.55, 0.08, 0.42], [1, 0.45, 0.6], [0.9, 0.5, 0.25]], fog: [0.3, 0.03, 0.32], dusk: 1 };
const EMBER: SeaLight = { ...DAY, sun: [1.5, 0.75, 0.55], low: [0.7, 0.14, 0.08], high: [0.5, 0.4, 0.75] };

const mixVec = (a: Vec, b: Vec, k: number): Vec => [lerp(a[0], b[0], k), lerp(a[1], b[1], k), lerp(a[2], b[2], k)];
const mix = (a: SeaLight, b: SeaLight, k: number): SeaLight => ({
  sun: mixVec(a.sun, b.sun, k), low: mixVec(a.low, b.low, k), high: mixVec(a.high, b.high, k), fog: mixVec(a.fog, b.fog, k), dusk: lerp(a.dusk, b.dusk, k),
  under: [mixVec(a.under[0], b.under[0], k), mixVec(a.under[1], b.under[1], k), mixVec(a.under[2], b.under[2], k)],
});
/** Blue day, with some of the rose garden's light or of the giant's glow. */
export const lightOf = (rose: number, ember: number): SeaLight => mix(mix(DAY, ROSE, rose), EMBER, ember);
