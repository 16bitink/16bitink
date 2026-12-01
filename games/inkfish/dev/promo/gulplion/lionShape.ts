import type { Pt } from '../../../src/art/pen';
import { type Box, edgeAt, smoothLoop } from '../seal/art/paint';

/**
 * The red lionfish (Pterois volitans), side on, facing right, in local units:
 * the snout's tip at x = +200, the tail fin's edge at x = -200 (LEN units
 * long). A deep, flat-sided body with a steep brow, the mouth shut. The fins
 * are drawn live (lionFins.ts) because they fold; this file is the body's
 * outline, its bands and where everything roots.
 */

export const LEN = 400;

/** The body's outline, clockwise from the snout over the back (the tail fin is separate). */
const CONTROL: readonly Pt[] = [
  { x: 199, y: 6 }, { x: 190, y: -7 }, { x: 170, y: -28 }, { x: 146, y: -48 }, { x: 108, y: -66 }, { x: 50, y: -76 }, { x: -10, y: -71 },
  { x: -62, y: -54 }, { x: -106, y: -30 }, { x: -127, y: -21 }, { x: -129, y: 0 }, { x: -127, y: 21 }, { x: -106, y: 30 }, { x: -66, y: 52 },
  { x: -10, y: 70 }, { x: 46, y: 73 }, { x: 104, y: 62 }, { x: 150, y: 42 }, { x: 180, y: 25 }, { x: 196, y: 14 },
];
export const BODY: readonly Pt[] = smoothLoop(CONTROL, 8);

/** The top edge (snout to tail base) and the bottom edge, for washes that follow the body round. */
const split = BODY.findIndex((p) => p.x < -126 && p.y >= 0);
export const TOP: readonly Pt[] = BODY.slice(0, split);
export const UNDER: readonly Pt[] = [...BODY.slice(split), BODY[0]!];
export const topAt = (x: number): number => edgeAt(TOP, Math.max(-128, Math.min(198, x)));
export const bellyAt = (x: number): number => edgeAt(UNDER, Math.max(-128, Math.min(198, x)));

export const BODY_BOX: Box = { x0: -136, x1: 206, y0: -86, y1: 84 };

/** The shut mouth: an oblique line from the snout's tip back to the corner, and the jaw's line under it. */
export const MOUTH: readonly Pt[] = [{ x: 199, y: 8 }, { x: 192, y: 11 }, { x: 184, y: 15 }, { x: 175, y: 19 }];
export const CHIN: readonly Pt[] = [{ x: 186, y: 23 }, { x: 170, y: 30 }, { x: 150, y: 36 }];

export const EYE = { x: 148, y: -24 } as const;
export const EYE_R = 14;

/** The gill cover's free edge. */
export const GILL: readonly Pt[] = [{ x: 114, y: -50 }, { x: 104, y: -24 }, { x: 100, y: 2 }, { x: 104, y: 26 }, { x: 114, y: 44 }];

/**
 * The broad red-brown bands, front to back: where each crosses the middle of
 * the body, how wide it is, and how far its top leans back. Narrow cream
 * lines run between them; the head's bands are narrower and radiate from the eye.
 */
export const BANDS: readonly { readonly x: number; readonly w: number; readonly lean: number }[] = [
  { x: 172, w: 9, lean: -14 },
  { x: 150, w: 13, lean: -4 },
  { x: 126, w: 12, lean: 8 },
  { x: 86, w: 20, lean: 14 },
  { x: 54, w: 21, lean: 16 },
  { x: 22, w: 21, lean: 18 },
  { x: -10, w: 20, lean: 18 },
  { x: -40, w: 19, lean: 16 },
  { x: -68, w: 17, lean: 14 },
  { x: -94, w: 14, lean: 10 },
  { x: -116, w: 10, lean: 6 },
];

/** Where the fins root, on the body. */
export const DORSAL_FROM = 112;
export const DORSAL_TO = -26;
export const SPINES = 13;
export const PEC_ROOT = { x: 96, y: 28 } as const;
export const PELVIC_ROOT = { x: 112, y: 58 } as const;
export const TAIL_ROOT = { x: -126, y: 0 } as const;
