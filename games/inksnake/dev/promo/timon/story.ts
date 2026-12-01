import type { SfxId } from '../../../src/audio/recipes';
import { clamp01, ramp } from '../short';
import { TEMPO, WORDS, type Word } from './words';

/**
 * "the REAL Timon and Pumbaa!": narrated, a pure function of time, every
 * beat timed from the words. In Queen Elizabeth National Park, Uganda,
 * warthogs walk up to banded mongooses and lie down, and the mongooses
 * climb on and pick off their ticks (WCS; Plumptre 2016). No numbers on
 * screen; no Disney look, only the names in the voice and captions; the
 * ticks are tiny dark specks, never a close-up.
 *
 *   0     frame 1: a warthog resting on its belly in warm light, legs tucked,
 *         chin down, smiling and squinting in bliss, breathing, its tail
 *         swishing; two banded mongooses stand on it, one nibbling at its
 *         upper flank (a speck goes and the warthog's ear twitches), the
 *         other on its neck keeping a lookout (hook)
 *   2.0   "Timon was a meerkat…": a meerkat bolt upright, the sentry
 *   3.5   "and his cousins, banded MONGOOSES, live in Uganda.": a troop of
 *         banded mongooses trots in; a small map card marks Uganda
 *   6.76  "Warthogs walk right up to them… and flop DOWN!": the troop
 *         forages; a warthog trots in, tail up, walks right up to them,
 *         drops to its knees and flops down onto its belly in a puff of
 *         dust, then squints happily
 *   10.3  "Then the mongooses climb on and pick off the ticks.": closer;
 *         two mongooses hop on, nibble, and the specks are gone
 *   13.2  "He gets a spa day.": the warthog's face, a blissful smiling squint
 *   14.5  "They get a snack.": a mongoose on the warthog, chewing
 *   15.74 "Hakuna matata, right?": sunset gold, the mongoose gives us a look
 *   17.28 "Because Uganda really has": back to the frame-1 picture, the light
 *         going back to day, the map card once more, running into frame 1
 */
export const LOOP_S = 19.5;

export const wrap = (t: number): number => ((t % LOOP_S) + LOOP_S) % LOOP_S;

/** Word i's start and end in the video, seconds. */
export const startOf = (i: number): number => WORDS[i]!.start / TEMPO;
export const endOf = (i: number): number => WORDS[i]!.end / TEMPO;
export const LAST_END = endOf(WORDS.length - 1);

/** How many words each caption line holds, in order (the first two are the hook, on screen together). */
export const LINE_WORDS: readonly number[] = [3, 2, 4, 3, 2, 3, 2, 4, 3, 3, 3, 4, 5, 4, 3, 4];
const FIRST = LINE_WORDS.map((_, i) => LINE_WORDS.slice(0, i).reduce((s, n) => s + n, 0));

export const MEERKAT_AT = startOf(8);
export const COUSINS_AT = startOf(11);
export const MONGOOSES_AT = startOf(12);
export const UGANDA_AT = startOf(16);
export const WARTHOGS_AT = startOf(17);
export const WALK_AT = startOf(18);
export const THEM_AT = startOf(22);
export const FLOP_AT = startOf(24);
export const DOWN_AT = startOf(25);
export const CLIMB_AT = startOf(29);
export const ON_AT = startOf(30);
export const PICK_AT = startOf(32);
export const TICKS_AT = startOf(35);
export const SPA_AT = startOf(39);
export const SNACK_AT = startOf(44);
export const HAKUNA_AT = startOf(45);
export const RIGHT_AT = startOf(47);
export const UGANDA2_AT = startOf(49);

/** The cuts between shots, each just before the first word of its beat. */
export const CUT = {
  meerkat: startOf(5) - 0.08,
  troop: startOf(9) - 0.1,
  arrive: startOf(17) - 0.1,
  climb: startOf(26) - 0.12,
  spa: startOf(36) - 0.1,
  snack: startOf(41) - 0.1,
  look: startOf(45) - 0.1,
  back: startOf(48) - 0.1,
} as const;

