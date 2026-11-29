/**
 * The two scales of construction (docs/inkroad-design.md "Two scales"; docs/inkroad-build.md "Construction"), in one
 * place: a site takes half its real duration in game months, and one drawn lorry stands for five real loads.
 */

/** Game months a site takes per real month of its recipe (a villa of 12 real months takes 6). */
export const GAME_MONTHS_PER_REAL = 0.5;

/** Real loads one drawn works lorry stands for, the same everywhere (a mall still brings about 50 times a villa's). */
export const LOADS_PER_LORRY = 5;

/** What one real load of each vehicle holds (docs/inkroad-construction-research.md, conversion assumptions). */
export const MIXER_M3 = 8.5;
export const TIPPER_T = 20;
export const FLATBED_STEEL_T = 20;
export const FLATBED_BLOCKS = 1500;
export const FLATBED_CEMENT_T = 20;
export const FLATBED_CABINS = 2;

/** Game months a site of this many real months takes. */
export const gameMonths = (realMonths: number): number => realMonths * GAME_MONTHS_PER_REAL;

/** Drawn lorries for this many real loads (a part load still comes). */
export const drawnLorries = (loads: number): number => Math.ceil(loads / LOADS_PER_LORRY);
