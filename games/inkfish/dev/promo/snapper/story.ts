import { BOIL_FPS } from '../../../src/art/textures';
import { clamp01, curveAt, type Key, lerp, ramp, window01 } from '../short';
import { HERO, type Pt } from './art/geometry';
import { LOOP_S, TEMPO, WORDS } from './words';

export { LOOP_S };

/**
 * "This turtle goes fishing with its tongue": an alligator snapping turtle lies still on a murky river bottom,
 * jaws wide, wriggling the worm-shaped lure on its tongue; a bluegill comes for the worm and the jaws snap.
 * Facts (Missouri Department of Conservation): the tongue carries a worm-shaped appendage it can wriggle; it lies
 * motionless with its mouth open and catches fish that come close; adults 35–150 lb, the record over 250 lb, so
 * big ones top 200 lb. Every beat is a function of video time t (seconds) over a loop of LOOP_S, timed to the
 * narrator's words (words.ts), with a new mood on every sentence (the water's grade, the camera, the sounds).
 *
 *   0     CURIOUS. "This turtle goes fishing… with its TONGUE!": frame 1, the turtle face-on filling the frame,
 *         jaws wide, the lure wriggling on its tongue, a bluegill right at the mouth; a push-in on "TONGUE!"
 *   2.95  SNEAKY. "It lies still on the river bottom, mouth wide open, and wiggles a little worm.": the bluegill
 *         flicks away, the camera pulls back to the whole turtle on the gloomy riverbed (algae on its shell),
 *         back in to the mouth on "mouth wide open", then close on the worm wriggling on "wiggles"
 *   7.7   SURPRISE. "Except the worm is PART of its tongue!": from the worm, a gentle zoom out shows it growing
 *         out of the tongue; a chalk line runs round the tongue on "PART"
 *  10.0   TENSION. "A fish swims in for a snack…": a bluegill swims in and inches up to the worm; a heartbeat
 *  12.06  SHOCK. "SNAP!": the jaws shut (the closed painting, cut on one frame), a burst of silt, a jolt; the fish
 *         is simply gone
 *  12.9   LAUGH. "The fish came for dinner… and it WAS dinner.": the turtle smug, eyes half shut, a burp of bubbles
 *  15.8   WOW. "And this turtle can top TWO hundred pounds!": cut to a bright studio: the turtle on a freight
 *         scale, a man beside it; the needle swings up, "200+ lb (90+ kg)", and the man throws his hands up
 *  18.47  SARCASTIC. "Free worm, they said. Turns out": back on the riverbed, jaws open again, a "FREE WORM" sign
 *         stuck in the mud; the next bluegill swims in, and the camera glides into frame 1.
 */

/** The line boil steps at the game's 8 a second: whole cycles a loop. */
export const BOIL_STEPS = LOOP_S * BOIL_FPS;
export const boilAt = (t: number): number => Math.floor(t * BOIL_FPS + 1e-9) % BOIL_STEPS;

/** Time folded into the loop. */
export const wrap = (t: number): number => ((t % LOOP_S) + LOOP_S) % LOOP_S;

/** Whole cycles a loop, as a phase in radians: wiggles that are where they were at the seam. */
export const cycles = (n: number, t: number): number => (2 * Math.PI * n * t) / LOOP_S;

/** When a word of the voiceover begins (`nth` for a word said more than once). */
export function said(text: string, nth = 1): number {
  const w = WORDS.filter((x) => x.text === text)[nth - 1];
  if (!w) throw new Error(`"${text}" (#${nth}) isn't in the voiceover`);
  return w.start / TEMPO;
}
/** When a word ends. */
export function ends(text: string, nth = 1): number {
  const w = WORDS.filter((x) => x.text === text)[nth - 1];
  if (!w) throw new Error(`"${text}" (#${nth}) isn't in the voiceover`);
  return w.end / TEMPO;
}

/** The words the picture is cut to. */
export const AT = {
  turtle: said('turtle'),
  fishing: said('fishing…'),
  tongue: said('TONGUE!'),
  tongueEnd: ends('TONGUE!'),
  it: said('It'),
  lies: said('lies'),
  river: said('river'),
  bottom: said('bottom,'),
  mouth: said('mouth'),
  open: said('open,'),
  wiggles: said('wiggles'),
  worm: said('worm.'),
  except: said('Except'),
  worm2: said('worm'),
  part: said('PART'),
  tongue2: said('tongue!'),
  tongue2End: ends('tongue!'),
  a: said('A'),
  fish: said('fish'),
  swims: said('swims'),
  snack: said('snack…'),
  snap: said('SNAP!'),
  the: said('The'),
  fish2: said('fish', 2),
  dinner: said('dinner…'),
  was: said('WAS'),
  dinner2: said('dinner.'),
  and2: said('And'),
  turtle2: said('turtle', 2),
  top: said('top'),
  two: said('TWO'),
  hundred: said('hundred'),
  pounds: said('pounds!'),
  free: said('Free'),
  worm3: said('worm,'),
  said: said('said.'),
  turns: said('Turns'),
} as const;