export type Scene = 'groom' | 'meerkat' | 'troop' | 'arrive' | 'climb' | 'spa' | 'snack' | 'look';
export const SCENES: readonly Scene[] = ['groom', 'meerkat', 'troop', 'arrive', 'climb', 'spa', 'snack', 'look'];

export const sceneAt = (t: number): Scene => {
  const u = wrap(t);
  if (u < CUT.meerkat || u >= CUT.back) return 'groom';
  if (u < CUT.troop) return 'meerkat';
  if (u < CUT.arrive) return 'troop';
  if (u < CUT.climb) return 'arrive';
  if (u < CUT.spa) return 'climb';
  if (u < CUT.snack) return 'spa';
  if (u < CUT.look) return 'snack';
  return 'look';
};

const pulse = (u: number, at: number, up: number, down: number): number =>
  u < at ? 0 : u < at + up ? Math.sin(((u - at) / up) * Math.PI * 0.5) : Math.max(0, 1 - (u - at - up) / down) ** 2;

// ---------------------------------------------------------------- frame 1 (and the way back)

/** The grooming picture's own clock: the last beat runs into frame 1 (negative before the loop point). */
export const groomClock = (t: number): number => {
  const u = wrap(t);
  return u >= CUT.back ? u - LOOP_S : u;
};

export interface Groom {
  /** The warthog's slow breathing (−1 .. 1), its ear flicks and its tail's swish (radians). */
  readonly breath: number;
  readonly ear: number;
  readonly swish: number;
  /** The nibbling mongoose's jaw (barely parted, no teeth showing) and head bob (radians). */
  readonly jaw: number;
  readonly bob: number;
  /** The lookout on the neck: its head turning (−1 .. 1). */
  readonly glance: number;
  /** The slow push in (1 ..). */
  readonly zoom: number;
}

/** When the flank mongoose picks frame 1's tick, on the grooming clock. */
export const GROOM_PICK = 0.6;

export function groomAt(t: number): Groom {
  const u = groomClock(t);
  // The skin's twitch when the tick goes: an ear flick and a flick of the tail.
  const twitch = pulse(u, GROOM_PICK, 0.08, 0.35);
  return {
    breath: Math.sin(u * 2.2),
    ear: Math.max(twitch, pulse(u, -1.5, 0.08, 0.3)),
    swish: 0.2 * Math.sin(u * 2.4 + 0.5) + 0.35 * twitch,
    jaw: 0.02 + 0.03 * Math.sin(u * 22),
    bob: 0.07 * Math.sin(u * 11),
    glance: Math.sin(u * 1.3 + 0.4),
    zoom: 1.04 + 0.012 * (1 + Math.sin(u * 0.9 + 0.4)),
  };
}

/** The twitch as each tick goes in the climb (0 .. 1). */
export const climbTwitch = (t: number): number => {
  const u = wrap(t);
  return sceneAt(t) === 'climb' ? Math.max(0, ...PICKS.map((p) => pulse(u, p, 0.08, 0.35))) : 0;
};

/** The sunset's gold (0 day .. 1 gold): up for "Hakuna matata", fading back to day before the loop point. */
export const goldAt = (t: number): number => {
  const u = wrap(t);
  if (u >= CUT.look && u < CUT.back) return ramp(u, CUT.look, CUT.look + 0.35);
  if (u >= CUT.back) return 1 - ramp(u, CUT.back, LAST_END - 0.1);
  return 0;
};

/** The map card marking Uganda: in on "Uganda" (both times), out before the next beat. */
export const mapAt = (t: number): number => {
  const u = wrap(t);
  const first = Math.min(ramp(u, UGANDA_AT - 0.12, UGANDA_AT + 0.12), 1 - ramp(u, CUT.arrive - 0.2, CUT.arrive));
  const second = Math.min(ramp(u, UGANDA2_AT - 0.12, UGANDA2_AT + 0.12), 1 - ramp(u, LAST_END - 0.45, LAST_END - 0.15));
  return Math.max(0, first, second);
};

