/** How far the camera stands and where it may go, so the fish is big enough on a phone and never leaves the picture. Plain numbers, in world units and CSS px. */

/** Half of what the camera sees up and down, for each unit it stands away: the tangent of half its 30 degrees. */
export const HALF = Math.tan(Math.PI / 12);
/** Below this window height the camera comes closer. */
const ROOMY = 560;
const CLOSEST = 0.7;
/** An upright screen is so narrow that the camera steps back to see what comes from the sides. */
const UPRIGHT = 7;

/** How far away to stand, when `far` is right for a laptop. */
export function standAt(far: number, width: number, height: number): number {
  if (height > width) return far + UPRIGHT;
  return far * Math.max(CLOSEST, Math.min(1, height / ROOMY));
}

export interface Margins {
  /** The camera stays this far from the level's sides and floor. */
  readonly side: number;
  readonly floor: number;
  /** How much higher it may go than on a laptop, to show as much above the fish. */
  readonly up: number;
}
/** What half a laptop's picture shows up and down while the fish is small. */
const USUAL = 4.93;
/** The camera looks this far below itself. */
const DROOP = 0.7;
export function margins(z: number, width: number, height: number): Margins {
  const tall = z * HALF;
  return { side: Math.min(9, (tall * width) / height), floor: Math.min(6, tall + DROOP + 0.35), up: Math.max(0, USUAL - tall) };
}