/** The jaws shut on "SNAP!". */
export const SNAP_T = AT.snap + 0.02;
/** Cut to the studio just before "And this turtle…", and back to the river just before "Free worm". */
export const SIZE_CUT = AT.and2 - 0.08;
export const RIVER_BACK = AT.free - 0.1;

export type Scene = 'river' | 'size';
export const sceneAt = (t: number): Scene => {
  const u = wrap(t);
  return u >= SIZE_CUT && u < RIVER_BACK ? 'size' : 'river';
};

/** The jaws: shut from the snap until the cut to the studio (they are open again when it cuts back). */
export const shutAt = (t: number): boolean => {
  const u = wrap(t);
  return u >= SNAP_T && u < RIVER_BACK;
};

// ---------------------------------------------------------------- moods

export type Mood = 'curious' | 'sneaky' | 'surprise' | 'tension' | 'shock' | 'laugh' | 'wow' | 'sarcastic';

/** A new mood on every sentence, from just before its first word: [start, mood, fade s]. */
export const MOOD_KEYS: readonly (readonly [number, Mood, number])[] = [
  [0, 'curious', 0.3],
  [AT.it - 0.1, 'sneaky', 0.6],
  [AT.except - 0.05, 'surprise', 0.25],
  [AT.a - 0.1, 'tension', 0.5],
  [SNAP_T, 'shock', 0.05],
  [AT.the - 0.15, 'laugh', 0.3],
  [SIZE_CUT, 'wow', 0.01],
  [RIVER_BACK, 'sarcastic', 0.01],
];

/** The mood now and the one it is fading from: `u` 0 (all `from`) .. 1 (all `to`). */
export function moodAt(t: number): { readonly from: Mood; readonly to: Mood; readonly u: number } {
  const v = wrap(t);
  let i = 0;
  while (i < MOOD_KEYS.length - 1 && v >= MOOD_KEYS[i + 1]![0]) i++;
  const [at, to, fade] = MOOD_KEYS[i]!;
  // The loop's last mood fades into the first over the last second, so the seam doesn't jump.
  if (i === MOOD_KEYS.length - 1) return { from: to, to: 'curious', u: ramp(v, LOOP_S - 1.2, LOOP_S) };
  if (i === 0) return { from: 'curious', to, u: 1 };
  return { from: MOOD_KEYS[i - 1]![1], to, u: ramp(v, at, at + fade) };
}

/** The river's grade for each mood: how dark, how green, how warm, a red pulse, the vignette, a light shaft. */
export interface Grade {
  readonly dark: number;
  readonly green: number;
  readonly warm: number;
  readonly red: number;
  readonly vignette: number;
  readonly light: number;
}
const GRADES: Readonly<Record<Mood, Grade>> = {
  curious: { dark: 0.12, green: 0.1, warm: 0.12, red: 0, vignette: 0.45, light: 0.6 },
  sneaky: { dark: 0.38, green: 0.32, warm: 0, red: 0, vignette: 0.75, light: 0.2 },
  surprise: { dark: 0.05, green: 0.05, warm: 0.3, red: 0, vignette: 0.35, light: 1 },
  tension: { dark: 0.4, green: 0.2, warm: 0, red: 0.25, vignette: 0.85, light: 0.1 },
  shock: { dark: 0.15, green: 0.1, warm: 0.05, red: 0.1, vignette: 0.6, light: 0.4 },
  laugh: { dark: 0, green: 0.05, warm: 0.35, red: 0, vignette: 0.35, light: 0.9 },
  wow: { dark: 0, green: 0, warm: 0.2, red: 0, vignette: 0.3, light: 1 },
  sarcastic: { dark: 0.2, green: 0.22, warm: 0, red: 0, vignette: 0.55, light: 0.35 },
};
export function gradeAt(t: number): Grade {
  const m = moodAt(t);
  const a = GRADES[m.from];
  const b = GRADES[m.to];
  const mix = (k: keyof Grade): number => lerp(a[k], b[k], m.u);
  return { dark: mix('dark'), green: mix('green'), warm: mix('warm'), red: mix('red'), vignette: mix('vignette'), light: mix('light') };
}

