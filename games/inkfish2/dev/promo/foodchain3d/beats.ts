export const LOOP_S = 12;
/** Moments of the story, in seconds. */
export const BEAT = {
  snap1: 0.4,
  /** The hunter closes on the player, then swallows. */
  grip2: 2.6, snap2: 3, proud: 3.45, dark: 4.75,
  rise: 5.3, grip3: 6.4, snap3: 6.7,
  /** The giant turns to the lens and takes the camera too. */
  turn: 6.9, engulf: 8.1,
  /** Out of the throat, into open water. */
  out: 9.3, spot: 11.05,
} as const;
