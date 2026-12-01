import type { SfxId } from '../../../src/audio/recipes';
import { clamp01, ramp } from '../short';
import { TEMPO, WORDS, type Word } from './words';

/**
 * "A COBRA… versus the real Rikki-Tikki-Tavi!": narrated, a pure function
 * of time, every beat timed from the words. Kipling's "Rikki-Tikki-Tavi"
 * (The Jungle Book, 1894): a mongoose takes on two cobras. Real grey
 * mongooses do fight cobras, dodging the strikes and biting the head; their
 * muscles' receptors bind the cobra's nerve toxin poorly. Resistant, not
 * immune. No blood, no kill, no numbers, no win rate.
 *
 *   0     frame 1: the standoff, the spectacled cobra reared with its hood
 *         spread (the spectacles on its back towards us), the grey mongoose
 *         crouched to spring, tail fluffed (hook)
 *   3.24  "In Kipling's Jungle Book, a little mongoose takes on two
 *         cobras.": an old book open by lamplight, its own engraving-style
 *         picture: the mongoose comes in on "mongoose", the two cobras on
 *         "two cobras"
 *   6.78  "Real mongooses really do fight them, dodging strike after
 *         strike… then biting the HEAD!": three strikes, three dodges (ink
 *         motion arcs), then the leap: the bite lands on the back of the
 *         head and the shot cuts away
 *   11.72 "Their secret? The cobra's nerve toxin can barely lock onto their
 *         muscles.": in the dark, the cobra's head; a glowing drop on its
 *         fang turns into a glowing key that won't go into the lock on the
 *         mongoose's muscle
 *   15.34 "Resistant… not immune.": cool light, the mongoose low and wary,
 *         backing off a step
 *   17.35 "So it's speed, AND a little cheating.": golden light, it dashes
 *         past, then winks at us
 *   19.40 "So, place your bets:": back to the standoff of frame 1, "cobra or
 *         mongoose?" under the line, running on into frame 1
 */
export const LOOP_S = 21;

export const wrap = (t: number): number => ((t % LOOP_S) + LOOP_S) % LOOP_S;

/** Word i's start and end in the video, seconds. */
export const startOf = (i: number): number => WORDS[i]!.start / TEMPO;
export const endOf = (i: number): number => WORDS[i]!.end / TEMPO;
export const LAST_END = endOf(WORDS.length - 1);

/** How many words each caption line holds, in order (the first two are the hook, on screen together). */
export const LINE_WORDS: readonly number[] = [3, 3, 4, 3, 4, 2, 4, 2, 2, 4, 2, 4, 2, 4, 1, 2, 3, 4, 4];
const FIRST = LINE_WORDS.map((_, i) => LINE_WORDS.slice(0, i).reduce((s, n) => s + n, 0));

export const COBRA_AT = startOf(1);
export const RIKKI_AT = startOf(5);
export const KIPLING_AT = startOf(7);
export const MONGOOSE_AT = startOf(12);
export const TWO_AT = startOf(15);
export const FIGHT_AT = startOf(21);
export const STRIKES = [startOf(21), startOf(24), startOf(26)] as const;
export const THEN_AT = startOf(27);
export const HEAD_AT = startOf(30);
export const SECRET_AT = startOf(32);
export const NERVE_AT = startOf(35);
export const TOXIN_AT = startOf(36);
export const LOCK_AT = startOf(39);
export const ONTO_AT = startOf(40);
export const THEIR_AT = startOf(41);
export const MUSCLES_AT = startOf(42);
export const RESISTANT_AT = startOf(43);
export const IMMUNE_AT = startOf(45);
export const SPEED_AT = startOf(48);
export const AND_AT = startOf(49);
export const CHEATING_AT = startOf(52);
export const BETS_AT = startOf(53);
export const PLACE_AT = startOf(54);

/** The cuts between shots, each just before the first word of its beat. */
export const CUT = {
  book: startOf(6) - 0.1,
  fight: startOf(17) - 0.12,
  secret: startOf(31) - 0.12,
  wary: startOf(43) - 0.12,
  cheat: startOf(46) - 0.15,
  wink: startOf(49) - 0.1,
  bets: startOf(53) - 0.12,
} as const;

