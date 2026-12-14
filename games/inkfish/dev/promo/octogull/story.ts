import { BOIL_FPS } from '../../../src/art/textures';
import { clamp01, lerp, ramp } from '../short';
import { LOOP_S, WORDS } from './words';

export { LOOP_S };

/**
 * "An OCTOPUS… catching a seagull!": at the Ogden Point breakwater in
 * Victoria, British Columbia (March 2012), a giant Pacific octopus took a gull
 * sitting on the water and pulled it under; Ginger Morneau's photos showed it.
 * Told by a narrator (words.ts), every beat a pure function of time over LOOP_S:
 *
 *   0     "An OCTOPUS… catching a seagull!" (shock): frame 1, at the waterline:
 *         the octopus's arms round the gull, the gull flapping, splashing.
 *   2.6   "In Victoria, Canada," (calm harbour): the breakwater and its
 *         lighthouse on a postcard, "Ogden Point · March 2012".
 *   3.8   "a gull sat on the water by the breakwater…" (calm): the gull alone,
 *         bobbing at the waterline, the breakwater behind.
 *   6.0   "when an arm came up from below." (creepy): the water goes dark and
 *         an octopus rises under the gull, one arm reaching up.
 *   7.9   "A giant Pacific octopus wrapped it up and pulled it UNDER!"
 *         (dramatic): the grab, the camera pushing in; on "pulled" it sinks
 *         through the surface in a splash; then only rings and bubbles.
 *  12.1   "Seagulls steal everybody's lunch." (cheeky): a flashback panel, a
 *         gull snatching a man's sandwich.
 *  14.1   "This time, the lunch fought back!" (triumph): the octopus holding
 *         the gull up like a prize, a sunburst behind.
 *  16.2   "And nobody believed it…" (mischievous): two doubters, "?"s.
 *  17.8   "until they saw the photos of" (payoff): a woman with a long lens,
 *         a flash, and a print of the photo that zooms into frame 1.
 */

export const BOIL_STEPS = LOOP_S * BOIL_FPS;
export const boilAt = (t: number): number => Math.floor(t * BOIL_FPS + 1e-9) % BOIL_STEPS;
export const wrap = (t: number): number => ((t % LOOP_S) + LOOP_S) % LOOP_S;

/** When a word of the voiceover begins (the nth time it is said). */
export function said(text: string, nth = 1): number {
  const w = WORDS.filter((x) => x.text === text)[nth - 1];
  if (!w) throw new Error(`"${text}" (#${nth}) isn't in the voiceover`);
  return w.start;
}

export const AT = {
  octopus: said('OCTOPUS…'),
  seagull: said('seagull!'),
  in: said('In'),
  victoria: said('Victoria,'),
  gull: said('gull'),
  water: said('water'),
  breakwater: said('breakwater…'),
  when: said('when'),
  arm: said('arm'),
  below: said('below.'),
  a: said('A'),
  giant: said('giant'),
  pacific: said('Pacific'),
  wrapped: said('wrapped'),
  pulled: said('pulled'),
  under: said('UNDER!'),
  seagulls: said('Seagulls'),
  steal: said('steal'),
  lunch: said('lunch.'),
  this: said('This'),
  lunch2: said('lunch'),
  fought: said('fought'),
  back: said('back!'),
  and: said('And'),
  nobody: said('nobody'),
  believed: said('believed'),
  until: said('until'),
  saw: said('saw'),
  photos: said('photos'),
  of: said('of'),
} as const;

// ---------------------------------------------------------------- the shots

export type ShotName = 'hook' | 'harbour' | 'float' | 'arm' | 'grab' | 'gone' | 'steal' | 'fought' | 'doubt' | 'photo';

export const CUTS: Readonly<Record<Exclude<ShotName, 'hook'>, number>> = {
  harbour: AT.in - 0.06,
  float: said('a', 2) - 0.05,
  arm: AT.when - 0.05,
  grab: AT.a - 0.06,
  gone: AT.under + 0.56,
  steal: AT.seagulls - 0.12,
  fought: AT.this - 0.06,
  doubt: AT.and - 0.06,
  photo: AT.until - 0.08,
};

const ORDER: readonly Exclude<ShotName, 'hook'>[] = ['harbour', 'float', 'arm', 'grab', 'gone', 'steal', 'fought', 'doubt', 'photo'];

export interface Shot {
  readonly name: ShotName;
  /** Seconds into the shot. */
  readonly s: number;
}

export function shotAt(t: number): Shot {
  const u = wrap(t);
  if (u < CUTS.harbour) return { name: 'hook', s: u };
  let name: Exclude<ShotName, 'hook'> = 'harbour';
  for (const n of ORDER) if (u >= CUTS[n]) name = n;
  return { name, s: u - CUTS[name] };
}

// ---------------------------------------------------------------- the struggle

/** A wave that repeats a whole number of times per loop, so it is seamless at the loop point. */
const cyc = (t: number, perLoop: number, phase = 0): number => Math.sin((2 * Math.PI * perLoop * t) / LOOP_S + phase);

/** Flaps per loop: 50 in 19.5 s, about 2.6 a second. */
export const FLAPS = 50;

export interface Struggle {
  /** Screen px and radians the gull-and-octopus shake by. */
  readonly dx: number;
  readonly dy: number;
  readonly rot: number;
  /** 1 wings up as painted .. ~0.6 beaten down. */
  readonly flap: number;
}