/** The heartbeat's red pulse under the tension (0 .. 1), in time with the beats in script.ts. */
export const HEART_FROM = AT.a - 0.05;
export const HEART_GAP = 0.5;
export function pulseAt(t: number): number {
  const u = wrap(t);
  if (u < HEART_FROM || u > SNAP_T) return 0;
  const s = (u - HEART_FROM) % HEART_GAP;
  return Math.exp(-s * 9);
}

// ---------------------------------------------------------------- the camera (river scenes)

/** World px are hero-open's; screen = (world - centre) × zoom + (540, 960). */
export interface Camera {
  readonly x: number;
  readonly y: number;
  readonly zoom: number;
}

/** Frame 1: the head and the open mouth filling the frame, the lure low in the middle, the fish at its right. */
export const HOOK_CAM: Camera = { x: 372, y: 612, zoom: 2.15 };
/** The whole turtle on the riverbed. */
const WIDE: Camera = { x: 492, y: 520, zoom: 1.02 };

const CAM_KEYS: readonly { readonly t: number; readonly c: Camera; readonly r?: number }[] = [
  { t: 0, c: HOOK_CAM, r: 0.03 },
  { t: AT.tongue - 0.05, c: { x: 366, y: 612, zoom: 2.22 } },
  { t: AT.tongueEnd + 0.1, c: { x: 352, y: 606, zoom: 2.55 }, r: 0 },
  { t: AT.it - 0.05, c: { x: 352, y: 604, zoom: 2.5 }, r: 0 },
  { t: AT.bottom, c: WIDE, r: 0 },
  { t: AT.mouth - 0.1, c: { x: 488, y: 522, zoom: 1.05 }, r: 0 },
  { t: AT.open + 0.1, c: { x: 336, y: 540, zoom: 1.85 }, r: 0 },
  { t: AT.wiggles - 0.05, c: { x: 330, y: 560, zoom: 2.0 } },
  { t: AT.worm, c: { x: 320, y: 592, zoom: 3.5 }, r: 0 },
  { t: AT.except, c: { x: 320, y: 594, zoom: 3.55 }, r: 0 },
  { t: AT.tongue2End + 0.1, c: { x: 324, y: 578, zoom: 2.35 }, r: 0 },
  { t: AT.a - 0.05, c: { x: 330, y: 570, zoom: 2.3 }, r: 0 },
  { t: AT.swims + 0.2, c: { x: 380, y: 560, zoom: 1.8 } },
  { t: SNAP_T - 0.05, c: { x: 352, y: 570, zoom: 2.1 }, r: 0 },
  { t: SNAP_T + 0.12, c: { x: 340, y: 540, zoom: 2.0 }, r: 0 },
  { t: AT.the, c: { x: 340, y: 520, zoom: 1.85 }, r: 0 },
  { t: AT.was - 0.05, c: { x: 336, y: 500, zoom: 1.95 }, r: 0 },
  { t: AT.was + 0.3, c: { x: 336, y: 480, zoom: 2.35 }, r: 0 },
  { t: SIZE_CUT, c: { x: 336, y: 482, zoom: 2.4 }, r: 0 },
  // The studio is on screen in between; the river comes back on the medium shot with the sign.
  { t: RIVER_BACK, c: { x: 300, y: 560, zoom: 1.32 }, r: 0 },
  { t: AT.said + 0.2, c: { x: 306, y: 568, zoom: 1.38 } },
  { t: LOOP_S, c: HOOK_CAM, r: 0.03 },
];

function camKeys(k: keyof Camera): Key[] {
  return CAM_KEYS.map(({ t, c, r }) => (r === undefined ? { t, at: c[k] } : { t, at: c[k], rate: k === 'zoom' ? r : 0 }));
}
const CAM_X = camKeys('x');
const CAM_Y = camKeys('y');
const CAM_Z = camKeys('zoom');

/** Jolts of the picture: the snap, the burp, the turtle landing on the scale; px. */
const JOLTS: readonly (readonly [number, number, number])[] = [
  [SNAP_T, 34, 0.5],
  [AT.dinner + 0.25, 6, 0.3],
  [SIZE_CUT + 0.04, 16, 0.35],
];
export function shakeAt(t: number): Pt {
  const u = wrap(t);
  let x = 0;
  let y = 0;
  for (const [at, size, len] of JOLTS) {
    const s = u - at;
    if (s < 0 || s > len) continue;
    const amp = size * (1 - s / len) ** 2;
    x += amp * Math.sin(s * 115);
    y += amp * 0.7 * Math.cos(s * 140);
  }
  return { x, y };
}

