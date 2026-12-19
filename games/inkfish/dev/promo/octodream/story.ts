import { BOIL_FPS } from '../../../src/art/textures';
import { clamp01, lerp, ramp } from '../short';
import { LOOP_S, TEMPO, WORDS } from './words';

export { LOOP_S };

/**
 * "Watch this octopus… while it SLEEPS": a giant Pacific octopus asleep in
 * its den changes colour (octopuses have quiet sleep, pale, and short bouts
 * of "active sleep" with rapid colour and pattern changes, twitches and eye
 * movements; the brain then looks almost awake, Pophale et al. 2023, Nature;
 * Medeiros et al. 2021; dreaming is a possibility, not proven). Told by a
 * narrator (words.ts); every beat a pure function of time over LOOP_S, a new
 * mood a sentence, cut on single frames:
 *
 *   0      "Watch this octopus… while it SLEEPS." (curious): frame 1, the
 *          octopus huge, curled on a rock in its den, eyes shut, skin mid-flash.
 *   3.2    "It's changing color!" (gasp): a punch-in, the skin cycles.
 *   4.3    "Pale… then dark… then flashing patterns!": near white, deep red-brown, strobing.
 *   7.1    "Scientists say its brain looks almost awake…" (wondering): a glowing
 *          brain and a brain-wave line that goes from slow to busy.
 *   9.7    "maybe it's even DREAMING." a thought bubble; the eye twitches under its lid.
 *   11.9   "Hopefully about crabs," a happy crab in the bubble; "not sharks!"
 *          a shark swoops in, the octopus shivers, flashes and inks.
 *   13.9   "your cat twitches in its sleep…" a sleeping cat twitching.
 *   16.1   "remember, for the real show," stage curtains part on frame 1.
 */

export const wrap = (t: number): number => ((t % LOOP_S) + LOOP_S) % LOOP_S;
export const BOIL_STEPS = LOOP_S * BOIL_FPS;
export const boilAt = (t: number): number => Math.floor(t * BOIL_FPS + 1e-9) % BOIL_STEPS;
/** n whole cycles per loop in radians: anything driven by it loops seamlessly. */
export const cycles = (n: number, t: number): number => (2 * Math.PI * n * t) / LOOP_S;

/** When a word of the voiceover begins, in voice.mp3. */
export function said(text: string, nth = 1): number {
  const w = WORDS.filter((x) => x.text === text)[nth - 1];
  if (!w) throw new Error(`"${text}" (#${nth}) isn't in the voiceover`);
  return w.start / TEMPO;
}

export const AT = {
  watch: said('Watch'),
  sleeps: said('SLEEPS.'),
  its1: said("It's"),
  changing: said('changing'),
  color: said('color!'),
  pale: said('Pale…'),
  dark: said('dark…'),
  then2: said('then', 2),
  flashing: said('flashing'),
  patterns: said('patterns!'),
  scientists: said('Scientists'),
  brain: said('brain'),
  looks: said('looks'),
  almost: said('almost'),
  awake: said('awake…'),
  maybe: said('maybe'),
  dreaming: said('DREAMING.'),
  hopefully: said('Hopefully'),
  crabs: said('crabs,'),
  not: said('not'),
  sharks: said('sharks!'),
  so: said('So'),
  cat: said('cat'),
  twitches: said('twitches'),
  sleep: said('sleep…'),
  remember: said('remember,'),
  forThe: said('for'),
  show: said('show,'),
} as const;

const LEAD = 0.08;
export const CUTS = {
  brain: AT.scientists - LEAD,
  dream: AT.maybe - LEAD,
  cat: AT.so - LEAD,
  stage: AT.remember - LEAD,
} as const;
/** The curtains start to part on "for the real show", and are off screen by this time. */
export const CURTAIN = { open: AT.forThe, gone: AT.forThe + 0.85 } as const;

export type Scene = 'den' | 'brain' | 'dream' | 'cat' | 'stage';

export function sceneAt(t: number): Scene {
  const u = wrap(t);
  if (u < CUTS.brain) return 'den';
  if (u < CUTS.dream) return 'brain';
  if (u < CUTS.cat) return 'dream';
  if (u < CUTS.stage) return 'cat';
  return 'stage';
}