// ---------------------------------------------------------------- the meerkat and the troop

/** The meerkat rising onto its hind feet as it is named (0 .. 1), and its head turning to look. */
export const meerkatRise = (t: number): number => ramp(wrap(t), CUT.meerkat, CUT.meerkat + 0.3);
export const meerkatLook = (t: number): number => ramp(wrap(t), MEERKAT_AT - 0.1, MEERKAT_AT + 0.2);

/** The troop trotting in from the right: 0 off screen .. 1 in place, on "cousins". */
export const troopIn = (t: number): number => clamp01((wrap(t) - (CUT.troop + 0.05)) / (COUSINS_AT + 0.6 - CUT.troop));
/** The push in on "banded MONGOOSES" (1 .. 1.15). */
export const troopZoom = (t: number): number => 1 + 0.15 * ramp(wrap(t), MONGOOSES_AT - 0.1, MONGOOSES_AT + 0.6);

// ---------------------------------------------------------------- the warthog arrives and flops

/** Where the warthog has got to, 0 off the right .. 1 stopped by the mongooses ("them"). */
export const hogWalk = (t: number): number => ramp(wrap(t), WARTHOGS_AT - 0.1, THEM_AT + 0.1);
/** Its legs folding on "and flop" (0 .. 1), then the flop onto its side on "DOWN" (0 .. 1). */
export const hogDrop = (t: number): number => ramp(wrap(t), FLOP_AT - 0.28, FLOP_AT + 0.14);
export const hogLie = (t: number): number => ramp(wrap(t), FLOP_AT + 0.14, DOWN_AT + 0.04);
/** The dust puff as it lands. */
export const dustAt = (t: number): number => {
  const u = wrap(t);
  return u < DOWN_AT - 0.04 ? 0 : clamp01((u - DOWN_AT + 0.04) / 0.9);
};
/** Its eye half shut once it is down: content, never shut. */
export const hogLid = (t: number): number => {
  const u = wrap(t);
  const scene = sceneAt(t);
  if (scene === 'arrive') return 0.5 * ramp(u, DOWN_AT + 0.3, DOWN_AT + 0.9);
  if (scene === 'spa') return 0.5 + 0.12 * ramp(u, SPA_AT - 0.1, SPA_AT + 0.5);
  return 0.5;
};
/** Its contentment (the smiling squint and the mouth's curl): rising once it is down, full on every resting shot. */
export const hogHappy = (t: number): number => (sceneAt(t) === 'arrive' ? ramp(wrap(t), DOWN_AT + 0.3, DOWN_AT + 1) : 1);

// ---------------------------------------------------------------- climbing on, the ticks

/** Each climber's hop from the ground onto the warthog (0 .. 1): the first on "mongooses", the second on "climb on". */
export const hopA = (t: number): number => ramp(wrap(t), startOf(28) - 0.05, startOf(28) + 0.45);
export const hopB = (t: number): number => ramp(wrap(t), CLIMB_AT - 0.05, ON_AT + 0.12);
/** The climb's framing, a little closer than the arrival. */
export const climbZoom = (t: number): number => 1.12;
/** The push in on the nibbling mouth as the ticks are picked (0 .. 1), so the specks can be seen going. */
export const climbPush = (t: number): number => ramp(wrap(t), PICK_AT - 0.35, PICK_AT + 0.1);

/** When each picked tick (PICK_OF, into paintedHog.ts TICKS) goes in the climb, in order; the last on "ticks". */
export const PICKS: readonly number[] = [PICK_AT + 0.1, startOf(33) + 0.12, TICKS_AT + 0.1];
/** After the climb: ticks 0, 1 and 3 picked, 2, 4 and 5 still there; 6 is frame 1's, at the flank mongoose's mouth. */
const GROOM_TICKS: readonly number[] = [0, 0, 1, 0, 1, 1, 0];
/** PICKS indexes into TICKS: the ticks A and B pick, in order. */
export const PICK_OF: readonly number[] = [0, 3, 1];

