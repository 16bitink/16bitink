import { BOIL_FPS } from '../../../src/art/textures';
import { clamp01, lerp, ramp, window01 } from '../short';
import { type ArtKey, type Placed, SPOTS, spotOnScreen } from './art/birds';
import { LOOP_S, TEMPO, WORDS } from './words';

export { LOOP_S };

/**
 * "America's national bird… is a THIEF!": bald eagles chase ospreys until they drop their fish, then catch it
 * in mid-air; Ben Franklin, in a letter to his daughter dated 26 January 1784 (never sent), called the eagle
 * "a bird of bad moral character" that "does not get his living honestly"; the bald eagle became the official
 * U.S. national bird by a law signed 24 December 2024. Told by a narrator (words.ts), every beat a pure
 * function of time over LOOP_S:
 *
 *   0     "America's national bird… is a THIEF!" (shock): frame 1, the bald eagle big, a silver fish in its
 *         talons, the osprey flapping beside it, beak open, outraged; a punch on "THIEF".
 *   2.9   "This osprey just caught a fish." (proud, sunny): over a lake, the osprey bursts up out of a splash
 *         with the fish in its feet; warm light, a bright ding on "fish".
 *   5.1   "And here comes the bald eagle…" (menace): the sky darkens, the eagle sweeps in above, talons out.
 *   7.3   "it chases the osprey until it DROPS the fish, then snatches it in mid-air!" (action): the chase,
 *         streaks; on "DROPS" the osprey turns, screaming, the fish falls; the eagle swoops, grabs it (flash)
 *         and climbs away with it; the osprey flaps after it (frame 1's picture again).
 *  11.8   "Ben Franklin noticed. In 1784 he called the eagle 'a bird of bad moral character'!" (laugh): his
 *         study, the eagle and the osprey through the window; he writes; a letter dated "Jan. 26, 1784"
 *         takes the quote in his hand, word by word.
 *  17.5   "And in 2024, it became the OFFICIAL national bird anyway." (triumph): gold rays, the eagle perched
 *         proud with a gold rosette, "2024", a red banner "OFFICIAL NATIONAL BIRD", confetti.
 *  20.9   "Sorry, Ben, but" (sarcastic): Franklin facepalms, the colour drains a little; from ~22.1 frame 1
 *         sweeps in from the right and lands on the loop point.
 */

export const BOIL_STEPS = LOOP_S * BOIL_FPS;
export const boilAt = (t: number): number => Math.floor(t * BOIL_FPS + 1e-9) % BOIL_STEPS;
export const wrap = (t: number): number => ((t % LOOP_S) + LOOP_S) % LOOP_S;

/** When a word of the voiceover begins / ends, in voice.mp3. */
export function said(text: string, nth = 1): number {
  const w = WORDS.filter((x) => x.text === text)[nth - 1];
  if (!w) throw new Error(`"${text}" (#${nth}) isn't in the voiceover`);
  return w.start / TEMPO;
}
const ended = (text: string, nth = 1): number => said(text, nth) + (WORDS.filter((x) => x.text === text)[nth - 1]!.end - WORDS.filter((x) => x.text === text)[nth - 1]!.start) / TEMPO;

export const AT = {
  thief: said('THIEF!'),
  this: said('This'),
  osprey: said('osprey'),
  fish: said('fish.'),
  and: said('And'),
  bald: said('bald'),
  eagle: said('eagle…'),
  it: said('it'),
  chases: said('chases'),
  drops: said('DROPS'),
  fish2: said('fish,'),
  snatches: said('snatches'),
  midair: said('mid-air!'),
  ben: said('Ben'),
  noticed: said('noticed.'),
  year: said('1784'),
  called: said('called'),
  eagle2: said('eagle'),
  quote: said('"a'),
  bad: said('bad'),
  character: said('character"!'),
  quoteEnd: ended('character"!'),
  and2: said('And', 2),
  y2024: said('2024,'),
  official: said('OFFICIAL'),
  anyway: said('anyway.'),
  sorry: said('Sorry,'),
  ben2: said('Ben,'),
  but: said('but'),
  end: ended('but'),
} as const;

// ---------------------------------------------------------------- the shots

export type ShotName = 'hook' | 'catch' | 'menace' | 'chase' | 'franklin' | 'official' | 'palm';
type Cut = Exclude<ShotName, 'hook'>;

export const CUTS: Readonly<Record<Cut, number>> = {
  catch: AT.this - 0.1,
  menace: AT.and - 0.1,
  chase: AT.it - 0.1,
  franklin: AT.ben - 0.15,
  official: AT.and2 - 0.1,
  palm: AT.sorry - 0.1,
};
const ORDER: readonly Cut[] = ['catch', 'menace', 'chase', 'franklin', 'official', 'palm'];
/** From here frame 1 sweeps in over the facepalm, landing on the loop point. */
export const SWEEP_AT = LOOP_S - 0.4;

