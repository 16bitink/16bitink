import type { Pt } from '../../../src/art/pen';
import { clamp01, lerp, ramp, smooth, window01 } from '../short';
import { LUNGE_FACE, paintingPoint, type Placed } from './art/paintings';
import { LOOP_S, wordAt } from './words';

/**
 * The choreography of "this fish eats birds hundreds of feet down", every
 * beat a pure function of loop time, timed from the narrator's words
 * (words.ts). One mood a beat:
 *
 * - hook (0 – 3.3 s, shock): deep dark water, the goosefish's giant gape
 *   filling the width, a dovekie upright in it, back up.
 * - boat (– 4.72, working-boat documentary): a grey winter sea, the gillnet
 *   boat with two fishermen on deck; "south of Cape Cod".
 * - haul (– 7.48): on deck, the two hauling the net; the camera pans to a
 *   third holding up a goosefish ("goosefish", then "a.k.a. monkfish").
 * - burp (– 10.12, wow): the goosefish on the deck puffs up and burps out a
 *   surprised dovekie, clean ("dovekie").
 * - count (– 12.75, wow): 14 dovekies pop up ("14 birds"), then a small
 *   goosefish pops up round each one and it's in the gape ("in 14 fish").
 * - puzzle (– 15.33, puzzled): a cross-section: the dovekie floating at the
 *   surface, the goosefish on the seabed 276–491 ft down; question marks.
 * - idea (– 16.48): a scientist pops in; a dashed arrow climbs from the fish
 *   to the bird on "goosefish swims".
 * - lunge (– 17.56, thrill): looking up from below, the goosefish rockets up
 *   out of the dark, mouth open, at the dovekie on the surface ("!").
 * - grab (– 18.94): a flash and spray: the gulp, at the surface this time.
 * - watch (– 21.55, cheeky): the goosefish on the seabed watching the birds
 *   at the surface through tiny binoculars; a glint on "bird-watching".
 * - back (– 22.5): "and then": the camera rushes in on it as the water goes
 *   dark, and the loop cuts to frame 1's gulp.
 */

export { LOOP_S };

export const wrap = (t: number): number => ((t % LOOP_S) + LOOP_S) % LOOP_S;

export const AT = {
  birds: wordAt('BIRDS'),
  hundreds: wordAt('hundreds'),
  fishermen: wordAt('Fishermen'),
  south: wordAt('south'),
  cape: wordAt('Cape'),
  pulled: wordAt('pulled'),
  goosefish: wordAt('goosefish'),
  monkfish: wordAt('monkfish'),
  found: wordAt('found'),
  dovekies: wordAt('dovekies'),
  fourteen: wordAt('FOURTEEN'),
  fish14: wordAt('fourteen', 11),
  how: wordAt('how'),
  seabed: wordAt('seabed'),
  scientists: wordAt('Scientists'),
  goose2: wordAt('goosefish', 15),
  swims: wordAt('swims'),
  up: wordAt('UP', 16),
  grabs: wordAt('grabs'),
  surface: wordAt('surface'),
  ugliest: wordAt('ugliest'),
  watching: wordAt('bird-watching'),
  andThen: wordAt('and', 21),
  then: wordAt('then', 21),
} as const;

export type ShotName = 'hook' | 'boat' | 'haul' | 'burp' | 'count' | 'puzzle' | 'idea' | 'lunge' | 'grab' | 'watch' | 'back';

/** Where each shot starts: hard cuts in the pauses between words, never a crossfade between two drawings. */
export const CUTS = {
  boat: 3.3,
  haul: 4.72,
  burp: 7.48,
  count: 10.12,
  puzzle: 12.75,
  idea: 15.33,
  lunge: 16.48,
  grab: 17.56,
  watch: 18.94,
  back: 21.55,
} as const;

const ORDER: readonly ShotName[] = ['boat', 'haul', 'burp', 'count', 'puzzle', 'idea', 'lunge', 'grab', 'watch', 'back'];

export function shotAt(t: number): ShotName {
  const u = wrap(t);
  let shot: ShotName = 'hook';
  for (const s of ORDER) if (u >= CUTS[s as keyof typeof CUTS]) shot = s;
  return shot;
}

// ---------------------------------------------------------------- the hook (frame 1)

/** The gulp painting: its scale in frame 1 makes the gape about 80% of the frame's width. */
export const GULP_K = 0.62;

