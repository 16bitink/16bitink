import type { SfxId } from '../../../src/audio/recipes';
import { clamp01, ramp } from '../short';
import { TEMPO, WORDS, type Word } from './words';

/**
 * "The real Timon eats SCORPIONS!": narrated, a pure function of time,
 * every beat timed from the words. Kalahari meerkats eat scorpions; the
 * adults teach the pups by handing them live scorpions with the stinger
 * bitten off, and pups that practised on live ones all handled a fresh
 * scorpion later (Thornton & McAuliffe, Science 2006). No gore: the stinger
 * comes off with a "snip" and falls away, the tail ends in a clean cap. No
 * numbers, no "immune", and no "Timon" on screen except in the spoken caption.
 *
 *   0     frame 1: a meerkat sat up, huge, a big scorpion in its paws, one
 *         pincer between its jaws, the tail and stinger raised (hook)
 *   2.20  "In the Kalahari, meerkats hunt them for lunch.": red dunes, a
 *         sentry; a meerkat digs, a scorpion pops out, it pounces and sits
 *         up with it on "lunch"
 *   4.64  "But a baby meerkat can't handle one yet…": a small fluffy pup
 *         shrinks back from a scorpion raising its pincers; the light cools
 *   7.22  "so the grown-ups bite off the STINGER, and hand it over, still
 *         alive, to practise on!": an adult bites the stinger off (snip, it
 *         falls away), drops the scorpion in front of the pup; it scuttles;
 *         the pup leans in
 *  11.97  "Scorpion school.": the pup pounces clumsily, nose in the sand,
 *         two adults watching
 *  13.12  "And it works: pups that practised on live ones": three pups each
 *         at a snipped scorpion, warm light swelling
 *  15.80  "ALL handled a fresh scorpion later!": a young meerkat flips a
 *         fresh one (stinger on) into the air and catches it in its jaws
 *  17.68  "Hakuna matata? Not for the scorpion, because": a scorpion at ease
 *         on the sand; meerkat heads pop up all round it, it rears in alarm;
 *         the frame-1 shot opens out of it by the loop point
 */
export const LOOP_S = 21;

export const wrap = (t: number): number => ((t % LOOP_S) + LOOP_S) % LOOP_S;

export const startOf = (i: number): number => WORDS[i]!.start / TEMPO;
export const endOf = (i: number): number => WORDS[i]!.end / TEMPO;

/** Words per caption line, in order (the first two are the hook, on screen together). */
export const LINE_WORDS: readonly number[] = [3, 2, 3, 3, 2, 4, 4, 3, 4, 4, 2, 3, 2, 3, 3, 3, 2, 4, 2, 4, 1];
const FIRST = LINE_WORDS.map((_, i) => LINE_WORDS.slice(0, i).reduce((s, n) => s + n, 0));

export const EATS_AT = startOf(3);
export const SCORPIONS_AT = startOf(4);
export const KALAHARI_AT = startOf(7);
export const MEERKATS_AT = startOf(8);
export const THEM_AT = startOf(10);
export const LUNCH_AT = startOf(12);
export const BABY_AT = startOf(15);
export const CANT_AT = startOf(17);
export const HANDLE_AT = startOf(18);
export const GROWNUPS_AT = startOf(23);
export const BITE_AT = startOf(24);
export const STINGER_AT = startOf(27);
export const HAND_AT = startOf(29);
export const OVER_END = endOf(31);
export const ALIVE_AT = startOf(33);
export const PRACTISE_AT = startOf(35);
export const SCHOOL_AT = startOf(37);
export const WORKS_AT = startOf(41);
export const PUPS_AT = startOf(42);
export const LIVE_AT = startOf(46);
export const ALL_AT = startOf(48);
export const FRESH_AT = startOf(51);
export const SCORPION_AT = startOf(52);
export const LATER_AT = startOf(53);
export const HAKUNA_AT = startOf(54);
export const NOT_AT = startOf(56);
export const BECAUSE_AT = startOf(60);
export const LAST_END = endOf(WORDS.length - 1);

/** The cuts, each just before the first word of its beat. */
export const CUT = {
  hunt: startOf(5) - 0.12,
  pup: startOf(13) - 0.12,
  snip: startOf(21) - 0.12,
  school: startOf(37) - 0.15,
  pups: startOf(39) - 0.12,
  fresh: startOf(48) - 0.12,
  hakuna: startOf(54) - 0.12,
} as const;