export interface Shot {
  readonly name: ShotName;
  /** Seconds into the shot. */
  readonly s: number;
}

export function shotAt(t: number): Shot {
  const u = wrap(t);
  let name: ShotName = 'hook';
  let from = 0;
  for (const n of ORDER) {
    if (u >= CUTS[n]) {
      name = n;
      from = CUTS[n];
    }
  }
  return { name, s: u - from };
}

/** How far frame 1 has swept in over the last shot (0 .. 1 at the loop point). */
export const sweepAt = (t: number): number => ramp(wrap(t), SWEEP_AT, LOOP_S) ** 0.8;

// ---------------------------------------------------------------- motion helpers

/** Integer cycles per loop, so every motion meets itself at the loop point. */
const cyc = (t: number, n: number, phase = 0): number => (2 * Math.PI * n * wrap(t)) / LOOP_S + phase;
const pop = (u: number, at: number, k: number, w = 7): number => (u > at - 0.05 ? k * Math.exp(-(((u - at) * w) ** 2)) : 0);

export interface Sprite {
  readonly key: ArtKey;
  readonly p: Placed;
}

// ---------------------------------------------------------------- frame 1 (hook), reused for the sweep

/** Frame 1: the eagle with the fish big, the osprey behind it to the right, both bobbing on their wingbeats. */
export function hookSprites(t: number): readonly Sprite[] {
  const u = wrap(t);
  const punch = 1 + pop(u, AT.thief, 0.06, 6);
  const bob = Math.sin(cyc(t, 15));
  const flap = Math.sin(cyc(t, 24, 1.1));
  const k = 1.5 * punch;
  return [
    { key: 'ospreyCry', p: { x: 846 + 6 * flap, y: 430 + 14 * flap, k: 1.05 * punch, a: -0.04 + 0.03 * flap, beat: flap } },
    { key: 'eagleFish', p: { x: 470, y: 780 + 10 * bob, k, a: 0.02 * bob, beat: bob } },
  ];
}

// ---------------------------------------------------------------- the catch (lake)

export const HORIZON = 1300;

/** The osprey bursting up out of the lake with the fish. */
export function catchSprites(t: number): { readonly sprites: readonly Sprite[]; readonly splash: number; readonly splashAt: { x: number; y: number } } {
  const u = wrap(t);
  const s = u - CUTS.catch;
  const up = ramp(s, 0, 0.9);
  const flap = Math.sin(cyc(t, 30));
  const x = lerp(500, 600, up) + 10 * Math.sin(s * 1.3);
  const y = lerp(1120, 780, up ** 0.7) + 12 * flap;
  return {
    sprites: [{ key: 'ospreyFish', p: { x, y, k: 2.15, a: -0.1 + 0.06 * up + 0.02 * flap, sy: 1, beat: flap } }],
    splash: clamp01(s / 1.5),
    splashAt: { x: 480, y: HORIZON + 130 },
  };
}

// ---------------------------------------------------------------- the menace

export function menaceSprites(t: number): readonly Sprite[] {
  const u = wrap(t);
  const s = u - CUTS.menace;
  const flap = Math.sin(cyc(t, 30));
  const inn = ramp(u, AT.and + 0.1, AT.eagle + 0.2);
  // The osprey flies on below, smaller; the eagle drops into the top of the frame, talons out, looming.
  return [
    { key: 'ospreyFish', p: { x: 620 + 30 * s, y: 1000 + 10 * flap, k: 1.5, a: 0.0 + 0.02 * flap, beat: flap } },
    { key: 'eagleReach', p: { x: lerp(-260, 400, inn), y: lerp(140, 520, inn), k: 2.0 + 0.1 * inn, a: 0.15 - 0.1 * inn } },
  ];
}

// ---------------------------------------------------------------- the chase, the drop, the snatch

/** Where the fish falls from (the osprey's feet as it drops it), and its fall. */
const OSPREY_K = 1.76;
const OSPREY_CRY_K = 1.39;
const REACH_K = 1.6;
const EAGLE_FISH_K = 1.05;
const FISH_K = 0.65;
/** The moment the talons close on the fish (the art swaps to the eagle carrying it). */
export const GRAB_AT = AT.snatches + 0.4;
/** When the osprey lets go (just after "DROPS"). */
export const DROP_AT = AT.drops + 0.15;

