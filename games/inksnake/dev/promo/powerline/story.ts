import type { SfxId } from '../../../src/audio/recipes';
import { clamp01, curveAt, type Key, ramp } from '../short';
import { HEAD_S } from './geometry';
import { TEMPO, WORDS, type Word } from './words';

/**
 * "A python climbs a power pole… for ONE tiny bird!": narrated, a pure
 * function of time, every beat timed from the words. The pole scene is
 * never placed or dated (the clip it comes from has no known origin), and
 * the python is never shown hurt, dead or alive afterwards: it drops out of
 * frame against the flash. Guam's number (1978–1997) is shown only as
 * "1,600+" and "20 years".
 *
 *   0     frame 1: a rock python coiled up a concrete pole, its neck rising
 *         past the stacked insulator, its head a head-length from a small
 *         brown songbird on the nearest wire; already climbing (hook)
 *   3.22  "The bird? Doesn't even move.": close on the bird, unbothered (a
 *         chirp, a head tilt, a fluff), the snake's head at the frame's edge
 *   5.5   "Closer… closer…": a slow push in, the head inching closer, a
 *         tongue flick, a rising hum
 *   7.50  "ZAP!": wide; the head touches the wire, an arc flash, sparks, smoke,
 *         the screen flashes white, the bird flutters up, the snake drops
 *         out of frame as a dark shape
 *   8.36  "The bird sits on ONE wire…": the bird back on its wire, a glowing
 *         pulse running along that wire under its feet
 *   11.62 "But the snake touched the wire AND the pole at once!": a cool
 *         replay of the moment before, the glow running from the wire into
 *         the head, down the body and into the pole
 *   14.45 "On Guam, snakes caused over SIXTEEN hundred power cuts in twenty
 *         years.": Guam at dusk, house lights going out in waves, slender
 *         brown tree snakes on the lines, "1,600+" and "20 years"
 *   18.92 "So yeah… the bird has seen this before.": the bird's dry side-eye
 *   20.95 "Like when": wide again, a new python climbing into frame 1's pose
 */
export const LOOP_S = 22.5;

export const wrap = (t: number): number => ((t % LOOP_S) + LOOP_S) % LOOP_S;

export const startOf = (i: number): number => WORDS[i]!.start / TEMPO;
export const endOf = (i: number): number => WORDS[i]!.end / TEMPO;
export const LAST_END = endOf(WORDS.length - 1);

/** How many words each caption line holds, in order (the first two are the hook, on screen together). */
export const LINE_WORDS: readonly number[] = [6, 4, 2, 3, 2, 1, 6, 6, 4, 5, 2, 2, 3, 2, 2, 3, 2, 6, 2];
const FIRST = LINE_WORDS.map((_, i) => LINE_WORDS.slice(0, i).reduce((s, n) => s + n, 0));

export const BIRD_AT = startOf(11);
export const MOVE_AT = startOf(14);
export const CLOSER_AT = startOf(15);
export const CLOSER2_AT = startOf(16);
export const ZAP_AT = startOf(17);
export const ONE_AT = startOf(22);
export const WIRE_AT = startOf(23);
export const CURRENT_AT = startOf(26);
export const SNAKE_AT = startOf(32);
export const TOUCHED_AT = startOf(33);
export const WIRE2_AT = startOf(35);
export const POLE_AT = startOf(38);
/** "On", the first word of the Guam line. */
export const GUAM_WORD = 41;
export const GUAM_AT = startOf(42);
export const SNAKES_AT = startOf(43);
export const SIXTEEN_AT = startOf(46);
export const HUNDRED_END = endOf(47);
export const CUTS_AT = startOf(48);
export const TWENTY_AT = startOf(51);
export const YEAH_AT = startOf(54);
export const SEEN_AT = startOf(58);

/** The cuts between shots, each just before the first word of its beat. */
export const CUT = {
  close: startOf(10) - 0.07,
  push: CLOSER_AT - 0.07,
  zap: ZAP_AT - 0.08,
  wire: startOf(18) - 0.06,
  replay: startOf(30) - 0.08,
  guam: startOf(GUAM_WORD) - 0.1,
  look: startOf(53) - 0.06,
  back: 20.95,
} as const;

