import type { SfxId } from '../../../src/audio/recipes';
import { clamp01, lerp, ramp, smooth } from '../short';
import { AWAY_S, BALLS, LIE_LUMPS, reachS, REST_S } from './geometry';
import { TEMPO, WORDS, type Word } from './words';

/**
 * "FOUR golf balls… inside ONE python!": narrated, a pure function of time,
 * every beat timed from the words. (AP, Jan 2008: Nobbys Creek, New South
 * Wales; a couple put four golf balls in their coop to show a hen where to
 * lay; a carpet python of about 80 cm swallowed them; vet Michael Pyne at
 * Currumbin Wildlife Sanctuary removed them surgically and it recovered.)
 * On screen only "New South Wales, Australia", no year, no vet's name, and
 * the surgery only as its result: the balls in a dish, a bandage.
 *
 *   0     frame 1: the carpet python lying on the coop's straw, four round
 *         lumps in a row along it, each bobbing as the hook is said
 *   3.08  "An Australian couple…": the couple at their fence, smiling, two
 *         golf balls in her hand; a small "New South Wales, Australia" tag
 *   3.97  "…put golf balls in their chicken coop,": her hand sets four balls
 *         into the nest box's straw, one by one; the camera pulls back to the coop
 *   5.62  "to show the hens where to lay.": the hen walks up, looks down at
 *         the "eggs" and settles on them (cosy)
 *   7.12  "Then a carpet python slid in, saw four perfect white eggs…": dusk,
 *         the hen gone; the python slides in along the floor, over the box's
 *         front plank, and eyes the four balls, which glint (sneaky)
 *   10.95 "and swallowed every one.": close; gape, snap, gulp, four times,
 *         each ball a lump sliding back down the neck (laugh)
 *   12.47 "But golf balls don't digest.": the lying python again, cold light,
 *         the lumps going nowhere while the light crosses the straw, a "?" (worry)
 *   14.47 "A vet cut them out,": the vet smiling with the four balls in a steel dish
 *   15.42 "and the snake made a FULL recovery!": the python slim again on a
 *         towel, a bandage round its middle, sparkles (triumph)
 *   17.20 "It came for eggs…": back at the nest box, warm and faded like a
 *         memory, the head eyeing the balls (sarcastic)
 *   18.45 "and got": frame 1's lumpy python, into "FOUR golf balls…"
 */
export const LOOP_S = 19.5;

export const wrap = (t: number): number => ((t % LOOP_S) + LOOP_S) % LOOP_S;

export const startOf = (i: number): number => WORDS[i]!.start / TEMPO;
export const endOf = (i: number): number => WORDS[i]!.end / TEMPO;
export const LAST_END = endOf(WORDS.length - 1);

/** How many words each caption line holds, in order (the first two are the hook, on screen together). */
export const LINE_WORDS: readonly number[] = [3, 3, 3, 5, 2, 4, 3, 4, 2, 3, 2, 2, 2, 3, 2, 2, 3, 3, 3, 1, 4, 2];
const FIRST = LINE_WORDS.map((_, i) => LINE_WORDS.slice(0, i).reduce((s, n) => s + n, 0));

export const W = {
  four: 0, an: 6, australian: 7, couple: 8, put: 9, chicken: 14, coop: 15, to: 16, hens: 19, lay: 22,
  then: 23, carpet: 25, slid: 27, saw: 29, fourth: 30, perfect: 31, white: 32, eggs: 33, and: 34, swallowed: 35,
  but: 38, dont: 41, digest: 42, a: 43, vet: 44, cut: 45, and2: 48, snake: 50, full: 53, recovery: 54, it: 55, eggs2: 58, and3: 59,
} as const;

/** The cuts between shots, each just before the first word of its beat. */
export const CUT = {
  couple: startOf(W.an) - 0.07,
  place: startOf(W.put) - 0.05,
  hen: startOf(W.to) - 0.04,
  snake: startOf(W.then) - 0.06,
  swallow: startOf(W.and) - 0.04,
  digest: startOf(W.but) - 0.09,
  vet: startOf(W.a) - 0.06,
  recover: startOf(W.and2) - 0.01,
  eggs: startOf(W.it) - 0.08,
  back: startOf(W.and3) - 0.04,
} as const;