function ospreyChase(t: number): Placed {
  const u = wrap(t);
  const s = u - CUTS.chase;
  const flap = Math.sin(cyc(t, 36));
  // Dodging up and down in front of the eagle.
  return { x: 720 + 40 * Math.sin(s * 2.2), y: 700 + 50 * Math.sin(s * 3.1) + 12 * flap, k: OSPREY_K, a: 0.08 * Math.sin(s * 3.1 + 0.6), beat: flap };
}

/** The fish's centre and spin while it falls (screen px). */
export function fishFall(t: number): { readonly x: number; readonly y: number; readonly a: number } {
  const u = wrap(t);
  const from = spotOnScreen('ospreyFish', ospreyChase(DROP_AT), SPOTS.ospreyFish.fish);
  const s = Math.max(0, u - DROP_AT);
  return { x: from.x - 60 * s, y: from.y + 60 * s + 60 * s * s, a: 0.4 * Math.sin(s * 5) + 0.3 * s };
}

export function chaseSprites(t: number): readonly Sprite[] {
  const u = wrap(t);
  const s = u - CUTS.chase;
  const out: Sprite[] = [];
  const flap = Math.sin(cyc(t, 36, 0.7));
  // The osprey: with the fish until it drops it, then turned back, screaming, rising off to the right.
  if (u < DROP_AT) out.push({ key: 'ospreyFish', p: ospreyChase(t) });
  else {
    const o = ospreyChase(DROP_AT);
    const away = ramp(u, DROP_AT, CUTS.franklin);
    out.push({ key: 'ospreyCry', p: { x: o.x + 200 + 100 * away, y: o.y - 90 - 280 * away + 14 * flap, k: OSPREY_CRY_K * (1 + 0.1 * away), a: -0.06 + 0.03 * flap, beat: flap } });
  }
  if (u < GRAB_AT) {
    // The eagle: closing in from behind and above, then the swoop down onto the falling fish.
    const fall = fishFall(GRAB_AT);
    const chase = { x: 180 + 40 * s, y: 330 + 30 * Math.sin(s * 2.5) };
    const swoop = ramp(u, AT.fish2, GRAB_AT);
    const talonsAt = { x: fall.x + 10, y: fall.y - 10 };
    const base: Placed = { x: 0, y: 0, k: REACH_K, a: 0.05 };
    const off = spotOnScreen('eagleReach', base, SPOTS.eagleReach.talons);
    const target = { x: talonsAt.x - off.x, y: talonsAt.y - off.y };
    const bob = 10 * Math.sin(cyc(t, 30));
    out.push({ key: 'eagleReach', p: { x: lerp(chase.x, target.x, swoop), y: lerp(chase.y + bob, target.y, swoop), k: REACH_K, a: lerp(0, 0.18, swoop), beat: bob / 10 } });
  } else {
    // Fish in its talons, it climbs into frame 1's place as the camera closes in.
    const g = fishFall(GRAB_AT);
    const base: Placed = { x: 0, y: 0, k: EAGLE_FISH_K };
    const off = spotOnScreen('eagleFish', base, SPOTS.eagleFish.fish);
    const start = { x: g.x - off.x, y: g.y - off.y };
    const climb = ramp(u, GRAB_AT, CUTS.franklin + 0.2);
    const flapK = Math.sin(cyc(t, 15));
    out.push({ key: 'eagleFish', p: { x: lerp(start.x, 470, climb), y: lerp(start.y, 780, climb) + 8 * flapK, k: lerp(EAGLE_FISH_K, 1.4, climb) * (1 + pop(u, GRAB_AT, 0.08, 8)), a: 0.08 * (1 - climb), beat: flapK } });
  }
  return out;
}

/** The falling fish (only between the drop and the grab). */
export function looseFish(t: number): Placed | null {
  const u = wrap(t);
  if (shotAt(t).name !== 'chase' || u < DROP_AT || u >= GRAB_AT) return null;
  const f = fishFall(t);
  return { x: f.x, y: f.y, k: FISH_K, a: f.a };
}

/** The camera shake in the chase (px), strongest at the drop and the grab. */
export function shakeAt(t: number): { readonly x: number; readonly y: number } {
  const u = wrap(t);
  const k = 4 * window01(u, CUTS.chase, CUTS.franklin, 0.2) + pop(u, DROP_AT, 12, 5) + pop(u, GRAB_AT, 16, 5) + pop(u, AT.thief, 10, 6);
  return { x: k * Math.sin(u * 61), y: k * Math.sin(u * 47 + 1) };
}

/** How strong the speed streaks are. */
export const streaksAt = (t: number): number => (shotAt(t).name === 'chase' ? window01(wrap(t), CUTS.chase, CUTS.franklin, 0.25) * 0.8 : 0);

