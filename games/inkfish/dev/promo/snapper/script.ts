import type { SfxId } from '../../../src/audio/recipes';
import { AT, BURP_T, HEART_FROM, HEART_GAP, LOOP_S, RIVER_BACK, SIZE_CUT, SNAP_T, wrap } from './story';
import { TEMPO, WORDS, type Word } from './words';

/** What's written over the picture (captions, the weight, the sign) and the sound effects under the voice. */

/**
 * Where every line of text sits (baseline y and font size), so it can be checked against the safe area:
 * between y 270 and 1250. The weight is over the studio's top left, clear of the man's head.
 */
export const TEXT = {
  caption: { y: 1238, size: 96 },
  pounds: { x: 330, y: 425, size: 150 },
  kilos: { x: 330, y: 508, size: 84 },
} as const;
/** The studio's weight, in both systems (MDC: big adults top 200 lb; 200 lb = 90.7 kg). */
export const POUNDS_TEXT = '200+ lb';
export const KILOS_TEXT = '(90+ kg)';
/** What the sign by the turtle says. */
export const SIGN_TEXT = 'FREE WORM';

// ---------------------------------------------------------------- captions

export interface Line {
  readonly words: readonly Word[];
  /** Shown from its first word until the next line takes over. */
  readonly from: number;
  readonly to: number;
  /** The word picked out in yellow for the whole line (fixed, so frame 0 and the seam match). */
  readonly key: number;
}

/** Words worth the yellow, in the order they matter; a CAPS word beats all of them. */
const KEY_WORDS = ['turtle', 'fishing', 'tongue', 'still', 'bottom', 'open', 'wiggles', 'worm', 'part', 'fish', 'snack', 'snap', 'dinner', 'was', 'two', 'pounds', 'free', 'said', 'out'];

/** The line's key word: its CAPS word, else its first word from KEY_WORDS, else its longest. */
export function keyWordOf(words: readonly Word[]): number {
  const bare = words.map((w) => w.text.replace(/[^A-Za-z]/g, ''));
  const caps = bare.findIndex((b) => b.length > 1 && b === b.toUpperCase());
  if (caps >= 0) return caps;
  const listed = bare.findIndex((b) => KEY_WORDS.includes(b.toLowerCase()));
  if (listed >= 0) return listed;
  return bare.reduce((best, b, i) => (b.length > bare[best]!.length ? i : best), 0);
}

/** The voiceover cut into short lines: at most four words and 18 letters, broken after punctuation. */
export const LINES: readonly Line[] = (() => {
  const groups: Word[][] = [];
  for (const w of WORDS) {
    const last = groups[groups.length - 1];
    const prev = last?.[last.length - 1];
    const full = !last || last.length >= 4 || /[.,!?…:]$/.test(prev!.text) || [...last, w].map((x) => x.text).join(' ').length > 18;
    if (full) groups.push([w]);
    else last.push(w);
  }
  return groups.map((g, i) => ({
    words: g,
    // The first line is up from the loop's first frame; the last stays until the loop point.
    from: i === 0 ? 0 : g[0]!.start / TEMPO,
    to: i + 1 < groups.length ? groups[i + 1]![0]!.start / TEMPO : LOOP_S,
    key: keyWordOf(g),
  }));
})();

/** The line on screen at time t (every word of it shown at once). */
export function captionAt(t: number): { readonly line: Line } | null {
  const u = wrap(t);
  const line = LINES.find((l) => u >= l.from && u < l.to);
  return line ? { line } : null;
}

// ---------------------------------------------------------------- sounds

export interface SoundCue {
  readonly id: SfxId;
  readonly t: number;
  readonly pitch: number;
  readonly gain: number;
  readonly pan: number;
}

const cue = (id: SfxId, t: number, pitch: number, gain: number, pan = 0): SoundCue => ({ id, t, pitch, gain, pan });

/** The heartbeat under the tension, on the red pulses in story.ts. */
const HEART: readonly SoundCue[] = Array.from({ length: Math.floor((SNAP_T - HEART_FROM) / HEART_GAP) + 1 }, (_, i) => [
  cue('boom', HEART_FROM + i * HEART_GAP, 0.4, 0.12 + i * 0.012),
  cue('boom', HEART_FROM + i * HEART_GAP + 0.17, 0.48, 0.08 + i * 0.008),
]).flat().filter((c) => c.t < SNAP_T - 0.05);