/** Frame 1's gulp: a slow push in and a gentle bob, the same pose at t = 0 whatever came before. */
export function hookGulp(t: number): Placed {
  const u = clamp01(wrap(t) / CUTS.boat);
  return { key: 'gulp', x: 540, y: 800 - 10 * Math.sin(u * Math.PI), k: GULP_K * (1 + 0.05 * smooth(u)), rot: 0.012 * Math.sin(u * Math.PI * 2) };
}

/** The gulp again at the surface after the lunge: bursting up a little, then settling. */
export function grabGulp(t: number): Placed {
  const u = wrap(t) - CUTS.grab;
  const rise = smooth(clamp01(u / 0.5));
  return { key: 'gulp', x: 540, y: 900 - 70 * rise, k: 0.58 + 0.03 * rise, rot: -0.03 * (1 - rise) };
}

// ---------------------------------------------------------------- the boat and the deck

export const SEA_HORIZON = 820;

/** The boat riding the swell (screen anchor at its waterline), and its two fishermen on deck. */
export function boatAt(t: number): { readonly boat: Placed; readonly crew: Placed } {
  const u = wrap(t);
  const boat: Placed = { key: 'boat', x: 520 + 22 * (u - CUTS.boat), y: 1050 + 10 * Math.sin(u * 2.2), k: 0.68, rot: 0.025 * Math.sin(u * 1.7) };
  const deck = paintingPoint(boat, { x: 470, y: 372 });
  return { boat, crew: { key: 'haulers', x: deck.x, y: deck.y, k: 0.17, rot: boat.rot } };
}

/** The deck shot's camera: world x at the frame's left edge; pans from the haulers to the holder on "goosefish". */
export function deckCam(t: number): number {
  return lerp(0, 860, ramp(wrap(t), AT.goosefish - 0.25, AT.goosefish + 0.2));
}

/** The deck shot's figures in world px (the camera subtracts deckCam). */
export function deckFigures(t: number): { readonly haulers: Placed; readonly holder: Placed } {
  const u = wrap(t);
  const heave = Math.max(0, Math.sin((u - CUTS.haul) * 7));
  return {
    haulers: { key: 'haulers', x: 470, y: 1460 - 14 * heave, k: 0.8, rot: -0.02 * heave },
    holder: { key: 'holder', x: 1410, y: 1470 - 18 * window01(u, AT.goosefish + 0.1, AT.goosefish + 0.6, 0.2), k: 0.92 },
  };
}

// ---------------------------------------------------------------- the burp

/** When the fish burps the bird out. */
export const BURP_AT = AT.found + 0.28;

/** The goosefish on the deck, front on: puffing its cheeks on "found", jolting on the burp. */
export function burpFish(t: number): Placed {
  const u = wrap(t);
  const puff = ramp(u, AT.found - 0.1, BURP_AT) * (1 - ramp(u, BURP_AT, BURP_AT + 0.12));
  const jolt = Math.exp(-Math.max(0, u - BURP_AT) * 9) * (u >= BURP_AT ? 1 : 0);
  return { key: 'grumpy', x: 540, y: 1010 + 20 * jolt, k: 0.95, squash: 1 + 0.08 * puff - 0.06 * jolt };
}

/** The surprised dovekie popping out of the mouth on the burp and landing above the fish's head; null before. */
export function burpBird(t: number): Placed | null {
  const u = wrap(t);
  if (u < BURP_AT) return null;
  const v = clamp01((u - BURP_AT) / 0.42);
  const pop = 1 - (1 - v) ** 3;
  const over = Math.sin(v * Math.PI) * 0.12;
  const mouth = { x: 540, y: 1010 };
  const land = { x: 600, y: 650 };
  return {
    key: 'dkSurprised',
    x: lerp(mouth.x, land.x, pop),
    y: lerp(mouth.y + 120, land.y, pop) - 90 * Math.sin(v * Math.PI),
    k: 0.4 * (0.3 + 0.7 * pop + over),
    rot: 0.4 * (1 - pop),
  };
}

/** The burp's puff cloud: 0..1 age while it shows, -1 otherwise. */
export const puffAt = (t: number): number => {
  const age = (wrap(t) - BURP_AT) / 0.7;
  return age >= 0 && age < 1 ? age : -1;
};

// ---------------------------------------------------------------- 14 birds in 14 fish

export const COUNT = 14;

