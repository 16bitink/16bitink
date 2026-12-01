/**
 * Geometry tied to bearink's cut-outs (kept apart from art.ts, which imports the PNGs, so the tests can read it).
 * #173's story (bearfish/story.ts) places everything; only what depends on the new pictures is set here.
 */

/** Screen px per cut-out px. The ink sheets are cut at the painted sheets' size (art/cut.py scales them 2x), so #173's scale fits. */
export const BEAR_SCALE = 1.62;

/**
 * The grab pose's right paw and wrist (ellipses [x, y, rx, ry] in grab.png pixels, measured on bearink's cut-out),
 * drawn again over the fish's tail and lower fin so he holds it; the fish's head stays in front of his left paw,
 * so its face and mouth show.
 */
export const PAWS: readonly (readonly [number, number, number, number])[] = [[392, 66, 46, 58], [404, 128, 40, 34]];

/** Where the bear's mouth is, roughly, for the bubble's tail. */
export const BEAR_MOUTH = { x: 556, y: 1040 } as const;