export type Scene = 'hook' | 'book' | 'fight' | 'secret' | 'wary' | 'cheat';

export const sceneAt = (t: number): Scene => {
  const u = wrap(t);
  if (u < CUT.book || u >= CUT.bets) return 'hook';
  if (u < CUT.fight) return 'book';
  if (u < CUT.secret) return 'fight';
  if (u < CUT.wary) return 'secret';
  if (u < CUT.cheat) return 'wary';
  return 'cheat';
};

const pulse = (u: number, at: number, up: number, down: number): number =>
  u < at ? 0 : u < at + up ? Math.sin(((u - at) / up) * Math.PI * 0.5) : Math.max(0, 1 - (u - at - up) / down) ** 2;

/** A flick of the tongue starting at each of `starts`, 0 in .. 1 out. */
function flick(u: number, starts: readonly number[], len = 0.3): number {
  for (const s of starts) if (u >= s && u < s + len) return Math.sin(((u - s) / len) * Math.PI);
  return 0;
}

// ---------------------------------------------------------------- frame 1 (and the bets)

/** The standoff's own clock: the bets run into frame 1 (negative before the loop point). */
export const hookClock = (t: number): number => {
  const u = wrap(t);
  return u >= CUT.bets ? u - LOOP_S : u;
};

export interface Standoff {
  /** The cobra's sway (px, its own units) and bob. */
  readonly sway: number;
  readonly bob: number;
  readonly spread: number;
  readonly tongue: number;
  /** The mongoose weaving its head, and its tail bristling. */
  readonly weave: number;
  readonly fluff: number;
  readonly zoom: number;
}

export function standoffAt(t: number): Standoff {
  const u = hookClock(t);
  return {
    sway: 9 * Math.sin(u * 2.1),
    bob: 4 * Math.sin(u * 4.2 + 0.6),
    spread: 0.94 + 0.06 * pulse(u, COBRA_AT - 0.05, 0.15, 0.6),
    tongue: flick(u, [-1.25, 0.75, 2.4]),
    weave: Math.sin(u * 2.6 + 1.1),
    fluff: 0.16 * pulse(u, RIKKI_AT, 0.2, 0.9),
    zoom: 1 + 0.012 * (1 + Math.sin(u * 0.9 + 0.4)),
  };
}

// ---------------------------------------------------------------- the book

/** The illustration filling in: the mongoose on "mongoose", the two cobras on "two cobras" (0 .. 1). */
export const bookMongoose = (t: number): number => ramp(wrap(t), MONGOOSE_AT - 0.15, MONGOOSE_AT + 0.05);
export const bookCobras = (t: number): number => ramp(wrap(t), TWO_AT - 0.08, TWO_AT + 0.25);
/** The slow push in on the book (1 .. 1.08). */
export const bookZoom = (t: number): number => 1 + 0.08 * ramp(wrap(t), CUT.book, CUT.fight);

// ---------------------------------------------------------------- the fight

/** Each strike: 0 back .. 1 full out, a quick throw and a slower return. */
export function strikeAt(t: number): number {
  const u = wrap(t);
  let k = 0;
  for (const s of STRIKES) {
    const out = ramp(u, s - 0.1, s + 0.04);
    const back = 1 - ramp(u, s + 0.14, s + 0.46);
    k = Math.max(k, Math.min(out, back));
  }
  return k;
}

/** The mongoose's dodge from strike i: 0 .. 1 .. 0 over the hop, already mostly away when the strike lands. */
export function dodgeAt(t: number): { readonly k: number; readonly i: number } {
  const u = wrap(t);
  for (let i = 0; i < STRIKES.length; i++) {
    const s = STRIKES[i]!;
    if (u >= s - 0.25 && u < s + 0.45) return { k: Math.sin(((u - s + 0.25) / 0.7) * Math.PI), i };
  }
  return { k: 0, i: -1 };
}

