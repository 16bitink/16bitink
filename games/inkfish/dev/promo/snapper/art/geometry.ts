/**
 * Landmarks on the painted cut-outs (art/cut.py prints where each was cut from its sheet), in their own pixels.
 * The river scenes use hero-open's pixels as world px, so these are also where things sit in the world.
 */

export interface Pt {
  readonly x: number;
  readonly y: number;
}

/** hero-open.png: 988 x 868, the turtle face-on with its jaws wide. */
export const HERO = {
  width: 988,
  height: 868,
  /** Where the painted lure grew from the tongue, just behind the lower beak's tip (the drawn lure roots here). */
  lureRoot: { x: 317, y: 632 },
  /** The middle of the open mouth. */
  mouth: { x: 320, y: 478 },
  /** The mouth's opening, as an ellipse: centre and radii. */
  mouthRx: 118,
  mouthRy: 175,
  /** The tongue's surface, inside the lower jaw (the chalk outline goes round it). */
  tongue: { x: 320, y: 592 },
  tongueRx: 112,
  tongueRy: 52,
  /** The two eyes. */
  eyes: [{ x: 240, y: 285 }, { x: 440, y: 285 }] as readonly Pt[],
  /** The beak's tip (the closed turtle's), where burps come out. */
  beak: { x: 320, y: 468 },
  /** Where the claws stand on the riverbed. */
  floorY: 840,
} as const;

/**
 * hero-shut.png drawn here (world px) sits on hero-open's body: from the two panels' phase correlation (the shut
 * panel's painting sits 36 px left and 1 px down of the open one's) and the two cut offsets.
 */
export const SHUT_OFFSET: Pt = { x: 17, y: 6 };

/** scale.png: 482 x 544. The dial's centre and the cream face's radius; the platform's top (where feet stand). */
export const SCALE = { width: 482, height: 544, dial: { x: 340, y: 112 }, dialR: 84, platformY: 402, platformX0: 20, platformX1: 465 } as const;

/** turtle-side.png: 1053 x 421, facing right; its feet's bottom. */
export const TURTLE_SIDE = { width: 1053, height: 421, feetY: 405 } as const;

/** man-hips.png / man-wow.png: about 281 x 544, feet at the bottom. */
export const MAN = { height: 544 } as const;