export type Scene = 'hook' | 'couple' | 'nest' | 'digest' | 'vet' | 'recover';
export const SCENES: readonly Scene[] = ['hook', 'couple', 'nest', 'digest', 'vet', 'recover'];

export function sceneAt(t: number): Scene {
  const u = wrap(t);
  if (u < CUT.couple || u >= CUT.back) return 'hook';
  if (u < CUT.place) return 'couple';
  if (u < CUT.digest) return 'nest';
  if (u < CUT.vet) return 'digest';
  if (u < CUT.recover) return 'vet';
  if (u < CUT.eggs) return 'recover';
  return 'nest';
}

/** Which part of the nest story a nest frame belongs to. */
export type NestBeat = 'place' | 'hen' | 'snake' | 'swallow' | 'eggs';
export function nestBeat(t: number): NestBeat {
  const u = wrap(t);
  if (u >= CUT.eggs) return 'eggs';
  if (u >= CUT.swallow) return 'swallow';
  if (u >= CUT.snake) return 'snake';
  if (u >= CUT.hen) return 'hen';
  return 'place';
}

/** The hook picture's own clock: the last beat runs into frame 1 (negative before the loop point). */
export const hookClock = (t: number): number => {
  const u = wrap(t);
  return u >= CUT.back ? u - LOOP_S : u;
};

const pulse = (u: number, at: number, up: number, down: number): number =>
  u < at ? 0 : u < at + up ? Math.sin(((u - at) / up) * Math.PI * 0.5) : Math.max(0, 1 - (u - at - up) / down) ** 2;

// ---------------------------------------------------------------- cameras

export interface Cam {
  /** The world point at the frame's centre, and screen px per world px. */
  readonly x: number;
  readonly y: number;
  readonly zoom: number;
}

/** The lying python's shots: the four lumps across the frame, the head at the right. */
export const HOOK_CAM: Cam = { x: 364, y: 1170, zoom: 3.8 };

export function camAt(t: number): Cam {
  const u = wrap(t);
  const scene = sceneAt(t);
  if (scene === 'hook') {
    // A slow push in, the same at both ends of the loop.
    const c = hookClock(t);
    const p = smooth((c + 1.1) / 4.2);
    return { x: HOOK_CAM.x + 6 * p, y: HOOK_CAM.y, zoom: HOOK_CAM.zoom * (0.985 + 0.03 * p) };
  }
  if (scene === 'digest') return { x: HOOK_CAM.x + 4, y: HOOK_CAM.y + 34, zoom: 3.6 + 0.2 * ramp(u, CUT.digest, CUT.vet) };
  if (scene === 'recover') return { x: 300, y: 1280, zoom: 2.15 + 0.08 * ramp(u, CUT.recover, CUT.eggs) };
  if (scene !== 'nest') return { x: 540, y: 960, zoom: 1 };
  const beat = nestBeat(t);
  if (beat === 'place') {
    // Close on the box while the balls go in, pulling back on "chicken coop".
    const p = ramp(u, startOf(W.chicken) - 0.05, CUT.hen - 0.05);
    return { x: lerp(700, 560, p), y: lerp(980, 930, p), zoom: lerp(1.75, 1.12, p) };
  }
  if (beat === 'hen') return { x: 520, y: 930, zoom: 1.12 + 0.05 * ramp(u, CUT.hen, CUT.snake) };
  if (beat === 'snake') {
    const p = ramp(u, startOf(W.saw) - 0.1, startOf(W.eggs) + 0.3);
    return { x: lerp(470, 640, p), y: lerp(980, 990, p), zoom: lerp(1.05, 1.7, p) };
  }
  if (beat === 'swallow') {
    const p = ramp(u, CUT.swallow, CUT.digest);
    return { x: 640 + 70 * p, y: 995, zoom: 2.05 };
  }
  return { x: 620, y: 990, zoom: 1.85 + 0.08 * ramp(u, CUT.eggs, CUT.back) };
}