/** After the last strike the cobra stays low (0 .. 1). */
export const lowAt = (t: number): number => ramp(wrap(t), STRIKES[2] + 0.2, STRIKES[2] + 0.5);
/** The leap at the head: 0 crouched .. 1 the bite landed, on "HEAD". */
export const lungeAt = (t: number): number => ramp(wrap(t), THEN_AT + 0.02, HEAD_AT + 0.02);
/** The jaws closing on "HEAD" (1 wide .. 0.42 gripping). */
export const jawAt = (t: number): number => 1 - 0.58 * ramp(wrap(t), HEAD_AT - 0.06, HEAD_AT + 0.06);
/** The punch in on the bite. */
export const punchAt = (t: number): number => ramp(wrap(t), HEAD_AT - 0.02, HEAD_AT + 0.12);

// ---------------------------------------------------------------- the key and the lock

/** The cobra's mouth opening as the secret is asked. */
export const fangAt = (t: number): number => ramp(wrap(t), SECRET_AT - 0.1, SECRET_AT + 0.25);
/** The drop on the fang: 0 none .. 1 full and glowing, on "nerve". */
export const dropAt = (t: number): number => ramp(wrap(t), NERVE_AT - 0.1, NERVE_AT + 0.25);
/** The drop turning into the key, on "toxin". */
export const keyAt = (t: number): number => ramp(wrap(t), TOXIN_AT - 0.05, TOXIN_AT + 0.3);

/** The key's tip, px short of the keyhole (0 = touching), bouncing back off it on "lock", "onto" and "their". */
export function keyGap(t: number): number {
  const u = wrap(t);
  const approach = 240 * (1 - ramp(u, TOXIN_AT + 0.2, LOCK_AT));
  const bounce = 34 * (pulse(u, LOCK_AT + 0.02, 0.06, 0.2) + 0.8 * pulse(u, ONTO_AT, 0.05, 0.14) + 0.7 * pulse(u, THEIR_AT, 0.05, 0.14));
  const away = 120 * ramp(u, MUSCLES_AT + 0.1, MUSCLES_AT + 0.5);
  return approach + bounce + away;
}
/** The key rattling in the keyhole's mouth (radians). */
export const keyRattle = (t: number): number => {
  const u = wrap(t);
  return u > LOCK_AT && u < MUSCLES_AT ? 0.05 * Math.sin(u * 55) * (1 - ramp(u, MUSCLES_AT - 0.1, MUSCLES_AT)) : 0;
};
/** The muscle lighting up as it is named, the key's glow fading. */
export const muscleGlow = (t: number): number => ramp(wrap(t), MUSCLES_AT - 0.05, MUSCLES_AT + 0.25);

// ---------------------------------------------------------------- wary and the wink

/** The mongoose backing a step on "not immune" (0 .. 1). */
export const backOffAt = (t: number): number => ramp(wrap(t), IMMUNE_AT - 0.35, IMMUNE_AT + 0.25);
/** The dash across: 0 off the left .. 1 off the right. */
export const dashAt = (t: number): number => clamp01((wrap(t) - (SPEED_AT - 0.35)) / 0.85);
/** The near eye closing in the wink on "cheating". */
export const winkAt = (t: number): number => {
  const u = wrap(t);
  return Math.min(ramp(u, CHEATING_AT - 0.08, CHEATING_AT + 0.06), 1 - ramp(u, CHEATING_AT + 0.22, CHEATING_AT + 0.34));
};

// ---------------------------------------------------------------- the words

export interface Line {
  readonly words: readonly Word[];
  readonly from: number;
  readonly to: number;
}

/** When the hook's words come up again, over the last of the bets. */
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
  hook: { y: 380, gap: 122, size: 124 },
  line: { y: 400, size: 116 },
  question: { y: 516, size: 100, text: 'cobra or mongoose?' },
} as const;