/** The frame-1 shot opens out of the last one over the loop's last moments. */
export const IRIS_AT = LOOP_S - 0.62;

export type Scene = 'hook' | 'hunt' | 'pup' | 'snip' | 'school' | 'pups' | 'fresh' | 'hakuna';

export function sceneAt(t: number): Scene {
  const u = wrap(t);
  if (u < CUT.hunt) return 'hook';
  if (u < CUT.pup) return 'hunt';
  if (u < CUT.snip) return 'pup';
  if (u < CUT.school) return 'snip';
  if (u < CUT.pups) return 'school';
  if (u < CUT.fresh) return 'pups';
  if (u < CUT.hakuna) return 'fresh';
  return 'hakuna';
}

/** How much of the frame the hook covers: all of it in its own shot, and a widening circle over the last shot at the end. */
export const irisAt = (t: number): number => {
  const u = wrap(t);
  if (u < CUT.hunt) return 1;
  return u < IRIS_AT ? 0 : clamp01((u - IRIS_AT) / (LOOP_S - IRIS_AT - 0.05));
};

export const pulse = (u: number, at: number, up: number, down: number): number =>
  u < at ? 0 : u < at + up ? Math.sin(((u - at) / up) * Math.PI * 0.5) : Math.max(0, 1 - (u - at - up) / down) ** 2;

// ---------------------------------------------------------------- frame 1

/** The hook's own clock: the loop's end runs into frame 1 (negative before the loop point). */
export const hookClock = (t: number): number => {
  const u = wrap(t);
  return u >= IRIS_AT ? u - LOOP_S : u;
};

export interface HookPose {
  /** The head tugging back on the pincer it holds (radians, − = nose up). */
  readonly tug: number;
  /** The scorpion's struggle (−1 .. 1). */
  readonly wiggle: number;
  readonly zoom: number;
}

export function hookPose(t: number): HookPose {
  const u = hookClock(t);
  const run = (u + 0.62) / (CUT.hunt + 0.62);
  const bite = pulse(u, EATS_AT - 0.06, 0.16, 0.4) + pulse(u, SCORPIONS_AT - 0.06, 0.16, 0.5);
  return { tug: -0.07 * bite - 0.015 * Math.sin(u * 5.5), wiggle: Math.sin(u * 9) * 0.6 + 0.4 * bite, zoom: 1 + 0.04 * run + 0.02 * bite };
}

// ---------------------------------------------------------------- the hunt

/** The digger: scraping (its head bobbing) until the scorpion pops out on "them". */
export const digAt = (t: number): number => {
  const u = wrap(t);
  return u < THEM_AT ? Math.abs(Math.sin((u - CUT.hunt) * 11)) : 0;
};
/** The scorpion coming up out of the sand (0 .. 1) and scuttling off. */
export const emergeAt = (t: number): number => ramp(wrap(t), THEM_AT - 0.2, THEM_AT + 0.1);
/** The pounce: 0 crouched .. 1 landed on it, on "lunch". */
export const huntPounceAt = (t: number): number => ramp(wrap(t), THEM_AT + 0.12, LUNCH_AT - 0.04);
/** Sat up with its catch from "lunch". */
export const caughtAt = (t: number): boolean => wrap(t) >= LUNCH_AT - 0.04;

// ---------------------------------------------------------------- the pup

/** The pup shrinking back on "can't" (0 .. 1), and trembling. */
export const shrinkAt = (t: number): number => ramp(wrap(t), CANT_AT - 0.1, CANT_AT + 0.25);
/** The scorpion's pincers up and a step towards the pup on "handle". */
export const threatAt = (t: number): number => ramp(wrap(t), HANDLE_AT - 0.15, HANDLE_AT + 0.2);
/** The light cooling over the nervous line (0 .. 1). */
export const chillAt = (t: number): number => ramp(wrap(t), CUT.pup, CUT.pup + 0.8);

// ---------------------------------------------------------------- the snip