// ---------------------------------------------------------------- the hook's lumps

/** Each lump bobs once as the hook is said ("FOUR golf balls…"), left of the head first. */
export const BOB_AT: readonly number[] = [0.24, 0.5, 0.76, 1.02];

/** How much lump `i` is swelling (0..1) at t: a bob on the hook, a nervous wobble in the "don't digest" shot. */
export function lumpBob(i: number, t: number): number {
  const u = wrap(t);
  const scene = sceneAt(t);
  if (scene === 'hook') return pulse(hookClock(t), BOB_AT[i]!, 0.08, 0.28);
  if (scene === 'digest') return 0.35 * pulse(u, startOf(W.dont) + i * 0.09, 0.07, 0.25);
  return 0;
}

/** The "?" over the lumps in the "don't digest" shot. */
export const questionAt = (t: number): number => (sceneAt(t) === 'digest' ? ramp(wrap(t), startOf(W.dont) - 0.05, startOf(W.dont) + 0.15) : 0);

/** The light patch crossing the straw in the "don't digest" shot (0..1): time passing, the lumps still there. */
export const daylightAt = (t: number): number => (sceneAt(t) === 'digest' ? ramp(wrap(t), CUT.digest, CUT.vet) : 0);

// ---------------------------------------------------------------- the nest

/** When the hand sets each ball in the straw. */
export const PLACE_AT: readonly number[] = [startOf(W.put) + 0.2, 4.6, 4.95, 5.3];
const HAND_DOWN = 0.2;
const HAND_LIFT = 300;

export interface HandState {
  /** World px the hand is raised above its ball (0 = the ball touching the straw). */
  readonly lift: number;
  /** Which ball it holds (-1: none in hand). */
  readonly ball: number;
  /** The ball's place it is over. */
  readonly slot: number;
  readonly alpha: number;
}

/** The hand, during the placing beat: down with a ball, up empty, the next ball. */
export function handAt(t: number): HandState {
  const u = wrap(t);
  if (nestBeat(t) !== 'place' || sceneAt(t) !== 'nest') return { lift: 999, ball: -1, slot: 0, alpha: 0 };
  const k = PLACE_AT.reduce((now, at, i) => (u >= at - HAND_DOWN ? i : now), 0);
  const local = u - PLACE_AT[k]!;
  // Down over HAND_DOWN s to the straw, a beat, up over 0.14 s without the ball.
  const lift = local < 0 ? HAND_LIFT * smooth(-local / HAND_DOWN) : HAND_LIFT * smooth((local - 0.04) / 0.14);
  const out = ramp(u, PLACE_AT[3]! + 0.1, PLACE_AT[3]! + 0.3);
  return { lift, ball: local < 0.02 ? k : -1, slot: k, alpha: 1 - out };
}

/** How many balls lie in the straw (the snake eats them in order, the last ones going first from the left). */
export function ballsIn(t: number): readonly boolean[] {
  const u = wrap(t);
  const scene = sceneAt(t);
  if (scene !== 'nest') return [false, false, false, false];
  const beat = nestBeat(t);
  if (beat === 'place') return PLACE_AT.map((at) => u >= at);
  if (beat === 'swallow') return GULP_AT.map((at) => u < at + GULP.snap);
  return [true, true, true, true];
}

export type HenPose = 'walk' | 'look' | 'sit' | 'none';
export interface HenState {
  readonly pose: HenPose;
  readonly x: number;
  readonly bob: number;
}

export const HEN_SIT_AT = startOf(W.lay) - 0.06;
const HEN_STOP = startOf(W.hens) + 0.18;