// ---------------------------------------------------------------- the octopus's skin

export type PatternKind = 'bands' | 'spots' | 'mottle' | 'stripes' | 'none';

export interface Skin {
  /** 0 normal red .. 1 near white. */
  readonly pale: number;
  /** 0 normal .. 1 deep red-brown. */
  readonly dark: number;
  readonly pattern: PatternKind;
  /** How strong the pattern shows, 0 .. 1. */
  readonly amount: number;
  /** A phase that moves the pattern (px). */
  readonly drift: number;
  /** Which of the strobe's variants (alternating pattern colours). */
  readonly alt: number;
}

/** Frame 1's skin: a bold banded pattern, caught mid-flash. */
export const FRAME1_SKIN: Skin = { pale: 0, dark: 0, pattern: 'bands', amount: 0.85, drift: 0, alt: 0 };

const CYCLE_KINDS: readonly PatternKind[] = ['bands', 'spots', 'mottle', 'stripes'];
const kindAt = (i: number): PatternKind => CYCLE_KINDS[((i % 4) + 4) % 4]!;
const NO_SKIN: Skin = { pale: 0, dark: 0, pattern: 'none', amount: 0, drift: 0, alt: 0 };

/** The skin at t. Everything that happens before the brain shot is the colour show; later only flickers. */
export function skinAt(t: number): Skin {
  const u = wrap(t);
  const slow = 26 * Math.sin(cycles(1, u));
  if (u < AT.its1) return { ...FRAME1_SKIN, drift: slow };
  if (u < AT.pale) {
    // "It's changing color!": the pattern speeds up and swaps kinds.
    const k = Math.floor((u - AT.its1) * 7);
    return { pale: 0, dark: 0.1 * Math.sin(k), pattern: kindAt(k), amount: 0.95, drift: 90 * (u - AT.its1), alt: k % 2 };
  }
  if (u < AT.dark - 0.04) {
    const p = ramp(u, AT.pale - 0.05, AT.pale + 0.3);
    return { pale: p, dark: 0, pattern: 'none', amount: 0, drift: 0, alt: 0 };
  }
  if (u < AT.then2 + 0.02) {
    const p = ramp(u, AT.dark - 0.04, AT.dark + 0.1);
    return { pale: 1 - p, dark: p, pattern: 'none', amount: 0, drift: 0, alt: 0 };
  }
  if (u < CUTS.brain) {
    // "flashing patterns!": a new pattern about every 0.1 s.
    const k = Math.floor((u - AT.then2) * 10);
    const settle = ramp(u, AT.patterns + 0.3, CUTS.brain);
    return { pale: 0.12 * (k % 2), dark: 0.3 * (1 - settle) * ((k + 1) % 2), pattern: kindAt(k), amount: 1 - 0.5 * settle, drift: 140 * (u - AT.then2), alt: k % 2 };
  }
  if (u < CUTS.dream) {
    // The brain shot: calm, then the skin flickers as the brain "wakes".
    const wake = ramp(u, AT.looks, AT.awake);
    const k = Math.floor((u - AT.brain) * 5);
    return wake > 0.02 ? { pale: 0, dark: 0, pattern: kindAt(k + 1), amount: 0.4 * wake, drift: 60 * u, alt: k % 2 } : NO_SKIN;
  }
  if (u < CUTS.cat) {
    if (u >= AT.sharks - 0.05 && u < AT.sharks + 1.0) {
      const k = Math.floor((u - (AT.sharks - 0.05)) * 12);
      return { pale: k % 2 ? 0.55 : 0, dark: k % 2 ? 0 : 0.7, pattern: k % 2 ? 'stripes' : 'spots', amount: 0.9 * (1 - ramp(u, AT.sharks + 0.5, AT.sharks + 1.0)), drift: 200 * u, alt: k % 2 };
    }
    const k = Math.floor((u - AT.maybe) * 3);
    return { pale: 0, dark: 0, pattern: kindAt(k), amount: 0.28, drift: 40 * u, alt: k % 2 };
  }
  if (u < CUTS.stage) return NO_SKIN;
  // Back to frame 1 by the end of the curtain's opening, so the loop closes.
  const back = ramp(u, CURTAIN.open, CURTAIN.gone + 0.3);
  return { ...FRAME1_SKIN, amount: FRAME1_SKIN.amount * back, drift: slow * back };
}