export type Scene = 'pole' | 'close' | 'zap' | 'wire' | 'replay' | 'guam' | 'look';
export const SCENES: readonly Scene[] = ['pole', 'close', 'zap', 'wire', 'replay', 'guam', 'look'];

export const sceneAt = (t: number): Scene => {
  const u = wrap(t);
  if (u < CUT.close || u >= CUT.back) return 'pole';
  if (u < CUT.zap) return 'close';
  if (u < CUT.wire) return 'zap';
  if (u < CUT.replay) return 'wire';
  if (u < CUT.guam) return 'replay';
  if (u < CUT.look) return 'guam';
  return 'look';
};

const pulse = (u: number, at: number, up: number, down: number): number =>
  u < at ? 0 : u < at + up ? Math.sin(((u - at) / up) * Math.PI * 0.5) : Math.max(0, 1 - (u - at - up) / down) ** 2;

/** The pole picture's own clock: the last beat runs into frame 1 (negative before the loop point). */
export const poleClock = (t: number): number => {
  const u = wrap(t);
  return u >= CUT.back ? u - LOOP_S : u;
};

// ---------------------------------------------------------------- the camera

export interface Cam {
  /** The world point at the frame's centre, and screen px per world px. */
  readonly x: number;
  readonly y: number;
  readonly zoom: number;
}
/** The wide shots look a little up the pole: the world sits SCENE_DROP px lower on screen, so the bird clears the hook caption. */
export const SCENE_DROP = 90;
export const WIDE: Cam = { x: 540, y: 960 - SCENE_DROP, zoom: 1 };

export function camAt(t: number): Cam {
  const u = wrap(t);
  const scene = sceneAt(t);
  if (scene === 'close') {
    // Close on the bird, then a slow push in toward the head and the bird on "Closer… closer…".
    const p = ramp(u, CUT.push, CUT.zap);
    return { x: 790 - 20 * p, y: 735 + 10 * p, zoom: 1.75 + 0.35 * p };
  }
  if (scene === 'wire') return { x: 800 + 15 * ramp(u, CUT.wire, CUT.replay), y: 690, zoom: 1.45 };
  if (scene === 'look') return { x: 790, y: 640, zoom: 1.65 + 0.08 * ramp(u, CUT.look, CUT.back) };
  if (scene === 'pole') {
    // A slow drift up with the climb, the same at both ends of the loop.
    const c = poleClock(t);
    return { x: 540, y: WIDE.y - 6 * Math.sin(c * 0.5), zoom: 1 + 0.008 * (1 - Math.cos(c * 0.5)) };
  }
  return WIDE;
}

// ---------------------------------------------------------------- the python

/** Where the head is: the arc length of its join to the neck along the path (smaller = higher, nearer the wire). */
const POLE_KEYS: readonly Key[] = [
  { t: CUT.back - LOOP_S, at: HEAD_S.hook + 520, rate: -560 },
  { t: -0.4, at: HEAD_S.hook + 14, rate: -24 },
  { t: 0, at: HEAD_S.hook, rate: -14 },
  { t: CUT.close, at: HEAD_S.hook - 24, rate: -5 },
];

/** How far the head is turned up off the neck's line (radians, + up): in frame 1 the snout points at the bird; it levels off as it touches the wire. */
export const HEAD_LIFT = { pole: 0.15, closer: -0.15 } as const;
export function headLiftAt(t: number): number {
  const u = wrap(t);
  switch (sceneAt(t)) {
    case 'pole':
      return HEAD_LIFT.pole;
    case 'close':
      return HEAD_LIFT.pole + (HEAD_LIFT.closer - HEAD_LIFT.pole) * ramp(u, CLOSER_AT - 0.1, CUT.zap);
    case 'zap':
      return HEAD_LIFT.closer * (1 - ramp(u, CUT.zap, ZAP_AT + 0.02));
    default:
      return 0;
  }
}