export function henAt(t: number): HenState {
  const u = wrap(t);
  if (sceneAt(t) !== 'nest' || nestBeat(t) !== 'hen') return { pose: 'none', x: 0, bob: 0 };
  if (u >= HEN_SIT_AT) return { pose: 'sit', x: 0, bob: pulse(u, HEN_SIT_AT, 0.06, 0.2) };
  const walk = clamp01((u - CUT.hen) / (HEN_STOP - CUT.hen));
  const x = lerp(-180, 216, 1 - (1 - walk) ** 1.6);
  if (u < HEN_STOP) return { pose: 'walk', x, bob: Math.abs(Math.sin(u * 14)) };
  return { pose: 'look', x: 216, bob: 0 };
}

/** The four balls' glint on "perfect white", and their warm "egg" glow on "eggs…" (0..1). */
export const glintAt = (t: number): number => {
  const u = wrap(t);
  if (sceneAt(t) !== 'nest') return 0;
  return Math.max(pulse(u, startOf(W.perfect), 0.12, 0.5), pulse(u, startOf(W.white) + 0.1, 0.1, 0.5), pulse(u, startOf(W.eggs2), 0.12, 0.6));
};

// ---------------------------------------------------------------- the python on the slide

/** The swallows: each one's moment, and the phases within it (s after it). */
export const GULP_AT: readonly number[] = [11.04, 11.4, 11.76, 12.12];
export const GULP = { reach: 0.14, snap: 0.2, back: 0.32 } as const;

const SLIDE_FROM = startOf(W.carpet) - 0.1;
const SLIDE_TO = startOf(W.saw) - 0.05;

/** Where the neck's join is along the slide (NaN: no python on screen). */
export function slideS(t: number): number {
  const u = wrap(t);
  if (sceneAt(t) !== 'nest') return Number.NaN;
  const beat = nestBeat(t);
  if (beat === 'place' || beat === 'hen') return Number.NaN;
  if (beat === 'snake') {
    const p = clamp01((u - SLIDE_FROM) / (SLIDE_TO - SLIDE_FROM));
    // Easing to a stop at the box, then creeping the last few px as it stares.
    return lerp(AWAY_S, REST_S, 1 - (1 - p) ** 2.2) - 6 * ramp(u, SLIDE_TO, CUT.swallow);
  }
  if (beat === 'swallow') {
    let s = REST_S - 6;
    GULP_AT.forEach((at, i) => {
      const reach = ramp(u, at - GULP.reach, at);
      s = lerp(s, reachS(i), reach);
    });
    return s;
  }
  return REST_S;
}

/** The jaws open (true) at t: from each gulp's reach until its snap. */
export function gapeAt(t: number): boolean {
  if (sceneAt(t) !== 'nest' || nestBeat(t) !== 'swallow') return false;
  const u = wrap(t);
  return GULP_AT.some((at) => u >= at - GULP.reach * 0.6 && u < at + GULP.snap);
}

/** The lumps in the sliding body: each swallowed ball slides back from behind the head to its place (distances from the join). */
export function slideLumps(t: number): readonly number[] {
  const u = wrap(t);
  if (sceneAt(t) !== 'nest' || nestBeat(t) !== 'swallow') return [];
  return GULP_AT.filter((at) => u >= at + GULP.snap).map((at, i) => {
    const p = smooth((u - at - GULP.snap) / 0.42);
    return lerp(52, 150 + (3 - i) * 84, p);
  });
}

/** The lying python's lumps: four in the hook and "don't digest", none after the vet. */
export const lieLumps = (t: number): readonly number[] => (sceneAt(t) === 'recover' ? [] : LIE_LUMPS);

/** The tongue's flick (0 in .. 1 out). */
export function tongueAt(t: number): number {
  const u = wrap(t);
  const scene = sceneAt(t);
  const flick = (at: number): number => pulse(u, at, 0.07, 0.16);
  if (scene === 'hook') {
    const c = hookClock(t);
    return pulse(c, startOf(4) - 0.05, 0.07, 0.16) + pulse(c, -0.95, 0.07, 0.16);
  }
  if (scene === 'nest') return Math.max(flick(startOf(W.saw)), flick(startOf(W.perfect) + 0.2), flick(startOf(W.eggs) + 0.1), flick(startOf(W.eggs2)));
  if (scene === 'recover') return Math.max(flick(startOf(W.full)), flick(startOf(W.recovery) + 0.35));
  return 0;
}