// ---------------------------------------------------------------- the octopus's pose

export interface OctoPose {
  readonly x: number;
  readonly y: number;
  readonly scale: number;
  readonly angle: number;
  readonly reach: number;
  readonly lid: number;
  readonly gazeX: number;
  readonly gazeY: number;
  readonly brow: number;
  readonly flush: number;
  /** 0 arms as the reach says .. 1 spread wide and coiled in curls (asleep). */
  readonly coil: number;
  /** The mantle's extra lean, rad. */
  readonly lean: number;
}

/** Frame 1: huge, curled on its rock, eyes shut. */
export const FRAME1: OctoPose = { x: 540, y: 1040, scale: 2.5, angle: 0.2, reach: 0.2, lid: 1, gazeX: 0, gazeY: 0, brow: 0, flush: 0, coil: 0.7, lean: 0.3 };

const shake = (u: number, from: number, len: number, amp: number): number => {
  const s = u - from;
  return s < 0 || s > len ? 0 : amp * Math.exp(-5 * s) * Math.sin(70 * s);
};

export function octoAt(t: number): OctoPose {
  const u = wrap(t);
  const breathe = 1 + 0.012 * Math.sin(cycles(8, u));
  const scene = sceneAt(u);
  if (scene === 'den') {
    const push = ramp(u, 0, AT.its1);
    const punch = u >= AT.its1 ? 0.2 * Math.exp(-5 * (u - AT.its1)) : 0;
    const wake = ramp(u, AT.its1, AT.pale);
    return {
      ...FRAME1, scale: FRAME1.scale * breathe * (1 + 0.04 * push + punch), y: FRAME1.y + 24 * push, angle: FRAME1.angle - 0.06 * push,
      flush: 0.5 * wake * (1 - ramp(u, AT.pale, AT.pale + 0.2)),
    };
  }
  if (scene === 'brain') {
    const look = ramp(u, AT.scientists, AT.brain);
    return { ...FRAME1, x: 540, y: 1290, scale: 1.9 * breathe, angle: 0.15, coil: 0.8, reach: 0.04, lid: 1, gazeX: 0.3 * look, flush: 0.1 };
  }
  if (scene === 'dream') {
    const twitch = Math.sin(u * 23) * 0.5 + Math.sin(u * 9.7);
    const shiver = u >= AT.sharks - 0.05 ? shake(u, AT.sharks - 0.05, 1.0, 14) : 0;
    const scared = ramp(u, AT.not, AT.sharks + 0.1);
    // Rapid little twitches of the head while it dreams (active sleep).
    const rem = u > AT.maybe && u < AT.not ? 3 * Math.max(0, Math.sin(u * 5.3)) ** 6 * Math.sin(u * 61) : 0;
    const happy = ramp(u, AT.crabs, AT.crabs + 0.3) * (1 - scared);
    return {
      ...FRAME1, x: 700 + shiver + rem, y: 1210, scale: 1.45 * breathe, coil: 0.8 * (1 + 0.04 * scared), angle: 0.05 + 0.04 * happy * Math.sin(u * 5), reach: 0.04 + 0.1 * happy,
      lid: 1, gazeX: 0.8 * Math.sin(u * 9) * (u > AT.maybe ? 1 : 0), gazeY: 0.5 * Math.sin(u * 12), brow: 0.5 * scared - 0.4 * happy, flush: 0.2 + 0.5 * scared + twitch * 0.02,
    };
  }
  if (scene === 'cat') return { ...FRAME1, x: 540, y: 1500, scale: 0.2, lid: 1 };
  // The stage: the octopus waits in the dark behind the curtains in its frame 1 pose.
  return { ...FRAME1, scale: FRAME1.scale * breathe, y: FRAME1.y + 24 * (1 - ramp(u, CURTAIN.open, CURTAIN.gone + 0.3)), angle: FRAME1.angle - 0.06 * (1 - ramp(u, CURTAIN.open, CURTAIN.gone + 0.3)) };
}