export function headS(t: number): number {
  const u = wrap(t);
  switch (sceneAt(t)) {
    case 'pole':
      return curveAt(POLE_KEYS, poleClock(t)).at;
    case 'close': {
      const look = HEAD_S.hook - 24 - 6 * clamp01((u - CUT.close) / (CUT.push - CUT.close));
      return look + (HEAD_S.close - look) * ramp(u, CLOSER_AT - 0.1, CUT.zap);
    }
    case 'zap':
      return HEAD_S.close + (HEAD_S.zap - HEAD_S.close) * ramp(u, CUT.zap, ZAP_AT + 0.02);
    case 'replay':
      return HEAD_S.zap;
    default:
      return Number.NaN;
  }
}

/** Is a python on screen. */
export const snakeShown = (t: number): boolean => {
  const s = sceneAt(t);
  return s === 'pole' || s === 'close' || s === 'zap' || s === 'replay';
};

/** The fall after the zap: it leaves at once, fast, and is out of frame in about 0.3 s. */
const FALL = { from: 0.06, v0: 1200, g: 24000 } as const;
const fallClock = (t: number): number => (sceneAt(t) === 'zap' ? Math.max(0, wrap(t) - (ZAP_AT + FALL.from)) : 0);
/** How far the snake has dropped, screen px. */
export const fallAt = (t: number): number => {
  const tau = fallClock(t);
  return FALL.v0 * tau + 0.5 * FALL.g * tau * tau;
};
/** How fast it is dropping, screen px per second (0 before it lets go): the motion blur's length. */
export const fallSpeedAt = (t: number): number => (fallClock(t) > 0 ? FALL.v0 + FALL.g * fallClock(t) : 0);

/** The tongue (0 in .. 1 out): a flick in frame 1, more as it creeps closer. */
export function tongueAt(t: number): number {
  const u = wrap(t);
  const scene = sceneAt(t);
  const flick = (at: number): number => Math.min(ramp(u, at, at + 0.07), 1 - ramp(u, at + 0.2, at + 0.3));
  if (scene === 'pole') {
    const c = poleClock(t);
    return Math.min(ramp(c, 0.55, 0.62), 1 - ramp(c, 0.78, 0.88));
  }
  if (scene === 'close') return Math.max(flick(CLOSER_AT + 0.15), flick(CLOSER2_AT + 0.05), flick(CLOSER2_AT + 0.55));
  return 0;
}

/** The arc at the wire (0 .. 1), the whole-screen flash (0 .. 1), sparks and smoke (time since the touch, s). */
export const arcAt = (t: number): number => (sceneAt(t) === 'zap' ? pulse(wrap(t), ZAP_AT + 0.02, 0.03, 0.4) : 0);
/** The flash: up in 0.04 s, white for a few frames, then the daylight back within 0.3 s. */
export const flashAt = (t: number): number => {
  if (sceneAt(t) !== 'zap') return 0;
  const u = wrap(t);
  const x = u - (ZAP_AT + 0.02);
  if (x < 0) return 0;
  if (x < 0.04) return Math.sin((x / 0.04) * Math.PI * 0.5);
  if (x < 0.12) return 0.92 + 0.08 * Math.sin(u * 90);
  return Math.max(0, 1 - (x - 0.12) / 0.28) ** 2;
};
/** How much the python shows as a grey shape against the flash (only while the flash is white; its colours come back with the light). */
export const silhouetteAt = (t: number): number => clamp01((flashAt(t) - 0.45) / 0.35);
export const sparkClock = (t: number): number => (sceneAt(t) === 'zap' ? wrap(t) - (ZAP_AT + 0.02) : -1);

// ---------------------------------------------------------------- the bird

export interface BirdState {
  /** Head tilt (radians, + down toward the snake), feathers fluffed (0 .. 1), bill open (0 .. 1). */
  readonly tilt: number;
  readonly fluff: number;
  readonly bill: number;
  /** The upper lid (0 open .. 1 shut): a blink, or half down for the dry side-eye. */
  readonly lid: number;
  /** The side-eye: the head turned a little to us, the pupil forward (0 .. 1). */
  readonly eye: number;
  /** Flutter: wings open (0 .. 1), their beat phase, and the lift off the wire (px). */
  readonly wings: number;
  readonly flap: number;
  readonly lift: number;
}

const blink = (u: number, at: number): number => Math.min(ramp(u, at, at + 0.06), 1 - ramp(u, at + 0.1, at + 0.18));