/** The fight at the surface: a shake and the gull's wingbeat (`t` may be negative: the print before the loop point). */
export function struggleAt(t: number, strength = 1): Struggle {
  const beat = 0.5 - 0.5 * Math.cos((2 * Math.PI * FLAPS * t) / LOOP_S);
  return {
    dx: strength * (5 * cyc(t, 25) + 2.5 * cyc(t, 61, 1.3)),
    dy: strength * (4 * cyc(t, 33, 0.4) + 2 * cyc(t, 50, 2.1)),
    rot: strength * (0.018 * cyc(t, 19, 0.7) + 0.008 * cyc(t, 47)),
    flap: 1 - 0.42 * beat * strength,
  };
}

/** Screen px the grab has sunk below its place at the surface (the pull under). */
export const sinkAt = (t: number): number => {
  const u = wrap(t);
  if (u < AT.pulled || u >= CUTS.gone) return 0;
  const k = clamp01((u - AT.pulled) / (CUTS.gone - AT.pulled));
  return 980 * k * k * k;
};

/** 0 .. 1: the big splash as it goes under. */
export const splashAt = (t: number): number => {
  const u = wrap(t);
  const at = AT.under - 0.05;
  return u >= at && u < at + 1.2 ? (u - at) / 1.2 : 0;
};

/** 0 .. 1: how far the octopus has risen under the floating gull. */
export const riseAt = (t: number): number => ramp(wrap(t), CUTS.arm, AT.below - 0.2);

/** 0 .. 1: the creepy dark over the water as the arm comes up. */
export const darkAt = (t: number): number => {
  const u = wrap(t);
  if (u < CUTS.arm - 0.2 || u >= CUTS.gone) return 0;
  if (u < CUTS.grab) return 0.75 * ramp(u, CUTS.arm - 0.2, AT.arm);
  return lerp(0.5, 0.3, ramp(u, CUTS.grab, CUTS.grab + 0.6));
};

export interface Cam {
  readonly zoom: number;
  readonly cx: number;
  readonly cy: number;
}

export const BASE_CAM: Cam = { zoom: 1, cx: 540, cy: 960 };

/** The camera on the waterline set (hook, float, arm, grab, gone). */
export function camAt(t: number): Cam {
  const u = wrap(t);
  const shot = shotAt(u);
  switch (shot.name) {
    case 'float':
      return { zoom: lerp(1.04, 1.1, shot.s / 2.2), cx: 560, cy: 960 };
    case 'arm':
      // Tilting down to show what is coming up.
      return { zoom: lerp(1.0, 0.86, ramp(u, CUTS.arm, AT.below)), cx: 560, cy: lerp(960, 1150, ramp(u, CUTS.arm, AT.below)) };
    case 'grab': {
      // Close on the octopus's face for "A giant Pacific octopus", out to the whole fight on "wrapped it up".
      const out = ramp(u, AT.wrapped - 0.12, AT.wrapped + 0.35);
      const pulse = 0.05 * Math.max(0, 1 - Math.abs(u - AT.wrapped - 0.4) / 0.25);
      const close = lerp(1.42, 1.55, ramp(u, CUTS.grab, AT.wrapped));
      return { zoom: lerp(close, 1.0, out) + pulse, cx: lerp(520, 540, out), cy: lerp(870, 960, out) + 0.4 * sinkAt(u) };
    }
    default:
      return BASE_CAM;
  }
}

/** 0 .. 1: the white flash of the camera on "photos". */
export const flashAt = (t: number): number => {
  const u = wrap(t);
  const at = AT.photos - 0.02;
  return u >= at && u < at + 0.3 ? 1 - (u - at) / 0.3 : 0;
};

export interface Print {
  /** Size of the photo (1 = the full frame), its turn and its centre on screen. */
  readonly k: number;
  readonly rot: number;
  readonly x: number;
  readonly y: number;
  /** 0 .. 1: how far it has dropped in. */
  readonly drop: number;
}

/** The print of the photo, dropping in after the flash and zooming into frame 1 by the loop point. */
export const PRINT_AT = AT.photos + 0.12;
export const ZOOM_AT = AT.of - 0.08;

export function printAt(t: number): Print | null {
  const u = wrap(t);
  if (u < PRINT_AT) return null;
  const drop = ramp(u, PRINT_AT, PRINT_AT + 0.22);
  const z = ramp(u, ZOOM_AT, LOOP_S - 0.1);
  const k0 = 0.5;
  return {
    k: lerp(k0 * lerp(1.25, 1, drop), 1, z),
    rot: lerp(-0.09, 0, z),
    x: lerp(560, 540, z),
    y: lerp(lerp(1040, 900, drop), 960, z),
    drop,
  };
}

/** 0 .. 1: the "?"s over the doubters. */
export const askAt = (t: number): number => ramp(wrap(t), AT.nobody, AT.nobody + 0.3) * (wrap(t) < CUTS.photo ? 1 : 0);

/** The place label on the postcard. */
export const placeAt = (t: number): number => {
  const u = wrap(t);
  return u >= CUTS.harbour && u < CUTS.float ? ramp(u, AT.victoria, AT.victoria + 0.25) : 0;
};