export function cameraAt(t: number): Camera {
  const u = wrap(t);
  return { x: curveAt(CAM_X, u).at, y: curveAt(CAM_Y, u).at, zoom: curveAt(CAM_Z, u).at };
}

export const toScreen = (cam: Camera, p: Pt): Pt => ({ x: 540 + (p.x - cam.x) * cam.zoom, y: 960 + (p.y - cam.y) * cam.zoom });

// ---------------------------------------------------------------- the turtle and its lure

/** A satisfied little bob of the head after the meal (world px). */
export const bobAt = (t: number): number => {
  const u = wrap(t);
  return -5 * window01(u, AT.the, SIZE_CUT, 0.3) * Math.sin(((u - AT.the) * Math.PI * 2) / 1.4) ** 2;
};

/** The lure: wriggling all the time (whole cycles a loop), hardest on "wiggles" and as the fish closes in. */
export function lureAt(t: number): { readonly phase: number; readonly wiggle: number; readonly alpha: number } {
  const u = wrap(t);
  const hard = Math.max(window01(u, AT.wiggles - 0.1, AT.except + 0.3, 0.25), 0.8 * window01(u, AT.tongue - 0.1, AT.it, 0.2), 0.7 * window01(u, AT.swims, SNAP_T, 0.4));
  return { phase: cycles(30, u), wiggle: 0.45 + 0.55 * hard, alpha: shutAt(u) ? 0 : 1 };
}

/** The chalk line round the tongue on "PART of its tongue!": 0 .. 1 drawn, and how much shows. */
export const chalkDrawn = (t: number): number => ramp(wrap(t), AT.part - 0.05, AT.tongue2 + 0.25);
export const chalkAt = (t: number): number => window01(wrap(t), AT.part - 0.05, AT.a + 0.1, 0.2);

// ---------------------------------------------------------------- the bluegills

export interface Fish {
  readonly x: number;
  readonly y: number;
  readonly length: number;
  /** 1 facing left (towards the lure) .. -1 facing right. */
  readonly facing: number;
  readonly beat: number;
  readonly nibble: number;
  readonly alpha: number;
}

/** Fish length in world px: a bluegill a bit smaller than the turtle's head is wide. */
export const FISH_LEN = 232;
/** Where the fish hovers in frame 1, its nose a little right of the lure's right arm (world px, its centre). */
export const HOLD: Pt = { x: HERO.lureRoot.x + 172, y: HERO.lureRoot.y - 78 };

/** The hover round HOLD: whole cycles a loop, so the fish at the seam is where it was at the start. */
const hover = (u: number): Pt => ({ x: 5 * Math.sin(cycles(7, u)), y: 6 * Math.sin(cycles(9, u)) });

/** The hook's fish (0 .. it flicks away) and the next one (swims in at the end, into frame 1). */
function hookFish(u: number): Fish | null {
  const leave = AT.it - 0.05;
  if (u < leave + 0.9) {
    const h = hover(u);
    const go = clamp01((u - leave) / 0.9);
    const turn = 1 - 2 * ramp(u, leave, leave + 0.16);
    return {
      x: HOLD.x + h.x + 820 * go ** 1.6, y: HOLD.y + h.y - 160 * go ** 1.4, length: FISH_LEN, facing: turn,
      beat: 0.07 * Math.sin(cycles(60, u)) * (1 + 1.5 * go), nibble: 1 - ramp(u, leave, leave + 0.2), alpha: 1,
    };
  }
  const from = AT.free + 0.25;
  if (u < from) return null;
  const x = curveAt([{ t: from, at: HOLD.x + 720, rate: -620 }, { t: LOOP_S - 0.45, at: HOLD.x + 35, rate: -60 }, { t: LOOP_S, at: HOLD.x, rate: 0 }], u).at;
  const y = curveAt([{ t: from, at: HOLD.y - 120, rate: 60 }, { t: LOOP_S - 0.45, at: HOLD.y - 6, rate: 10 }, { t: LOOP_S, at: HOLD.y, rate: 0 }], u).at;
  const h = hover(u);
  const settle = ramp(u, LOOP_S - 0.6, LOOP_S);
  return {
    x: x + h.x * settle, y: y + h.y * settle, length: FISH_LEN, facing: 1, beat: 0.07 * Math.sin(cycles(60, u)) * (1 + 0.8 * (1 - settle)),
    nibble: ramp(u, LOOP_S - 0.7, LOOP_S - 0.1), alpha: 1,
  };
}