/** The lying head's lift (radians): up and alert, drooping in the worry shot, perked up at the recovery. */
export function headLiftAt(t: number): number {
  const scene = sceneAt(t);
  if (scene === 'digest') return 0.06 - 0.12 * ramp(wrap(t), startOf(W.dont), startOf(W.digest) + 0.2);
  if (scene === 'recover') return 0.16 + 0.05 * pulse(wrap(t), startOf(W.full), 0.1, 0.4);
  return 0.08;
}

/** The sparkles round the recovered snake and the vet's dish. */
export const sparkleAt = (t: number): number => {
  const u = wrap(t);
  const scene = sceneAt(t);
  if (scene === 'vet') return ramp(u, startOf(W.cut), startOf(W.cut) + 0.2);
  if (scene === 'recover') return ramp(u, startOf(W.full) - 0.05, startOf(W.full) + 0.15);
  return 0;
};

/** The colour of each shot's light: a wash over the picture (rgba), for the mood. */
export function moodAt(t: number): { readonly colour: string; readonly alpha: number } {
  const scene = sceneAt(t);
  if (scene === 'nest') {
    const beat = nestBeat(t);
    if (beat === 'snake' || beat === 'swallow') return { colour: '#1c2a4a', alpha: 0.34 };
    if (beat === 'eggs') return { colour: '#b58a4a', alpha: 0.26 };
    return { colour: '#ffcf80', alpha: 0.08 };
  }
  if (scene === 'digest') return { colour: '#24324a', alpha: 0.36 };
  return { colour: '#ffffff', alpha: 0 };
}

/** The place tag in the couple shot. */
export const placeTagAt = (t: number): number => (sceneAt(t) === 'couple' ? ramp(wrap(t), startOf(W.australian) - 0.05, startOf(W.australian) + 0.15) : 0);

// ---------------------------------------------------------------- the words

export interface Line {
  readonly words: readonly Word[];
  readonly from: number;
  readonly to: number;
}

/** When the hook's words come up again, over the last of "and got". */
export const HOOK_FROM = LOOP_S - 0.24;

export const LINES: readonly Line[] = LINE_WORDS.map((n, i) => {
  const first = FIRST[i]!;
  return {
    words: WORDS.slice(first, first + n),
    from: i === 0 ? 0 : startOf(first) - 0.04,
    to: i + 1 < LINE_WORDS.length ? startOf(FIRST[i + 1]!) - 0.04 : LOOP_S,
  };
});

export const HOOK_LINES = 2;
export const HOOK_TO = LINES[HOOK_LINES]!.from;

export const hookAlpha = (t: number): number => {
  const u = wrap(t);
  return u < HOOK_TO ? 1 : ramp(u, HOOK_FROM, LOOP_S - 0.04);
};

/**
 * The words drawn yellow (indices in WORDS), one or two per phrase. Every word
 * of a phrase shows at full strength from the moment it appears; the yellow
 * stays on these, so the hook reads the same at frame 1 and at the loop point.
 */
export const KEY_WORDS: readonly number[] = [
  0, 4, 7, 10, 11, 15, 19, 22, 25, 26, 27, 30, 33, 35, 36, 39, 40, 41, 44, 45, 50, 53, 54, 58, 60,
];

export const TEXT = {
  hook: { y: 372, gap: 120, size: 116 },
  line: { y: 392, size: 112 },
  tag: { y: 520, size: 54 },
} as const;

