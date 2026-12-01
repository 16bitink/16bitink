import type { Pt } from '../../../src/art/pen';
import { type Box, edgeAt, smoothLoop } from '../seal/art/paint';

/**
 * The yellow boxfish (Ostracion cubicus), side on, facing right, in local
 * units: the snout's tip at x = +200, the tail fin's edge at x = -200 (LEN
 * units long). The game's boxfish ("A swimming box with a tiny tail"), painted
 * as the famous one: a rigid, nearly cube-shaped carapace of hexagonal plates
 * with hard keels along the back and belly, a blunt front face, a small eye
 * high up, a small puckered mouth low on the snout (shut), and a short tail
 * stalk with a round fan. The fins are drawn live (box.ts) because they buzz.
 */

export const LEN = 400;

/** The carapace's outline, clockwise from the snout over the back to the tail stalk and round under it. */
const CONTROL: readonly Pt[] = [
  { x: 200, y: 22 }, { x: 197, y: -24 }, { x: 188, y: -68 }, { x: 168, y: -100 }, { x: 132, y: -112 }, { x: 60, y: -116 }, { x: -8, y: -112 },
  { x: -50, y: -98 }, { x: -70, y: -66 }, { x: -84, y: -32 }, { x: -98, y: -20 }, { x: -116, y: -17 }, { x: -122, y: 0 }, { x: -116, y: 17 },
  { x: -98, y: 20 }, { x: -84, y: 34 }, { x: -70, y: 68 }, { x: -50, y: 100 }, { x: -8, y: 112 }, { x: 60, y: 116 }, { x: 132, y: 111 },
  { x: 170, y: 98 }, { x: 191, y: 70 }, { x: 199, y: 46 },
];
export const BODY: readonly Pt[] = smoothLoop(CONTROL, 8);

/** The top edge (snout to tail stalk) and the bottom edge, for washes that follow the body round. */
const split = BODY.findIndex((p) => p.x < -120 && p.y >= 0);
export const TOP: readonly Pt[] = BODY.slice(0, split);
export const UNDER: readonly Pt[] = [...BODY.slice(split), BODY[0]!];
export const topAt = (x: number): number => edgeAt(TOP, Math.max(-121, Math.min(199, x)));
export const bellyAt = (x: number): number => edgeAt(UNDER, Math.max(-121, Math.min(199, x)));

export const BODY_BOX: Box = { x0: -128, x1: 218, y0: -124, y1: 124 };

/** The box's edges: the keel along the back, the keel along the belly (where the flank turns to the top and bottom faces), as a share of the depth. */
export const TOP_KEEL = 0.13;
export const BELLY_KEEL = 0.87;
/** The front face: the carapace turns from the flank to the blunt face here (x), back from the snout. */
export const FACE_X = 164;

/** The hexagonal plates: their radius and the grid's offset. */
export const PLATE_R = 21;

export const EYE = { x: 132, y: -52 } as const;
export const EYE_R = 12.5;

/** The small puckered mouth, shut, low on the snout. */
export const MOUTH = { x: 206, y: 36 } as const;

/** The gill slit, a short curve just ahead of the pectoral. */
export const GILL: readonly Pt[] = [{ x: 104, y: -4 }, { x: 100, y: 10 }, { x: 101, y: 24 }];

/** Where the fins root, on the body. */
export const PEC_ROOT = { x: 96, y: 14 } as const;
export const DORSAL_ROOT = { x: -66, y: -74 } as const;
export const ANAL_ROOT = { x: -66, y: 76 } as const;
export const TAIL_ROOT = { x: -118, y: 0 } as const;