export function birdAt(t: number): BirdState {
  const u = wrap(t);
  const scene = sceneAt(t);
  const calm: BirdState = { tilt: 0, fluff: 0, bill: 0, lid: 0, eye: 0, wings: 0, flap: 0, lift: 0 };
  if (scene === 'pole') {
    const c = poleClock(t);
    return { ...calm, tilt: 0.1 * Math.sin(c * 1.3 + 0.3), lid: blink(c, 2.3) };
  }
  if (scene === 'close') {
    const chirp = Math.max(pulse(u, BIRD_AT + 0.05, 0.05, 0.12), pulse(u, BIRD_AT + 0.3, 0.05, 0.12));
    return {
      ...calm,
      tilt: 0.28 * Math.min(ramp(u, startOf(12), startOf(13)), 1 - ramp(u, MOVE_AT + 0.4, CUT.push + 0.2)) - 0.08 * ramp(u, CUT.push, CUT.zap),
      fluff: Math.min(ramp(u, startOf(13), MOVE_AT), 1 - ramp(u, MOVE_AT + 0.3, MOVE_AT + 0.7)),
      bill: chirp,
      lid: blink(u, CLOSER2_AT + 0.3),
    };
  }
  if (scene === 'zap') {
    const up = ramp(u, ZAP_AT + 0.02, ZAP_AT + 0.3);
    return { ...calm, wings: up, flap: (u - ZAP_AT) * 48, lift: 110 * up, bill: up * 0.6 };
  }
  if (scene === 'wire') {
    const land = 1 - ramp(u, CUT.wire, CUT.wire + 0.45);
    return { ...calm, wings: land, flap: (u - CUT.wire) * 40, lift: 70 * land * land, tilt: 0.12 * ramp(u, ONE_AT, ONE_AT + 0.3) * (1 - ramp(u, CURRENT_AT + 0.3, CURRENT_AT + 0.8)) };
  }
  if (scene === 'look') {
    const turn = ramp(u, YEAH_AT - 0.2, YEAH_AT + 0.15);
    return { ...calm, eye: turn, lid: 0.42 * turn + 0.58 * blink(u, SEEN_AT + 0.1), tilt: -0.06 * turn };
  }
  return { ...calm, lid: blink(u, 12.9) };
}

// ---------------------------------------------------------------- the current

/** Pulses of glow running along the bird's wire: their positions, world x. */
export function pulsesAt(t: number): number[] {
  if (sceneAt(t) !== 'wire') return [];
  const u = wrap(t) - (CUT.wire + 0.35);
  if (u < 0) return [];
  return [0, 1, 2, 3].map((i) => 380 + ((u * 520 + i * 260) % 1040));
}
/** The whole wire lit on "ONE wire" (0 .. 1). */
export const oneWireAt = (t: number): number =>
  sceneAt(t) === 'wire' ? Math.min(ramp(wrap(t), ONE_AT - 0.08, ONE_AT + 0.1), 1 - ramp(wrap(t), WIRE_AT + 0.45, WIRE_AT + 0.9)) : 0;
/** In the replay: the glow's run from the wire into the head and down the body (0 .. 1), then into the pole (0 .. 1). */
export const runAt = (t: number): number => (sceneAt(t) === 'replay' ? ramp(wrap(t), TOUCHED_AT - 0.1, POLE_AT) : 0);
export const poleGlowAt = (t: number): number => (sceneAt(t) === 'replay' ? ramp(wrap(t), POLE_AT - 0.05, POLE_AT + 0.4) : 0);
/** The wire's own glow in the replay, lit on "wire". */
export const replayWireAt = (t: number): number => (sceneAt(t) === 'replay' ? ramp(wrap(t), WIRE2_AT - 0.15, WIRE2_AT + 0.1) : 0);

// ---------------------------------------------------------------- Guam