// ---------------------------------------------------------------- the world around it

export interface Mood {
  /** Background wash: top and bottom colours. */
  readonly top: string;
  readonly bottom: string;
  /** A white flash over everything (the payoffs), 0 .. 1. */
  readonly flash: number;
}

const WASH = {
  den: { top: 'rgba(86,150,160,0.88)', bottom: 'rgba(30,70,96,0.94)' },
  pale: { top: 'rgba(226,240,244,0.9)', bottom: 'rgba(170,205,216,0.92)' },
  dark: { top: 'rgba(24,26,52,0.95)', bottom: 'rgba(8,8,22,0.98)' },
  strobeA: { top: 'rgba(224,128,90,0.9)', bottom: 'rgba(120,46,70,0.94)' },
  strobeB: { top: 'rgba(96,170,200,0.9)', bottom: 'rgba(40,60,130,0.94)' },
  lab: { top: 'rgba(34,48,92,0.94)', bottom: 'rgba(12,18,44,0.98)' },
  dream: { top: 'rgba(154,128,200,0.92)', bottom: 'rgba(70,56,130,0.95)' },
  nightmare: { top: 'rgba(40,24,60,0.95)', bottom: 'rgba(12,8,28,0.98)' },
  room: { top: 'rgba(240,184,120,0.9)', bottom: 'rgba(190,110,70,0.92)' },
  stage: { top: 'rgba(30,14,22,0.96)', bottom: 'rgba(8,4,10,0.98)' },
} as const;
export type WashId = keyof typeof WASH;
export const washOf = (id: WashId): { top: string; bottom: string } => WASH[id];

/** Which wash lies behind each beat. */
export function washAt(t: number): WashId {
  const u = wrap(t);
  switch (sceneAt(u)) {
    case 'den':
      if (u < AT.pale) return 'den';
      if (u < AT.dark - 0.04) return 'pale';
      if (u < AT.then2 + 0.02) return 'dark';
      if (u < CUTS.brain) return Math.floor((u - AT.then2) * 10) % 2 ? 'strobeB' : 'strobeA';
      return 'den';
    case 'brain':
      return 'lab';
    case 'dream':
      return u >= AT.not ? 'nightmare' : 'dream';
    case 'cat':
      return 'room';
    default:
      // The curtains part on the den itself.
      return 'den';
  }
}

/** A white flash on the payoffs. */
export function moodFlash(t: number): number {
  const u = wrap(t);
  const pop = (at: number, k: number): number => (u >= at ? k * Math.exp(-9 * (u - at)) : 0);
  return Math.max(pop(AT.its1, 0.35), pop(AT.pale, 0.3), pop(AT.dark, 0.18), pop(AT.dreaming - 0.05, 0.25), pop(AT.sharks - 0.05, 0.4), pop(AT.twitches, 0.2));
}

// ---------------------------------------------------------------- the brain shot

/** The brain icon pops on "brain" and glows brighter as the line goes busy. */
export function brainAt(t: number): { pop: number; glow: number } {
  const u = wrap(t);
  if (sceneAt(u) !== 'brain') return { pop: 0, glow: 0 };
  const pop = ramp(u, AT.brain - 0.05, AT.brain + 0.22);
  return { pop: pop < 1 ? pop : 1 + 0.08 * Math.exp(-6 * (u - AT.brain - 0.22)) * Math.cos(18 * (u - AT.brain - 0.22)), glow: 0.35 + 0.65 * ramp(u, AT.looks, AT.awake) };
}

/** How busy the brain-wave line is: 0 the slow wave of quiet sleep .. 1 the jagged line of a waking brain. */
export function busyAt(t: number): number {
  const u = wrap(t);
  return sceneAt(u) === 'brain' ? ramp(u, AT.looks - 0.1, AT.almost + 0.35) : 0;
}