/** Rows of 5, 5 and 4: each slot's bird, then the small gulp (gape anchor) that swallows it. */
export const SLOTS: readonly Pt[] = Array.from({ length: COUNT }, (_, i) => {
  const row = i < 5 ? 0 : i < 10 ? 1 : 2;
  const col = i - row * 5;
  const n = row < 2 ? 5 : 4;
  return { x: 540 + (col - (n - 1) / 2) * 200, y: 570 + row * 235 };
});

/** How far each bird and each fish has popped in (0..1, overshooting a little). */
export function countPop(t: number, i: number): { readonly bird: number; readonly fish: number } {
  const u = wrap(t);
  const pop = (t0: number): number => {
    const v = clamp01((u - t0) / 0.2);
    return v <= 0 ? 0 : v >= 1 ? 1 : 1 - (1 - v) ** 2 + Math.sin(v * Math.PI) * 0.25;
  };
  return { bird: pop(AT.fourteen + i * 0.045), fish: pop(AT.fish14 + i * 0.04) };
}


// ---------------------------------------------------------------- the cross-section

export const SECTION = { surface: 380, seabed: 1130 } as const;

export function sectionBird(t: number): Placed {
  const u = wrap(t);
  return { key: 'dkFloat', x: 720 + 6 * Math.sin(u * 2), y: SECTION.surface + 4 + 4 * Math.sin(u * 3), k: 0.27, rot: 0.04 * Math.sin(u * 3) };
}

export function sectionFish(t: number): Placed {
  const u = wrap(t);
  return { key: 'rest', x: 330, y: SECTION.seabed + 30, k: 0.44, rot: 0.01 * Math.sin(u * 1.3) };
}

/** The puzzle's marks: the big "?" over the fish on "how", a small one by the bird, the depth on "hundreds"-style numbers. */
export function puzzleMarks(t: number): { readonly fishQ: number; readonly birdQ: number; readonly depth: number } {
  const u = wrap(t);
  const on = shotAt(u) === 'puzzle';
  return {
    fishQ: on ? ramp(u, AT.how, AT.how + 0.2) : 0,
    birdQ: on ? ramp(u, AT.how + 0.45, AT.how + 0.65) : 0,
    depth: on ? ramp(u, CUTS.puzzle + 0.15, CUTS.puzzle + 0.45) : 0,
  };
}

/** The idea beat: the scientist popping up from below the frame, and the dashed arrow climbing from fish to bird. */
export function ideaAt(t: number): { readonly sci: number; readonly arrow: number } {
  const u = wrap(t);
  if (shotAt(u) !== 'idea') return { sci: 0, arrow: 0 };
  return { sci: ramp(u, CUTS.idea, CUTS.idea + 0.3), arrow: ramp(u, AT.goose2, CUTS.lunge - 0.05) };
}

// ---------------------------------------------------------------- the lunge and the grab

export const LUNGE_SURFACE = 430;

/** The dovekie on the surface above the lunge, bobbing, startled as the fish nears. */
export function lungeBird(t: number): Placed {
  const u = wrap(t);
  const start = Math.max(0, u - (AT.up + 0.2));
  return { key: 'dkFloat', x: 560 + 5 * Math.sin(u * 3), y: LUNGE_SURFACE + 4 * Math.sin(u * 4), k: 0.42, rot: -0.12 * clamp01(start / 0.15) + 0.03 * Math.sin(u * 4) };
}

/** The goosefish rocketing up from the dark: the gape turned to face straight up, accelerating to just under the bird. */
export function lungeFish(t: number): Placed {
  const u = clamp01((wrap(t) - CUTS.lunge) / (CUTS.grab - CUTS.lunge));
  const s = u * u * (1.6 - 0.6 * u);
  const sway = 0.06 * Math.sin(u * Math.PI * 4) * (1 - u);
  return { key: 'lunge', x: lerp(470, 560, s), y: lerp(2350, LUNGE_SURFACE + 90, s), k: 0.95, rot: -Math.PI / 2 - LUNGE_FACE + sway };
}

/** The startled "!" over the dovekie in the lunge. */
export const lungeBang = (t: number): number => window01(wrap(t), AT.up + 0.2, CUTS.grab, 0.06);

/** A white flash on the grab. */
export function flashAt(t: number): number {
  const u = wrap(t);
  return u >= CUTS.grab && u < CUTS.grab + 0.35 ? 0.75 * (1 - (u - CUTS.grab) / 0.35) : 0;
}

// ---------------------------------------------------------------- bird-watching and back to frame 1