/** The counter: 0 .. 1600 from "SIXTEEN" to "hundred"; "20 years" from "twenty". */
export const countAt = (t: number): number => (sceneAt(t) === 'guam' ? Math.round(1600 * ramp(wrap(t), SIXTEEN_AT - 0.05, HUNDRED_END)) : 0);
export const counterShown = (t: number): number => (sceneAt(t) === 'guam' ? ramp(wrap(t), SIXTEEN_AT - 0.15, SIXTEEN_AT + 0.05) : 0);
export const yearsShown = (t: number): number => (sceneAt(t) === 'guam' ? ramp(wrap(t), TWENTY_AT - 0.1, TWENTY_AT + 0.12) : 0);
/** The snakes on the lines, in on "snakes". */
export const treeSnakesIn = (t: number): number => (sceneAt(t) === 'guam' ? ramp(wrap(t), SNAKES_AT - 0.3, SNAKES_AT + 0.25) : 0);
/** How lit a house at screen x is (1 on .. 0 out): waves of outages from "power cuts". */
export function houseLight(t: number, x: number): number {
  if (sceneAt(t) !== 'guam') return 1;
  const u = wrap(t);
  const at = (from: number): number => u - from - (x / 1080) * 0.45;
  const out = (from: number, len: number): number => Math.min(ramp(at(from), 0, 0.06), 1 - ramp(at(from), len, len + 0.08));
  return 1 - Math.max(out(CUTS_AT - 0.05, 0.55), out(CUTS_AT + 0.75, 0.5), out(TWENTY_AT + 0.25, 1.2));
}

// ---------------------------------------------------------------- the words

export interface Line {
  readonly words: readonly Word[];
  readonly from: number;
  readonly to: number;
}

/** When the hook's words come up again, over the last of "Like when". */
export const HOOK_FROM = LOOP_S - 0.24;

/** Lines meet their next line at its first word, except over the cut to Guam: there the old line goes and the new one comes up with the cut. */
const lineEdge = (first: number): number => (first === GUAM_WORD ? CUT.guam : startOf(first));
export const LINES: readonly Line[] = LINE_WORDS.map((n, i) => {
  const first = FIRST[i]!;
  return {
    words: WORDS.slice(first, first + n),
    from: i === 0 ? 0 : lineEdge(first),
    to: i + 1 < LINE_WORDS.length ? lineEdge(FIRST[i + 1]!) : LOOP_S,
  };
});

export const HOOK_LINES = 2;
export const HOOK_TO = LINES[HOOK_LINES]!.from;

export const hookAlpha = (t: number): number => {
  const u = wrap(t);
  return u < HOOK_TO ? 1 : ramp(u, HOOK_FROM, LOOP_S - 0.04);
};

export const TEXT = {
  hook: { y: 372, gap: 118, size: 112 },
  line: { y: 392, size: 112 },
} as const;

export function captionAt(t: number): { readonly line: Line; readonly word: number } | null {
  const u = wrap(t);
  const line = LINES.slice(HOOK_LINES).find((l) => u >= l.from && u < l.to);
  if (!line) return null;
  return { line, word: line.words.reduce((now, w, i) => (u >= w.start / TEMPO ? i : now), -1) };
}

export function hookWord(t: number): number {
  const u = wrap(t);
  return u < HOOK_TO ? WORDS.slice(0, FIRST[HOOK_LINES]!).reduce((now, w, i) => (u >= startOf(i) ? i : now), -1) : -1;
}

/** The credit, small, low on the right beside the pole (main.ts adds none for this short). */
export const CREDIT = { text: 'InkSnake · 16bit.ink', x: 872, y: 1236, size: 44, alpha: 0.8 } as const;

// ---------------------------------------------------------------- the sound

/**
 * The voice's gain envelope (audio.ts). The whole take measures −24.3 LUFS;
 * "The bird? Doesn't even move." −27.1, "Closer… closer…" −26.3 and "Like
 * when" −26.2 (all inside the ~4 dB rule), each lifted a little so they stay
 * clear under the effects.
 */