// ---------------------------------------------------------------- Franklin

export interface FranklinBeat {
  readonly write: number;
  readonly mood: 'smile' | 'strain' | 'oh' | 'smirk';
  readonly turn: number;
  readonly down: number;
  readonly blink: number;
  /** 0 .. 1 the letter in; the date written; the quote written (0 .. 1 over its words). */
  readonly letter: number;
  readonly date: number;
  readonly quote: number;
}

export function franklinAt(t: number): FranklinBeat {
  const u = wrap(t);
  const letter = ramp(u, AT.year - 0.35, AT.year + 0.05);
  const date = ramp(u, AT.year, AT.year + 0.7);
  const quote = ramp(u, AT.quote - 0.05, AT.quoteEnd);
  // He looks out of the window ("noticed"), then down to write; a raised brow (smirk) on the quote.
  const look = 1 - ramp(u, AT.year - 0.3, AT.year + 0.2);
  const blink = window01(u, AT.noticed + 0.35, AT.noticed + 0.5, 0.05) + window01(u, AT.bad + 0.6, AT.bad + 0.75, 0.05);
  return {
    write: ramp(u, AT.year, AT.quoteEnd),
    mood: u < AT.year ? 'oh' : u < AT.quote ? 'smile' : 'smirk',
    turn: lerp(0.15, 0.85, look),
    down: lerp(0.6, -0.2, look),
    blink: clamp01(blink),
    letter,
    date,
    quote,
  };
}

/** The little eagle and osprey through the study window (window px, 0..1 across). */
export function windowBirds(t: number): readonly Sprite[] {
  const s = wrap(t) - CUTS.franklin;
  const flap = Math.sin(cyc(t, 15));
  return [
    { key: 'ospreyCry', p: { x: 0.78 + 0.02 * Math.sin(s * 2), y: 0.32 + 0.02 * flap, k: 0.28, a: -0.05, beat: flap } },
    { key: 'eagleFish', p: { x: 0.42 + 0.03 * s * 0.2, y: 0.55 + 0.02 * flap, k: 0.33, a: 0.02, beat: flap } },
  ];
}

// ---------------------------------------------------------------- 2024

export function officialAt(t: number): { readonly perch: Placed; readonly rosette: number; readonly year: number; readonly banner: number; readonly rays: number; readonly confetti: number } {
  const u = wrap(t);
  const s = u - CUTS.official;
  const breathe = Math.sin(cyc(t, 9));
  const proud = 1 + pop(u, AT.official, 0.05, 6);
  return {
    perch: { x: 600, y: 790 + 4 * breathe, k: 2.4 * proud * (1 + 0.02 * s) },
    rosette: ramp(u, AT.y2024 + 0.3, AT.y2024 + 0.7),
    year: ramp(u, AT.y2024 - 0.1, AT.y2024 + 0.25),
    banner: ramp(u, AT.official - 0.1, AT.official + 0.3),
    rays: s * 0.12,
    confetti: ramp(u, AT.official - 0.05, AT.official + 0.2),
  };
}

// ---------------------------------------------------------------- mood

export interface Mood {
  /** Colour drained to grey-blue. */
  readonly drain: number;
  /** Warm light. */
  readonly warm: number;
  /** A darker edge. */
  readonly vignette: number;
  /** A dark storm tint over the sky (menace). */
  readonly dark: number;
}

export function moodAt(t: number): Mood {
  const u = wrap(t);
  const name = shotAt(t).name;
  const menace = window01(u, CUTS.menace - 0.05, CUTS.chase + 0.3, 0.4);
  const sunny = window01(u, CUTS.catch, CUTS.menace + 0.4, 0.3);
  // Candlelight indoors; it goes as frame 1 sweeps in over the facepalm.
  const candle = name === 'franklin' ? 1 : name === 'palm' ? 1 - sweepAt(t) : 0;
  const gold = window01(u, CUTS.official, CUTS.palm, 0.15);
  const sarcastic = window01(u, CUTS.palm, SWEEP_AT + 0.2, 0.25);
  return {
    drain: 0.35 * menace + 0.4 * sarcastic,
    warm: 0.28 * sunny + 0.18 * candle + 0.2 * gold,
    vignette: 0.7 * menace + 0.2 * candle + 0.3 * sarcastic,
    dark: 0.4 * menace,
  };
}

/** A white flash: the punch on "THIEF", the grab. */
export function flashAt(t: number): number {
  const u = wrap(t);
  const f = (at: number, k: number): number => (u < at ? 0 : k * (1 - ramp(u, at, at + 0.25)));
  return Math.max(f(AT.thief, 0.35), f(GRAB_AT, 0.45), f(AT.official, 0.3));
}