/** Each tick's presence (1 there .. 0 picked). */
export function ticksAt(t: number): number[] {
  const u = wrap(t);
  const scene = sceneAt(t);
  if (scene === 'groom') return GROOM_TICKS.map((k, i) => (i === 6 ? 1 - ramp(groomClock(t), GROOM_PICK - 0.04, GROOM_PICK + 0.06) : k));
  if (scene === 'look' || scene === 'snack' || scene === 'spa') return [...GROOM_TICKS];
  const out = [1, 1, 1, 1, 1, 1, 0];
  if (scene === 'climb') PICK_OF.forEach((tick, i) => (out[tick] = 1 - ramp(u, PICKS[i]!, PICKS[i]! + 0.1)));
  return out;
}

/** The nibbling jaw while the ticks are picked (barely parted). */
export const pickJaw = (t: number): number => {
  const u = wrap(t);
  return u < PICK_AT - 0.1 ? 0.02 : 0.02 + 0.03 * Math.sin(u * 22);
};

// ---------------------------------------------------------------- spa day, the snack, the look

/** The slow push in on the face. */
export const spaZoom = (t: number): number => 1.9 + 0.15 * ramp(wrap(t), CUT.spa, CUT.snack);
/** A contented sigh: a soft puff of dust from the snout on "spa day". */
export const sighAt = (t: number): number => {
  const u = wrap(t);
  return u < SPA_AT ? 0 : clamp01((u - SPA_AT) / 0.8);
};
/** Chewing: the jaw working (0.02 .. 0.18). */
export const chewAt = (t: number): number => {
  const u = wrap(t);
  return 0.1 + 0.08 * Math.sin((u - CUT.snack) * 18);
};
/** The look: the head turning to us and the lid lowering on "matata" (0 .. 1), held through "right?". */
export const lookAt = (t: number): number => ramp(wrap(t), HAKUNA_AT + 0.1, HAKUNA_AT + 0.45);
/** A single slow blink on "right?". */
export const blinkAt = (t: number): number => {
  const u = wrap(t);
  return Math.min(ramp(u, RIGHT_AT - 0.04, RIGHT_AT + 0.08), 1 - ramp(u, RIGHT_AT + 0.18, RIGHT_AT + 0.32));
};

// ---------------------------------------------------------------- the words

export interface Line {
  readonly words: readonly Word[];
  readonly from: number;
  readonly to: number;
}

/** When the hook's words come up again, over the last of "really has". */
export const HOOK_FROM = LOOP_S - 0.24;