/** The lure's wriggle: soft wet ticks. */
const WRIGGLE = (from: number, n: number, gap: number, gain: number): SoundCue[] =>
  Array.from({ length: n }, (_, i) => cue('click', from + i * gap, 0.55 + 0.12 * (i % 3), gain, -0.1 + 0.1 * (i % 3)));

/**
 * Quiet under the voice: it does the talking. Bright plinks for the curious hook and the worm wriggling; a hush
 * of silt and a low rustle for the sneaky wait; a bright ding on "PART"; a heartbeat for the tension; a crunching
 * snap, a boom and a silt burst for the shock; a comic burp for the laugh; a thud, a clang and a rising "win"
 * for the weight; a cheeky sting for the sign; the fish swimming into frame 1.
 */
export const SOUNDS: readonly SoundCue[] = [
  // CURIOUS: plinks, the worm wriggling, a rising blip on "TONGUE!".
  cue('drop', 0.05, 2.2, 0.07, 0.3),
  ...WRIGGLE(0.3, 4, 0.33, 0.06),
  cue('drop', AT.fishing, 2.6, 0.06, -0.3),
  cue('powerup', AT.tongue, 1.25, 0.05),
  cue('drop', AT.tongue + 0.1, 3.0, 0.08, 0.2),
  // SNEAKY: the fish darting off, silt settling, a low rustle as the camera pulls back.
  cue('dash', AT.it, 0.8, 0.08, 0.5),
  cue('rustle', AT.lies, 0.45, 0.1, -0.2),
  cue('rustle', AT.river + 0.2, 0.4, 0.08, 0.2),
  cue('drop', AT.mouth, 0.9, 0.06),
  ...WRIGGLE(AT.wiggles, 5, 0.22, 0.08),
  // SURPRISE: a bright ding on "PART", chalk squeaks.
  cue('free', AT.part, 1.5, 0.09),
  cue('click', AT.part + 0.1, 1.9, 0.07, -0.2),
  cue('click', AT.part + 0.35, 2.1, 0.07, 0.2),
  cue('click', AT.tongue2, 2.0, 0.07),
  // TENSION: the fish swimming in, the heartbeat.
  cue('dash', AT.a, 0.5, 0.06, 0.5),
  cue('dash', AT.swims + 0.2, 0.45, 0.05, 0.3),
  ...HEART,
  // SHOCK: the snap.
  cue('suck', SNAP_T - 0.1, 0.55, 0.16),
  cue('eatBig', SNAP_T, 0.5, 0.2),
  cue('smash', SNAP_T + 0.01, 0.7, 0.06),
  cue('boom', SNAP_T + 0.02, 0.34, 0.13),
  cue('splash', SNAP_T + 0.06, 0.45, 0.08),
  cue('rustle', SNAP_T + 0.15, 0.6, 0.12),
  // LAUGH: the burp, a smug little blip on "WAS".
  cue('burp', BURP_T, 0.9, 0.18),
  cue('drop', BURP_T + 0.3, 2.4, 0.05, 0.2),
  cue('drop', BURP_T + 0.5, 2.8, 0.05, -0.2),
  cue('click', AT.was, 1.3, 0.1),
  // WOW: the turtle landing on the scale, the needle swinging, a cheer on "TWO hundred".
  cue('boom', SIZE_CUT + 0.03, 0.5, 0.2),
  cue('clang', SIZE_CUT + 0.05, 0.6, 0.1),
  cue('grow', AT.top, 0.8, 0.07),
  cue('clang', AT.two - 0.05, 1.1, 0.06),
  cue('win', AT.two, 1.0, 0.07),
  cue('powerup', AT.pounds, 1.4, 0.05),
  // SARCASTIC: a cheeky sting at the sign, the next fish swimming in, the worm, into frame 1.
  cue('lash', RIVER_BACK + 0.05, 1.3, 0.05),
  cue('free', AT.worm3, 1.15, 0.06),
  cue('dash', AT.free + 0.3, 0.55, 0.06, 0.5),
  ...WRIGGLE(AT.turns, 3, 0.25, 0.06),
  cue('drop', LOOP_S - 0.25, 2.0, 0.06, 0.3),
].filter((c) => c.t >= 0 && c.t < LOOP_S);