export const WATCH = { surface: 340, seabed: 1210 } as const;

/** The binoculars goosefish: still and smug while watching, then the camera rushes in on "and then". */
export function watchFish(t: number): Placed {
  const u = wrap(t);
  const rush = ramp(u, CUTS.back, LOOP_S) ** 1.6;
  return { key: 'binoculars', x: 540 + 6 * Math.sin(u * 1.4), y: lerp(860, 980, rush), k: lerp(1.05, 2.3, rush), rot: 0.025 * Math.sin(u * 1.4) };
}

/** Three dovekies floating at the surface far above, being watched. */
export function watchBirds(t: number): readonly Placed[] {
  const u = wrap(t);
  return [
    { x: 250, k: 0.13, p: 0 }, { x: 560, k: 0.11, p: 1.7 }, { x: 860, k: 0.12, p: 3.1 },
  ].map((b) => ({ key: 'dkFloat' as const, x: b.x + 4 * Math.sin(u * 1.5 + b.p), y: WATCH.surface + 3 * Math.sin(u * 2.5 + b.p), k: b.k, flip: b.p > 1 && b.p < 2 }));
}

/** The glint on the binoculars' lens on "bird-watching". */
export const glintAt = (t: number): number => window01(wrap(t), AT.watching, AT.watching + 0.6, 0.15);

// ---------------------------------------------------------------- labels

export const placeAt = (t: number): number => window01(wrap(t), AT.south, CUTS.haul, 0.15);
export const gooseTagAt = (t: number): number => (shotAt(t) === 'haul' ? ramp(wrap(t), AT.goosefish + 0.15, AT.goosefish + 0.35) : 0);
export const monkTagAt = (t: number): number => (shotAt(t) === 'haul' ? ramp(wrap(t), AT.monkfish, AT.monkfish + 0.2) : 0);
export const dovekieTagAt = (t: number): number => (shotAt(t) === 'burp' ? ramp(wrap(t), AT.dovekies, AT.dovekies + 0.2) : 0);

/** The count's labels: "14 birds" once they're up, "in 14 fish" once the fish are. */
export function countTags(t: number): { readonly birds: number; readonly fish: number } {
  const u = wrap(t);
  if (shotAt(u) !== 'count') return { birds: 0, fish: 0 };
  return { birds: ramp(u, AT.fourteen + 0.3, AT.fourteen + 0.5), fish: ramp(u, AT.fish14 + 0.3, AT.fish14 + 0.5) };
}

// ---------------------------------------------------------------- mood

export interface Mood {
  /** Golden light. */
  readonly warm: number;
  /** Cool, nervous blue-grey. */
  readonly cool: number;
  /** Dark edges. */
  readonly vignette: number;
}

const MOODS: Readonly<Record<ShotName, Mood>> = {
  hook: { warm: 0, cool: 0.2, vignette: 0.7 },
  boat: { warm: 0, cool: 0.55, vignette: 0.3 },
  haul: { warm: 0.05, cool: 0.4, vignette: 0.25 },
  burp: { warm: 0.4, cool: 0, vignette: 0.15 },
  count: { warm: 0.35, cool: 0, vignette: 0.1 },
  puzzle: { warm: 0, cool: 0.6, vignette: 0.35 },
  idea: { warm: 0.15, cool: 0.3, vignette: 0.3 },
  lunge: { warm: 0, cool: 0.25, vignette: 0.55 },
  grab: { warm: 0.2, cool: 0, vignette: 0.3 },
  watch: { warm: 0.35, cool: 0, vignette: 0.2 },
  back: { warm: 0.35, cool: 0, vignette: 0.2 },
};

/** The mood at t: one per shot; "and then" drains the bird-watching gold into frame 1's dark. */
export function moodAt(t: number): Mood {
  const u = wrap(t);
  const shot = shotAt(u);
  if (shot !== 'back') return MOODS[shot];
  const v = ramp(u, CUTS.back, LOOP_S);
  const [a, b] = [MOODS.back, MOODS.hook];
  return { warm: lerp(a.warm, b.warm, v), cool: lerp(a.cool, b.cool, v), vignette: lerp(a.vignette, b.vignette, v) };
}

/** How dark the water is in the bird-watching shot: 0 sunny, 1 frame 1's deep (it darkens on "and then"). */
export const watchDarkAt = (t: number): number => ramp(wrap(t), CUTS.back, LOOP_S);