export function captionAt(t: number): { readonly line: Line; readonly word: number } | null {
  const u = wrap(t);
  const line = LINES.slice(HOOK_LINES).find((l) => u >= l.from && u < l.to);
  if (!line) return null;
  return { line, word: line.words.reduce((now, w, i) => (u >= w.start / TEMPO ? i : now), -1) };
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

/** The game's own effects, quiet under the voice, one mood per beat. */
export const SOUNDS: readonly SoundCue[] = [
  ...BOB_AT.map((at, i) => cue('bump', at, 1.5 - i * 0.08, 0.32, -0.4 + i * 0.25)),
  cue('appear', startOf(W.australian), 1.3, 0.2),
  ...PLACE_AT.map((at, i) => cue('plop', at, 1.25 + i * 0.05, 0.3, 0.1)),
  cue('cluck', startOf(W.hens) - 0.1, 1, 0.3, -0.2),
  cue('cluck', HEN_SIT_AT + 0.05, 1.1, 0.3),
  cue('steps', SLIDE_FROM + 0.1, 0.7, 0.3, -0.4),
  cue('strike', startOf(W.saw) + 0.05, 1.5, 0.08),
  ...GULP_AT.map((at, i) => cue('gulp', at + 0.02, 1.25 - i * 0.05, 0.5, 0.1)),
  cue('swallow', GULP_AT[3]! + 0.3, 1.1, 0.25),
  cue('squeeze', CUT.digest + 0.1, 0.8, 0.2),
  cue('tick', startOf(W.dont), 0.8, 0.22),
  cue('tick', startOf(W.digest), 0.75, 0.22),
  cue('card', CUT.vet + 0.02, 1, 0.25),
  cue('win', startOf(W.full), 1.1, 0.25),
  cue('card', CUT.eggs + 0.02, 0.85, 0.2),
  cue('bump', CUT.back + 0.05, 1.4, 0.2),
];

/** Effects the game doesn't have, synthesized in audio.ts. */
export type SynthId = 'chirp' | 'ding' | 'twinkle' | 'gurgle' | 'hiss';
export interface SynthCue {
  readonly id: SynthId;
  readonly t: number;
  /** Seconds it lasts. */
  readonly len: number;
  readonly gain: number;
}
const syn = (id: SynthId, t: number, len: number, gain: number): SynthCue => ({ id, t, len, gain });

export const SYNTHS: readonly SynthCue[] = [
  syn('chirp', CUT.couple + 0.2, 0.12, 0.08),
  syn('chirp', CUT.couple + 0.55, 0.1, 0.07),
  syn('chirp', CUT.hen + 0.4, 0.12, 0.06),
  syn('hiss', startOf(W.saw) + 0.02, 0.22, 0.05),
  syn('twinkle', startOf(W.perfect) + 0.02, 0.5, 0.1),
  syn('gurgle', startOf(W.dont) + 0.05, 0.6, 0.14),
  syn('ding', startOf(W.cut) + 0.02, 0.9, 0.16),
  syn('twinkle', startOf(W.full) + 0.02, 0.7, 0.12),
  syn('twinkle', startOf(W.eggs2) + 0.02, 0.4, 0.07),
];

/** Every value the picture is drawn from at t, by name (each shot's values only while it shows). */
export function stateAt(t: number): Readonly<Record<string, number>> {
  const cam = camAt(t);
  const s = slideS(t);
  const hand = handAt(t);
  const hen = henAt(t);
  return {
    scene: SCENES.indexOf(sceneAt(t)),
    camX: cam.x, camY: cam.y, zoom: cam.zoom,
    bob0: lumpBob(0, t), bob1: lumpBob(1, t), bob2: lumpBob(2, t), bob3: lumpBob(3, t),
    tongue: tongueAt(t), lift: headLiftAt(t), slide: Number.isNaN(s) ? -1 : s,
    hand: hand.alpha, hen: ['walk', 'look', 'sit', 'none'].indexOf(hen.pose), balls: ballsIn(t).filter(Boolean).length,
    hook: hookAlpha(t), question: questionAt(t), glint: glintAt(t), sparkle: sparkleAt(t),
  };
}

export const BALL_COUNT = BALLS.length;
