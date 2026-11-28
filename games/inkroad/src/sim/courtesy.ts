/**
 * Courtesy by city (the owner, November 28): drivers on the road do not wait for a car coming out of a space, a
 * driveway, a gate or a side road. Each approaching driver decides once, with the city's probability, to stop and let
 * it out; otherwise the waiting car waits for a natural gap, and the longer it waits the smaller the gap it takes,
 * down to one the approaching car can still brake for firmly (never an emergency stop). docs/inkroad-build.md
 * "Courtesy by city". Sources: a Dublin observation, about 1 in 5 drivers let others in; a London junction study,
 * 31% yielding (Poulter et al., University of Greenwich 2026).
 */

/** Share of drivers who stop to let a waiting car out, by city id. */
export const COURTESY_BY_CITY: Readonly<Record<string, number>> = {
  saffron: 0.05, // Dubai, Abu Dhabi
  harbour: 0.2, // Stockholm, Milan, Oslo
  isles: 0.15, // Singapore, Hong Kong
  hills: 0.05, // Istanbul, Bogota
  rivers: 0.2, // US cities
};
/** Anywhere else (the motion lab): the launch city's. */
export const COURTESY_DEFAULT = 0.05;

export const courtesyOf = (city: string): number => COURTESY_BY_CITY[city] ?? COURTESY_DEFAULT;

/** A fixed hash of two uids and a seed, 0..1 (murmur3's finaliser after each word): the driver's one decision for this waiting car. */
function draw(seed: number, driver: number, waiter: number): number {
  const mix = (h: number, k: number): number => {
    h = Math.imul(h ^ k, 0x85ebca6b);
    h ^= h >>> 13;
    h = Math.imul(h, 0xc2b2ae35);
    return h ^ (h >>> 16);
  };
  return (mix(mix(mix(0x9e3779b9, seed | 0), driver | 0), waiter | 0) >>> 0) / 4294967296;
}

/** Does this approaching driver stop to let that waiting car out? Decided once per pair (seeded), with probability p. */
export const letsOut = (seed: number, p: number, driver: number, waiter: number): boolean => draw(seed, driver, waiter) < p;

/** Planned braking (px/s²) a courteous driver stops with, and the firm braking an impatient driver's gap may ask for. */
export const COMFY_BRAKE = 8, FIRM_BRAKE = 14;
/** Seconds a driver sees and reacts: at ease, and when a car noses out in front of it. */
export const REACT_EASY = 1, REACT_FIRM = 0.7;
/** Seconds of waiting before a driver starts to take smaller gaps, and by when it takes the smallest. */
const PATIENT = 4, IMPATIENT = 16;

/** Braking (px/s²) a waiting driver's gap may ask of the cars coming after `waited` s: at ease, then firmer. */
export const brakeAsked = (waited: number): number => COMFY_BRAKE + (FIRM_BRAKE - COMFY_BRAKE) * impatience(waited);

/** 0 (takes only a full gap) to 1 (takes the smallest gap an approaching car can still brake firmly for). */
export const impatience = (waited: number): number => Math.max(0, Math.min(1, (waited - PATIENT) / (IMPATIENT - PATIENT)));

/** Px a car at v needs to stop at braking `brake` after reacting `react` s. */
export const stopping = (v: number, brake: number, react: number): number => v * react + (v * v) / (2 * brake);

/**
 * May a waiting car go in front of an approaching car `d` px short of where it comes out, at v px/s?
 * `natural`: it is far enough anyway (the full gap). Else it may if that driver lets it out and can stop at ease, or,
 * after a wait, if it can still stop at the waiter's firmness (comfortable braking ramping up to firm).
 */
export function mayGoBefore(natural: boolean, d: number, v: number, waited: number, courteous: boolean): boolean {
  if (natural) return true;
  if (courteous && d >= stopping(v, COMFY_BRAKE, REACT_EASY)) return true;
  const k = impatience(waited);
  if (k <= 0) return false;
  const brake = COMFY_BRAKE + (FIRM_BRAKE - COMFY_BRAKE) * k;
  return d >= stopping(v, brake, REACT_FIRM + (REACT_EASY - REACT_FIRM) * (1 - k));
}