/** The question under the last line: in on "place", gone as the hook comes back. */
export const questionAt = (t: number): number => {
  const u = wrap(t);
  return Math.min(ramp(u, PLACE_AT - 0.1, PLACE_AT + 0.15), 1 - ramp(u, HOOK_FROM, LOOP_S - 0.04));
};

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
 * The voice's gain envelope (audio.ts): "Resistant… not immune." measures
 * −25.3 LUFS against −22.1 for the whole take (3.2 dB under, inside the
 * ~4 dB rule); it is lifted 1.5 dB anyway so the quiet beat stays clear.
 */
export const VOICE_LIFT: readonly { readonly from: number; readonly to: number; readonly db: number }[] = [
  { from: startOf(43), to: endOf(45), db: 1.5 },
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
 * Quiet under the voice, one mood per beat: the hiss and growl of the
 * standoff, a page turning by lamplight, strikes and misses, the snap of the
 * bite; in the dark a tick, a drip and the key's clicks; a tense creak for
 * the wary pause; a whoosh and a sparkle for the wink; the standoff's hiss
 * again for the bets.
 */
export const SOUNDS: readonly SoundCue[] = [
  cue('strike', 0.05, 0.6, 0.3, -0.3),
  cue('growl', RIKKI_AT, 1.25, 0.3, 0.3),
  cue('card', CUT.book + 0.05, 1, 0.4),
  cue('appear', MONGOOSE_AT, 1.1, 0.35, 0.2),
  cue('strike', TWO_AT, 0.7, 0.3, -0.2),
  cue('pounce', CUT.fight + 0.15, 0.9, 0.35, 0.2),
  ...STRIKES.flatMap((s, i) => [cue('strike', s - 0.08, 0.85 + 0.08 * i, 0.5, -0.2), cue('miss', s + 0.18, 1 + 0.1 * i, 0.35, 0.3)]),
  cue('pounce', THEN_AT, 1.1, 0.45, 0.2),
  cue('nip', HEAD_AT, 0.8, 0.5),
  cue('bump', HEAD_AT + 0.02, 0.7, 0.5),
  cue('tick', SECRET_AT, 0.9, 0.3),
  cue('appear', NERVE_AT, 0.8, 0.35, -0.2),
  cue('plop', TOXIN_AT + 0.05, 1.2, 0.3),
  cue('click', LOCK_AT + 0.02, 0.9, 0.5, 0.3),
  cue('click', ONTO_AT, 1, 0.45, 0.3),
  cue('click', THEIR_AT, 0.95, 0.45, 0.3),
  cue('miss', MUSCLES_AT + 0.1, 0.8, 0.3),
  cue('squeeze', RESISTANT_AT, 0.8, 0.3),
  cue('tick', IMMUNE_AT, 0.8, 0.25),
  cue('dive', SPEED_AT - 0.3, 1.2, 0.4),
  cue('appear', CHEATING_AT + 0.02, 1.6, 0.35),
  cue('strike', CUT.bets + 0.3, 0.55, 0.25, -0.3),
  cue('tick', PLACE_AT, 1, 0.25),
];

/** Every value the picture is drawn from at t, by name (each shot's values only while that shot shows). */
export function stateAt(t: number): Readonly<Record<string, number>> {
  const s = standoffAt(t);
  const hook = sceneAt(t) === 'hook';
  return {
    scene: ['hook', 'book', 'fight', 'secret', 'wary', 'cheat'].indexOf(sceneAt(t)),
    hookClock: hookClock(t),
    sway: hook ? s.sway : 0, bob: hook ? s.bob : 0, spread: hook ? s.spread : 0, tongue: hook ? s.tongue : 0,
    weave: hook ? s.weave : 0, fluff: hook ? s.fluff : 0, zoom: hook ? s.zoom : 0,
    hookAlpha: hookAlpha(t), question: questionAt(t),
    strike: sceneAt(t) === 'fight' ? strikeAt(t) : 0, lunge: sceneAt(t) === 'fight' ? lungeAt(t) : 0,
    key: sceneAt(t) === 'secret' ? keyAt(t) : 0, wink: sceneAt(t) === 'cheat' ? winkAt(t) : 0, dash: sceneAt(t) === 'cheat' ? dashAt(t) : 0,
  };
}
