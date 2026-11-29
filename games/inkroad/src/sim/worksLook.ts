import type { WorksLoad } from './types';

/**
 * The construction lorries' looks (docs/inkroad-build.md "Construction (round D)"): painted like the game's other
 * vehicles (src/art/img/v-truck-*.webp, dev/art/build_site_lorries.py) and baked by the car atlas as paints of the
 * truck. A works lorry wears its look as its tint, on the road and on the sand alike, so it keeps one picture all
 * the way; ordinary lorries' tints stay under KIT_TINT and wear the plain truck.
 */
export const KIT_LOOKS = [
  'tipper', 'tipper-empty', 'tipper-up', 'mixer-0', 'mixer-1', 'mixer-2',
  'flat-steel', 'flat-blocks', 'flat', 'crane-cabin', 'crane',
] as const;
export type KitLook = (typeof KIT_LOOKS)[number];

/** The first tint that is a kit look (tints are bytes; cars use the low ones). */
export const KIT_TINT = 210;

/** The tint that wears a look. */
export const tintOf = (look: KitLook): number => KIT_TINT + KIT_LOOKS.indexOf(look);

/** The look a tint wears, or null for an ordinary vehicle's paint. */
export function lookOf(tint: number): KitLook | null {
  const i = tint - KIT_TINT;
  return i >= 0 && i < KIT_LOOKS.length ? KIT_LOOKS[i]! : null;
}

/** The lorry that brings a load: aggregate and asphalt by tipper, concrete by mixer, cabins by lorry crane, the rest by flatbed. */
export type Chassis = 'tipper' | 'mixer' | 'crane' | 'flat';
export const chassisFor = (load: WorksLoad): Chassis =>
  load === 'aggregate' || load === 'asphalt' ? 'tipper' : load === 'concrete' ? 'mixer' : load === 'cabins' ? 'crane' : 'flat';

/** The look of a lorry on its way in, loaded. */
export function fullLook(load: WorksLoad): KitLook {
  const c = chassisFor(load);
  if (c === 'tipper') return 'tipper';
  if (c === 'mixer') return 'mixer-0';
  if (c === 'crane') return 'crane-cabin';
  return load === 'steel' ? 'flat-steel' : 'flat-blocks';
}

/** The look of a lorry going home, its load handed over (a mixer looks the same, its drum washed out). */
export function emptyLook(load: WorksLoad): KitLook {
  const c = chassisFor(load);
  return c === 'tipper' ? 'tipper-empty' : c === 'mixer' ? 'mixer-0' : c === 'crane' ? 'crane' : 'flat';
}

/** Share of a lift by which the load is off the lorry (the loader or crane then carries it to the stack). */
export const LIFTED = 0.5;

/** The tipper's bed through a tip: up for the middle of its time, down at both ends. */
export const bedUp = (handled: number): boolean => handled > 0.2 && handled < 0.8;

/** The mixer's drum frame: it turns all the time, faster while it pours. */
export const drumFrame = (t: number, pouring: boolean): 0 | 1 | 2 => (Math.floor(t * (pouring ? 6 : 2)) % 3) as 0 | 1 | 2;

/** A lorry's look at its stand: by its load and how far its handling has gone (`t` seconds of drawing, for the drum). */
export function lookAt(load: WorksLoad, handled: number, t: number): KitLook {
  if (handled >= 1) return emptyLook(load);
  const c = chassisFor(load);
  if (c === 'tipper') return bedUp(handled) ? 'tipper-up' : handled >= 0.5 ? 'tipper-empty' : 'tipper';
  if (c === 'mixer') return `mixer-${drumFrame(t, handled > 0)}` as KitLook;
  return handled >= LIFTED ? emptyLook(load) : fullLook(load);
}