/** The jaws closing on the stinger, on "bite" (0 open .. 1 shut). */
export const snapAt = (t: number): number => ramp(wrap(t), BITE_AT - 0.05, BITE_AT + 0.1);
/** The stinger off, on "STINGER". */
export const snippedAt = (t: number): boolean => wrap(t) >= STINGER_AT - 0.04;
/** The snip's pop (0 .. 1 .. gone). */
export const popAt = (t: number): number => pulse(wrap(t), STINGER_AT - 0.04, 0.06, 0.35);
/** The stinger falling to the sand (0 .. 1 landed). */
export const tipFallAt = (t: number): number => ramp(wrap(t), STINGER_AT, STINGER_AT + 0.45);
/** The scorpion handed over: 0 in the paws .. 1 on the sand in front of the pup. */
export const dropAt = (t: number): number => ramp(wrap(t), HAND_AT - 0.05, OVER_END + 0.05);
/** The scorpion scuttling about, alive, from "still alive". */
export const aliveAt = (t: number): number => ramp(wrap(t), ALIVE_AT - 0.1, ALIVE_AT + 0.6);
/** The pup leaning in to try, on "practise". */
export const leanAt = (t: number): number => ramp(wrap(t), PRACTISE_AT - 0.1, PRACTISE_AT + 0.4);

// ---------------------------------------------------------------- scorpion school

/** The pup's clumsy pounce: 0 .. 1 landed nose-first in the sand. */
export const schoolPounceAt = (t: number): number => ramp(wrap(t), CUT.school + 0.15, SCHOOL_AT + 0.42);

// ---------------------------------------------------------------- it works

/** The warm light swelling on "works" (0 .. 1). */
export const glowAt = (t: number): number => ramp(wrap(t), WORKS_AT - 0.1, WORKS_AT + 0.4);
/** The young meerkat's flip: 0 on the ground .. 1 caught, from "ALL" to "scorpion". */
export const flipAt = (t: number): number => ramp(wrap(t), ALL_AT - 0.04, SCORPION_AT - 0.02);

// ---------------------------------------------------------------- hakuna matata

/** Head n of the meerkats popping up round the scorpion, staggered from "Not" (0 hidden .. 1 up). */
export const headUpAt = (t: number, n: number): number => {
  const u = wrap(t);
  const at = NOT_AT - 0.06 + n * 0.14;
  return u < at ? 0 : Math.min(1, ramp(u, at, at + 0.14) * 1.08 - pulse(u, at + 0.14, 0.05, 0.2) * 0.08);
};
/** The scorpion rearing in alarm as the first head pops up. */
export const alarmAt = (t: number): boolean => wrap(t) >= NOT_AT;
/** The push in on the scorpion over "because" (0 .. 1). */
export const pushAt = (t: number): number => ramp(wrap(t), BECAUSE_AT - 0.1, LOOP_S);

// ---------------------------------------------------------------- the words

export interface Line {
  readonly words: readonly Word[];
  readonly from: number;
  readonly to: number;
}

/** When the hook's words come up over the last of the iris, ready for frame 1. */
const HOOK_FROM = LOOP_S - 0.24;

/** The voiceover cut into phrases, each on screen from its first word until the next takes over. */
export const LINES: readonly Line[] = LINE_WORDS.map((n, i) => {
  const first = FIRST[i]!;
  return {
    words: WORDS.slice(first, first + n),
    from: i === 0 ? 0 : startOf(first),
    to: i + 1 < LINE_WORDS.length ? startOf(FIRST[i + 1]!) : HOOK_FROM,
  };
});

/** The hook's two lines stand together from frame 1, in full, so it works with the sound off. */
export const HOOK_LINES = 2;
export const HOOK_TO = LINES[HOOK_LINES]!.from;

export const hookAlpha = (t: number): number => {
  const u = wrap(t);
  return u < HOOK_TO ? 1 : ramp(u, HOOK_FROM, LOOP_S - 0.04);
};

export const TEXT = {
  hook: { y: 470, gap: 122, size: 128 },
  line: { y: 452, size: 124 },
  credit: { text: 'InkSnake · 16bit.ink', y: 318, size: 40, alpha: 0.8 },
} as const;

/** The line on screen after the hook, and the word being said in it (−1 none yet). */
export function captionAt(t: number): { readonly line: Line; readonly word: number } | null {
  const u = wrap(t);
  const line = LINES.slice(HOOK_LINES).find((l) => u >= l.from && u < l.to);
  if (!line) return null;
  return { line, word: line.words.reduce((now, w, i) => (u >= w.start / TEMPO ? i : now), -1) };
}

/** The word being said in the hook lines, counted through both (−1 none). */
export function hookWord(t: number): number {
  const u = wrap(t);
  return u < HOOK_TO ? WORDS.slice(0, FIRST[HOOK_LINES]!).reduce((now, w, i) => (u >= startOf(i) ? i : now), -1) : -1;
}