/** The brain-wave line's height at x (0 .. 1 across the panel), given the busy level and time. */
export function waveAt(x: number, busy: number, t: number): number {
  const slow = Math.sin(x * 9 + t * 2.2) * 0.55;
  const jag = Math.sin(x * 61 - t * 31) * 0.35 + Math.sin(x * 27 + t * 17) * 0.3 + Math.sin(x * 113 - t * 47) * 0.2;
  return lerp(slow, jag * 1.35, busy);
}

/** The monitor drops in from above on "Scientists". */
export function panelAt(t: number): number {
  const u = wrap(t);
  return sceneAt(u) === 'brain' ? ramp(u, CUTS.brain, CUTS.brain + 0.35) : 0;
}

// ---------------------------------------------------------------- the dream

/** The thought bubble: grows on "maybe", stays to the cut. */
export function bubbleAt(t: number): number {
  const u = wrap(t);
  return sceneAt(u) === 'dream' ? ramp(u, AT.maybe - 0.05, AT.maybe + 0.4) : 0;
}

/** The crab in the bubble: pops in on "crabs", bounces happily, is pushed out by the shark. */
export function crabAt(t: number): { show: number; bounce: number; out: number } {
  const u = wrap(t);
  if (sceneAt(u) !== 'dream') return { show: 0, bounce: 0, out: 0 };
  return { show: ramp(u, AT.hopefully + 0.1, AT.crabs + 0.2), bounce: Math.abs(Math.sin((u - AT.crabs) * 7)), out: ramp(u, AT.not + 0.1, AT.sharks) };
}

/** The shark's x across the bubble (0 off to the right .. 1 in front) and its snap. */
export function sharkAt(t: number): { come: number; snap: number } {
  const u = wrap(t);
  if (sceneAt(u) !== 'dream') return { come: 0, snap: 0 };
  return { come: ramp(u, AT.not + 0.05, AT.sharks + 0.12), snap: Math.max(0, Math.sin((u - AT.sharks) * 14)) * clamp01((u - AT.sharks) * 8) * (1 - ramp(u, AT.sharks + 0.6, AT.sharks + 0.9)) };
}

/** The octopus's shock: "!" over its head and sweat drops. */
export function shockAt(t: number): number {
  const u = wrap(t);
  return sceneAt(u) === 'dream' ? ramp(u, AT.sharks - 0.02, AT.sharks + 0.15) : 0;
}

/** The ink burst after the shark's coming in. */
export const INK_AT = AT.sharks + 0.12;
export const inkSince = (t: number): number => {
  const u = wrap(t);
  return sceneAt(u) === 'dream' && u >= INK_AT ? u - INK_AT : -1;
};

// ---------------------------------------------------------------- the cat

/** The cat's twitches: the paw jerks, the ear flicks, the whiskers quiver; strongest on "twitches". */
export function catAt(t: number): { paw: number; ear: number; whisk: number; breath: number; hop: number } {
  const u = wrap(t);
  const breath = Math.sin(cycles(8, u));
  if (sceneAt(u) !== 'cat') return { paw: 0, ear: 0, whisk: 0, breath, hop: 0 };
  const burst = (at: number, len: number): number => (u >= at && u < at + len ? Math.sin(((u - at) / len) * Math.PI) : 0);
  const big = burst(AT.twitches - 0.05, 0.6);
  const small = burst(AT.cat - 0.4, 0.3) + burst(AT.sleep - 0.4, 0.35);
  return {
    paw: big * Math.sin((u - AT.twitches) * 34) * 0.8 + small * Math.sin(u * 40) * 0.4,
    ear: big * Math.sin((u - AT.twitches) * 29) + small * Math.sin(u * 33) * 0.5,
    whisk: big + small * 0.6,
    breath,
    hop: big * Math.abs(Math.sin((u - AT.twitches) * 17)),
  };
}

// ---------------------------------------------------------------- the stage

/** How far the two curtains have parted (0 shut .. 1 gone). */
export function curtainAt(t: number): number {
  const u = wrap(t);
  if (sceneAt(u) !== 'stage') return 1;
  return ramp(u, CURTAIN.open, CURTAIN.gone);
}