/** The fish that swims in for a snack and is gone at the snap. */
function snackFish(u: number): Fish | null {
  const from = AT.a - 0.2;
  if (u < from || u >= SNAP_T) return null;
  const x = curveAt([
    { t: from, at: HOLD.x + 760, rate: -700 },
    { t: AT.snack, at: HOLD.x + 40, rate: -60 },
    { t: SNAP_T - 0.3, at: HOLD.x - 8, rate: -30 },
    { t: SNAP_T, at: HOLD.x - 60, rate: -400 },
  ], u).at;
  const y = curveAt([{ t: from, at: HOLD.y - 190, rate: 120 }, { t: AT.snack, at: HOLD.y - 10, rate: 10 }, { t: SNAP_T, at: HOLD.y + 6, rate: 0 }], u).at;
  return {
    x, y, length: FISH_LEN, facing: 1, beat: 0.08 * Math.sin(cycles(60, u)) * (1.6 - ramp(u, AT.snack - 0.4, AT.snack)), nibble: ramp(u, AT.snack - 0.3, AT.snack + 0.1),
    alpha: 1,
  };
}

export function fishAt(t: number): readonly Fish[] {
  const u = wrap(t);
  return [hookFish(u), snackFish(u)].filter((f): f is Fish => f !== null);
}

// ---------------------------------------------------------------- silt, bubbles, the sign

/** A puff of silt off the riverbed: when, how hard, where (world px). */
export interface Burst {
  readonly at: number;
  readonly power: number;
  readonly x: number;
  readonly y: number;
  readonly count: number;
  readonly seed: number;
}
export const BURSTS: readonly Burst[] = [
  { at: SNAP_T, power: 1, x: HERO.mouth.x, y: HERO.mouth.y + 110, count: 140, seed: 7 },
  { at: SNAP_T + 0.04, power: 0.6, x: HERO.mouth.x, y: HERO.floorY - 20, count: 80, seed: 13 },
];
export const SILT_LIFE = 1.8;
export function burstAge(b: Burst, t: number): number | null {
  const age = wrap(t) - b.at;
  return age >= 0 && age < SILT_LIFE ? age : null;
}

/** The burp: bubbles from the shut beak on "dinner…", s since it began (null when none). */
export const BURP_T = AT.dinner + 0.2;
export const burpAge = (t: number): number | null => {
  const age = wrap(t) - BURP_T;
  return age >= 0 && age < 2.2 ? age : null;
};

/** The "FREE WORM" sign stuck in the mud left of the turtle: how much shows. */
export const signAt = (t: number): number => {
  const u = wrap(t);
  return u >= RIVER_BACK ? 1 - ramp(u, AT.turns + 0.05, AT.turns + 0.4) : 0;
};
/** The sign's post, world px (its foot in the mud). */
export const SIGN_AT: Pt = { x: 30, y: HERO.floorY + 30 };

// ---------------------------------------------------------------- the studio (size)

/** The scale's needle, 0 empty .. 1 the 200 lb mark (with an overshoot); the readout and the man's surprise. */
export function needleAt(t: number): number {
  const u = wrap(t);
  if (u < AT.top) return 0;
  const s = u - AT.top;
  const rise = ramp(s, 0, 0.45);
  return rise * (1 + 0.12 * Math.exp(-s * 3.5) * Math.sin(s * 14));
}
export const poundsAt = (t: number): number => window01(wrap(t), AT.two - 0.05, RIVER_BACK + 0.05, 0.12);
export const kilosAt = (t: number): number => window01(wrap(t), AT.hundred - 0.05, RIVER_BACK + 0.05, 0.12);
export const amazedAt = (t: number): boolean => wrap(t) >= AT.pounds;
/** The turtle dropping onto the scale as the studio cuts in: px above the platform. */
export const dropAt = (t: number): number => {
  const u = wrap(t);
  return u < SIZE_CUT || u >= RIVER_BACK ? 0 : 120 * (1 - ramp(u, SIZE_CUT, SIZE_CUT + 0.12));
};

/** The white flash of the snap. */
export const flashAt = (t: number): number => 0.4 * window01(wrap(t), SNAP_T - 0.01, SNAP_T + 0.2, 0.05);
/** The snap's chalk burst, 0 .. 1 over its life (or < 0 when off). */
export const chompAt = (t: number): number => {
  const u = wrap(t) - SNAP_T;
  return u >= 0 && u < 0.35 ? u / 0.35 : -1;
};