// ---------------------------------------------------------------- the sound

export interface SoundCue {
  readonly id: SfxId;
  readonly t: number;
  readonly pitch: number;
  readonly gain: number;
  readonly pan: number;
}

const cue = (id: SfxId, t: number, pitch = 1, gain = 0.5, pan = 0): SoundCue => ({ id, t, pitch, gain, pan });

/**
 * Quiet under the voice, one mood per beat: the crunch of the hook, the
 * digging and the pounce, a tense hiss and a tick for the nervous pup, the
 * snip and the plop of the handover, a comic bump at scorpion school, a win
 * for "it works", the flip and the catch, then a cheeky pop per head.
 */
export const SOUNDS: readonly SoundCue[] = [
  cue('gulp', EATS_AT, 1.3, 0.4),
  cue('nip', SCORPIONS_AT, 1.1, 0.45, 0.2),
  cue('steps', CUT.hunt + 0.1, 1.2, 0.3, -0.2),
  cue('steps', MEERKATS_AT, 1.3, 0.3, -0.2),
  cue('appear', THEM_AT - 0.1, 1.2, 0.3, 0.3),
  cue('pounce', THEM_AT + 0.12, 1.2, 0.45, 0.1),
  cue('nip', LUNCH_AT, 1.2, 0.45),
  cue('strike', HANDLE_AT - 0.1, 1.4, 0.3, 0.3),
  cue('tick', BABY_AT, 0.8, 0.22),
  cue('tick', CANT_AT, 0.8, 0.22),
  cue('squeak', CANT_AT + 0.05, 1.4, 0.3, -0.3),
  cue('nip', STINGER_AT - 0.04, 1.4, 0.55),
  cue('click', STINGER_AT, 1.6, 0.35),
  cue('plop', OVER_END - 0.05, 1.3, 0.45),
  cue('steps', ALIVE_AT, 1.6, 0.3, 0.2),
  cue('pounce', CUT.school + 0.15, 1.4, 0.45, -0.2),
  cue('bump', SCHOOL_AT + 0.42, 1.3, 0.5),
  cue('win', WORKS_AT, 1.1, 0.3),
  cue('appear', PUPS_AT, 1.4, 0.25, -0.3),
  cue('appear', LIVE_AT, 1.6, 0.25, 0.3),
  cue('pounce', ALL_AT, 1.3, 0.4),
  cue('nip', SCORPION_AT, 1.2, 0.45),
  cue('win', LATER_AT, 1.3, 0.25),
  cue('steps', HAKUNA_AT, 0.9, 0.2),
  cue('appear', NOT_AT, 1.5, 0.35, -0.4),
  cue('appear', NOT_AT + 0.14, 1.7, 0.3, 0.4),
  cue('appear', NOT_AT + 0.28, 1.6, 0.3, -0.2),
  cue('appear', NOT_AT + 0.42, 1.8, 0.3, 0.3),
  cue('squeak', NOT_AT + 0.5, 1.2, 0.3),
  cue('growl', BECAUSE_AT, 1.4, 0.3),
];

/** Every value the picture is drawn from at t, by name (each shot's values only while that shot shows). */
export function stateAt(t: number): Readonly<Record<string, number>> {
  const h = hookPose(t);
  const scene = sceneAt(t);
  // Once the frame-1 circle covers the whole frame, the last shot under it no longer shows.
  const on = (s: Scene): number => (scene === s && irisAt(t) < 1 ? 1 : 0);
  return {
    iris: irisAt(t), hookClock: hookClock(t), tug: h.tug, wiggle: h.wiggle, zoom: h.zoom, hook: hookAlpha(t),
    dig: on('hunt') * digAt(t), emerge: on('hunt') * emergeAt(t), huntPounce: on('hunt') * huntPounceAt(t),
    shrink: on('pup') * shrinkAt(t), threat: on('pup') * threatAt(t),
    snap: on('snip') * snapAt(t), pop: on('snip') * popAt(t), tipFall: on('snip') * tipFallAt(t), drop: on('snip') * dropAt(t), lean: on('snip') * leanAt(t),
    schoolPounce: on('school') * schoolPounceAt(t), glow: on('pups') * glowAt(t), flip: on('fresh') * flipAt(t),
    heads: on('hakuna') * [0, 1, 2, 3, 4].reduce((s, n) => s + headUpAt(t, n), 0), push: on('hakuna') * pushAt(t),
  };
}