/** The voiceover cut into phrases, each on screen from its first word until the next takes over. */
export const LINES: readonly Line[] = LINE_WORDS.map((n, i) => {
  const first = FIRST[i]!;
  return {
    words: WORDS.slice(first, first + n),
    from: i === 0 ? 0 : startOf(first),
    to: i + 1 < LINE_WORDS.length ? startOf(FIRST[i + 1]!) : LOOP_S,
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
  hook: { y: 390, gap: 124, size: 126 },
  line: { y: 410, size: 116 },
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

/** The credit, small under the picture in every frame (main.ts doesn't add one for this short). */
export const CREDIT = { text: 'InkSnake · 16bit.ink', y: 1372, size: 46, alpha: 0.75 } as const;

// ---------------------------------------------------------------- the sound

/**
 * The voice's gain envelope (audio.ts): "Timon was a meerkat…" measures
 * −26.9 LUFS against −23.3 for the whole take (3.6 dB under, inside the
 * ~4 dB rule) and "Because Uganda really has" −26.2; both are lifted a
 * little so the quiet lines stay clear.
 */
export const VOICE_LIFT: readonly { readonly from: number; readonly to: number; readonly db: number }[] = [
  { from: startOf(5), to: endOf(8), db: 2 },
  { from: startOf(48), to: endOf(51), db: 1.5 },
];

export interface SoundCue {
  readonly id: SfxId;
  readonly t: number;
  readonly pitch: number;
  readonly gain: number;
  readonly pan: number;
}

const cue = (id: SfxId, t: number, pitch = 1, gain = 0.5, pan = 0): SoundCue => ({ id, t, pitch, gain, pan });

/**
 * Quiet under the voice, one mood per beat: soft nibbles over frame 1; a
 * squeak as the meerkat stands up; pattering steps as the troop trots in
 * and a card as the map comes in; heavier steps for the warthog, a bump and
 * a sigh-like squeeze as it flops; hops and nibbles as the ticks go; a
 * contented squeeze for the spa day, a gulp for the snack, a sparkle and a
 * tick for the cheeky look; nibbles again on the way back to frame 1.
 */
export const SOUNDS: readonly SoundCue[] = [
  cue('nip', GROOM_PICK, 1.5, 0.22, -0.2),
  cue('squeeze', 1.2, 0.55, 0.18),
  cue('squeak', CUT.meerkat + 0.05, 1.3, 0.3),
  cue('tick', MEERKAT_AT, 1.1, 0.2),
  cue('steps', CUT.troop + 0.1, 1.5, 0.3, 0.3),
  cue('steps', COUSINS_AT, 1.6, 0.3, 0.1),
  cue('appear', MONGOOSES_AT, 1.2, 0.3),
  cue('card', UGANDA_AT - 0.1, 1, 0.35, 0.3),
  cue('steps', WARTHOGS_AT, 0.7, 0.4, 0.4),
  cue('steps', WALK_AT + 0.3, 0.7, 0.35, 0.2),
  cue('steps', THEM_AT - 0.1, 0.65, 0.3),
  cue('bump', DOWN_AT, 0.6, 0.55),
  cue('squeeze', DOWN_AT + 0.25, 0.7, 0.3),
  cue('pounce', startOf(28), 1.5, 0.3, -0.2),
  cue('pounce', CLIMB_AT, 1.4, 0.3, 0.2),
  ...PICKS.map((p, i) => cue('nip', p, 1.4 + 0.1 * i, 0.35)),
  cue('squeeze', SPA_AT, 0.6, 0.3),
  cue('gulp', SNACK_AT, 1.4, 0.35),
  cue('nip', CUT.snack + 0.2, 1.5, 0.25),
  cue('appear', HAKUNA_AT + 0.4, 1.5, 0.3),
  cue('tick', RIGHT_AT, 1.2, 0.25),
  cue('card', UGANDA2_AT - 0.1, 1, 0.3, 0.3),
  cue('nip', CUT.back + 0.4, 1.5, 0.16, -0.2),
  cue('nip', LOOP_S - 0.9, 1.6, 0.16, -0.2),
];

/** Every value the picture is drawn from at t, by name (each shot's values only while that shot shows). */
export function stateAt(t: number): Readonly<Record<string, number>> {
  const scene = sceneAt(t);
  const g = groomAt(t);
  const on = (s: Scene, v: number): number => (scene === s ? v : 0);
  return {
    scene: SCENES.indexOf(scene),
    groomClock: on('groom', groomClock(t)),
    breath: on('groom', g.breath), ear: on('groom', g.ear), swish: on('groom', g.swish), jaw: on('groom', g.jaw), bob: on('groom', g.bob),
    glance: on('groom', g.glance), zoom: on('groom', g.zoom),
    gold: goldAt(t), map: mapAt(t), hookAlpha: hookAlpha(t),
    walk: on('arrive', hogWalk(t)), drop: on('arrive', hogDrop(t)), lie: on('arrive', hogLie(t)),
    hopA: on('climb', hopA(t)), hopB: on('climb', hopB(t)), look: on('look', lookAt(t)),
    ticks: ticksAt(t).reduce((s, k, i) => s + k * 2 ** i, 0),
  };
}