export const VOICE_LIFT: readonly { readonly from: number; readonly to: number; readonly db: number }[] = [
  { from: startOf(10), to: endOf(14), db: 2 },
  { from: CLOSER_AT, to: endOf(16), db: 2 },
  { from: startOf(61), to: endOf(62), db: 1.5 },
];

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
  cue('squeeze', 0.15, 1.3, 0.16, -0.2),
  cue('squeeze', 1.9, 1.25, 0.14, -0.2),
  cue('appear', BIRD_AT + 0.6, 1.6, 0.18, 0.3),
  cue('tick', MOVE_AT, 1.3, 0.2, 0.3),
  cue('bump', ZAP_AT + 0.02, 0.5, 0.6),
  cue('flap', ZAP_AT + 0.08, 1.2, 0.4, 0.3),
  cue('flap', ZAP_AT + 0.3, 1.25, 0.35, 0.3),
  cue('miss', ZAP_AT + 0.2, 0.7, 0.35, -0.1),
  cue('flap', CUT.wire + 0.05, 1.3, 0.3, 0.2),
  cue('appear', ONE_AT, 1.3, 0.3),
  cue('card', CUT.replay + 0.04, 0.8, 0.3),
  cue('appear', WIRE2_AT, 1.1, 0.25),
  cue('appear', POLE_AT, 0.9, 0.3),
  cue('card', CUT.guam + 0.05, 1, 0.3),
  cue('tick', SIXTEEN_AT, 1.2, 0.22),
  cue('tick', SIXTEEN_AT + 0.3, 1.3, 0.22),
  cue('tick', SIXTEEN_AT + 0.6, 1.4, 0.22),
  cue('win', HUNDRED_END, 1.2, 0.18),
  cue('click', CUTS_AT, 0.9, 0.3, -0.3),
  cue('click', CUTS_AT + 0.75, 0.9, 0.3, 0.3),
  cue('click', TWENTY_AT + 0.25, 0.9, 0.3),
  cue('tick', YEAH_AT + 0.1, 0.9, 0.3),
  cue('squeeze', CUT.back + 0.1, 1.2, 0.22, -0.2),
  cue('squeeze', CUT.back + 0.9, 1.25, 0.2, -0.2),
];

/** Effects the game doesn't have, synthesized in audio.ts. */
export type SynthId = 'chirp' | 'hum' | 'crack' | 'hiss' | 'buzz';
export interface SynthCue {
  readonly id: SynthId;
  readonly t: number;
  /** Seconds it lasts. */
  readonly len: number;
  readonly gain: number;
}
const syn = (id: SynthId, t: number, len: number, gain: number): SynthCue => ({ id, t, len, gain });

export const SYNTHS: readonly SynthCue[] = [
  syn('hum', 0, 3.22, 0.05),
  syn('chirp', 1.3, 0.12, 0.12),
  syn('chirp', BIRD_AT + 0.05, 0.1, 0.16),
  syn('chirp', BIRD_AT + 0.3, 0.1, 0.16),
  syn('hiss', CLOSER_AT + 0.15, 0.25, 0.05),
  syn('hiss', CLOSER2_AT + 0.05, 0.25, 0.05),
  syn('hum', CLOSER_AT - 0.1, ZAP_AT - CLOSER_AT + 0.1, 0.14),
  syn('crack', ZAP_AT + 0.02, 0.25, 0.7),
  syn('buzz', ZAP_AT + 0.02, 0.45, 0.25),
  syn('chirp', ZAP_AT + 0.15, 0.12, 0.2),
  syn('hum', CUT.wire + 0.3, CUT.replay - CUT.wire - 0.3, 0.07),
  syn('hum', TOUCHED_AT - 0.1, 1.4, 0.1),
  syn('buzz', POLE_AT, 0.3, 0.08),
  syn('chirp', SEEN_AT, 0.1, 0.1),
  syn('hum', CUT.back, LOOP_S - CUT.back + 0.4, 0.05),
];

/** Every value the picture is drawn from at t, by name (each shot's values only while it shows). */
export function stateAt(t: number): Readonly<Record<string, number>> {
  const scene = sceneAt(t);
  const cam = camAt(t);
  const b = birdAt(t);
  const head = headS(t);
  return {
    scene: SCENES.indexOf(scene),
    camX: cam.x, camY: cam.y, zoom: cam.zoom,
    head: Number.isNaN(head) ? -1 : head,
    tongue: tongueAt(t), fall: fallAt(t), flash: flashAt(t), arc: arcAt(t),
    tilt: b.tilt, fluff: b.fluff, bill: b.bill, lid: b.lid, eye: b.eye, wings: b.wings, lift: b.lift,
    hook: hookAlpha(t), oneWire: oneWireAt(t), run: runAt(t), count: countAt(t),
  };
}
