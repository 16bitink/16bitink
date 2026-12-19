import { clamp01, lerp, ramp, smooth } from '../short';
import { LOOP_S } from './words';

/**
 * The choreography of "This tiny fish built THAT!": every beat as a pure
 * function of time. One world, the sand circle seen from above, 2000 units
 * across (6 ft / 2 m), centred on (0, 0); a camera moves through it, and the
 * floor shot (the fish seen from the side) is its own little stage.
 */
export { LOOP_S };

export const wrap = (t: number): number => ((t % LOOP_S) + LOOP_S) % LOOP_S;

/** The circle's radius and the fish's length, world units (the fish is drawn a little over life size so it still reads as a fish). */
export const RADIUS = 1000;
export const FISH_LEN = 200;
/** The screen point the camera centres on: clear of the top 270 px and the bottom buttons. */
export const FOCUS = { x: 540, y: 735 } as const;
/** The whole circle in frame, and the loop's first and last frame. */
export const OVERVIEW = 0.46;

/** Where each shot starts: all in the pauses between two words. */
export const CUTS = { fish: 2.35, build: 5.51, tired: 10.42, floor: 11.36, love: 14.08, nest: 16.55, date: 19.39 } as const;

/** When the words that move the picture are said (start of the word, in voice.mp3). */
export const AT = {
  pufferfish: 2.556, five: 3.44, twelve: 4.48, spends: 5.537, week: 6.239, circle: 6.976, six: 7.965, two: 9.701, meters: 9.922, swimming: 11.37,
  fins: 12.501, female: 15.028, scientists: 15.691, likes: 16.928, eggs: 18.144, middle: 18.917, date: 21.17, remember: 21.738,
} as const;

export type Shot = 'hook' | 'fish' | 'build' | 'measure' | 'tired' | 'floor' | 'love' | 'nest' | 'eggs' | 'date';

export function shotAt(t: number): Shot {
  const u = wrap(t);
  if (u < CUTS.fish) return 'hook';
  if (u < CUTS.build) return 'fish';
  if (u < BUILD.done) return 'build';
  if (u < CUTS.tired) return 'measure';
  if (u < CUTS.floor) return 'tired';
  if (u < CUTS.love) return 'floor';
  if (u < CUTS.nest) return 'love';
  if (u < AT.eggs - 0.3) return 'nest';
  if (u < CUTS.date) return 'eggs';
  return 'date';
}

/** The week of building: the dust cloud that hides the cut, the fish's time-lapse, the circle done. */
export const BUILD = { dust: 5.45, from: 5.75, to: 7.6, done: 7.96 } as const;
const DAYS = 7;

/** Where the camera is as the pair meet. */
const LOVE_CAM = { x: 140, y: -50, z: 1 } as const;

const geo = (a: number, b: number, u: number): number => Math.exp(lerp(Math.log(a), Math.log(b), u));

export interface Camera {
  readonly x: number;
  readonly y: number;
  readonly z: number;
}

/** Fraction of the circle built (0 .. 1) at time t: swept clockwise, the fish at its front. */
export function builtAt(t: number): number {
  const u = wrap(t);
  if (u < CUTS.build) return 1;
  return ramp(u, BUILD.from, BUILD.to);
}

export interface FishNow {
  readonly x: number;
  readonly y: number;
  readonly heading: number;
  /** 0 .. 1: how hard the tail beats. */
  readonly effort: number;
  /** Droop (radians, nose down) when worn out. */
  readonly droop: number;
}

const ORBIT_R = 0.62 * RADIUS;

/** Where the builder swims while it draws the circle (world units). */
function orbitAt(u: number): { x: number; y: number } {
  const p = builtAt(u);
  const r = ORBIT_R * ramp(p, 0, 0.1);
  const a = -Math.PI / 2 + p * Math.PI * 2;
  return { x: r * Math.cos(a), y: r * Math.sin(a) };
}

/** The male's place in the world. */
function maleAt(u: number): { x: number; y: number } {
  if (u >= CUTS.build && u < BUILD.to + 0.02) return orbitAt(u);
  if (u >= BUILD.to + 0.02 && u < BUILD.done + 0.5) {
    const from = orbitAt(BUILD.to);
    const e = smooth((u - BUILD.to - 0.02) / (BUILD.done + 0.5 - BUILD.to - 0.02));
    return { x: lerp(from.x, 0, e), y: lerp(from.y, 0, e) };
  }
  const bob = 6 * Math.sin((2 * Math.PI * 3 * u) / LOOP_S);
  // Steps aside as she comes to the middle, back by the time the eggs are laid.
  const aside = ramp(u, CUTS.nest + 0.2, CUTS.nest + 0.9) - ramp(u, AT.middle + 0.2, CUTS.date);
  return { x: -200 * aside, y: bob + 150 * aside };
}

export function fishAt(t: number): FishNow {
  const u = wrap(t);
  const p = maleAt(u);
  let heading = 0;
  if (u >= CUTS.build && u < BUILD.done + 0.5) {
    const q = maleAt(u + 0.03);
    const o = maleAt(u - 0.03);
    heading = Math.hypot(q.x - o.x, q.y - o.y) > 0.5 ? Math.atan2(q.y - o.y, q.x - o.x) : 0;
  }
  const shot = shotAt(u);
  const busy = shot === 'build' ? 1 : shot === 'floor' ? 0.9 : shot === 'tired' ? 0.1 : 0.25;
  const droop = shot === 'tired' ? 0.45 * smooth((u - CUTS.tired) / 0.2) : 0;
  return { x: p.x, y: p.y, heading, effort: busy, droop };
}

/** The camera over the circle at time t (the floor shot has none). */
export function camAt(t: number): Camera {
  const u = wrap(t);
  const fish = maleAt(u);
  if (u < CUTS.fish) return { x: 0, y: 0, z: OVERVIEW + 0.012 * smooth(u / CUTS.fish) };
  if (u < CUTS.build) {
    const e = smooth((u - CUTS.fish) / 0.95);
    return { x: 0, y: 0, z: u < 3.3 ? geo(OVERVIEW + 0.012, 2.8, e) : 2.8 + 0.3 * smooth((u - 3.3) / 2.2) };
  }
  if (u < BUILD.done) {
    const e = smooth((u - BUILD.from - 0.05) / (BUILD.to - BUILD.from + 0.1));
    const follow = 1 - e;
    return { x: fish.x * follow, y: fish.y * follow, z: geo(2.3, OVERVIEW, e) };
  }
  if (u < CUTS.tired) return { x: 0, y: 0, z: OVERVIEW + 0.012 * smooth((u - BUILD.done) / 2.4) };
  if (u < CUTS.floor) return { x: 0, y: 0, z: 2.4 };
  if (u < CUTS.nest) {
    // Moves in on the pair, between the two of them.
    const e = smooth((u - CUTS.love) / 2.2);
    return { x: lerp(0, LOVE_CAM.x, e), y: lerp(0, LOVE_CAM.y, e), z: geo(OVERVIEW, LOVE_CAM.z, e) };
  }
  if (u < CUTS.date) {
    const e = smooth((u - CUTS.nest) / 1.5);
    return { x: lerp(LOVE_CAM.x, 0, e), y: lerp(LOVE_CAM.y, -40, e), z: geo(LOVE_CAM.z, 1.7, e) };
  }
  const out = smooth((u - AT.remember - 0.05) / 0.66);
  return { x: 0, y: 0, z: geo(3, OVERVIEW, out) };
}

export interface Pt {
  readonly x: number;
  readonly y: number;
}

/** A world point on the screen under the camera. */
export const toScreen = (cam: Camera, x: number, y: number): Pt => ({ x: FOCUS.x + cam.z * (x - cam.x), y: FOCUS.y + cam.z * (y - cam.y) });

/** Which of the week's seven days it is while the circle is drawn (1 .. 7), and how far through that day (0 .. 1). */
export function dayAt(u: number, from: number, to: number, first = 1, last = DAYS): { readonly day: number; readonly phase: number } {
  const f = clamp01((u - from) / (to - from)) * (last - first + 1);
  const n = Math.min(last - first, Math.floor(f));
  return { day: first + n, phase: Math.min(1, f - n) };
}

/** The day counter (shown in the build and floor shots): the day, the sun or the moon, and how dark the night is. */
export function clockAt(t: number): { readonly day: number; readonly night: number; readonly show: number } | null {
  const u = wrap(t);
  if (u >= BUILD.dust && u < BUILD.done) {
    const d = dayAt(u, BUILD.from, BUILD.to);
    return { day: d.day, night: nightOf(d.phase), show: ramp(u, BUILD.from - 0.15, BUILD.from + 0.1) * (1 - ramp(u, BUILD.to + 0.1, BUILD.done)) };
  }
  if (u >= CUTS.floor && u < CUTS.love) {
    const d = dayAt(u, CUTS.floor + 0.1, CUTS.love - 0.1, 3, 8);
    return { day: d.day, night: nightOf(d.phase), show: 1 };
  }
  return null;
}

/** The night, soft at dusk and dawn: dark for the second half of each day. */
const nightOf = (phase: number): number => ramp(phase, 0.4, 0.55) * (1 - ramp(phase, 0.9, 1));

/** The measure across the circle: how far its line has been drawn, and its two labels. */
export function measureAt(t: number): { readonly line: number; readonly feet: number; readonly metres: number } {
  const u = wrap(t);
  if (u < AT.six - 0.1 || u >= CUTS.tired + 0.25) return { line: 0, feet: 0, metres: 0 };
  const fade = 1 - ramp(u, CUTS.tired - 0.05, CUTS.tired + 0.25);
  return { line: ramp(u, AT.six - 0.1, AT.six + 0.5) * fade, feet: ramp(u, AT.six + 0.2, AT.six + 0.45) * fade, metres: ramp(u, AT.two, AT.two + 0.22) * fade };
}

/** The fish's size labels in the close-up (5 in, 12 cm) and the bracket over its length. */
export function sizeAt(t: number): { readonly bracket: number; readonly inches: number; readonly cm: number } {
  const u = wrap(t);
  if (u < AT.pufferfish || u >= CUTS.build) return { bracket: 0, inches: 0, cm: 0 };
  const fade = 1 - ramp(u, CUTS.build - 0.15, CUTS.build);
  return { bracket: ramp(u, AT.five - 0.25, AT.five + 0.3) * fade, inches: ramp(u, AT.five + 0.1, AT.five + 0.35) * fade, cm: ramp(u, AT.twelve + 0.12, AT.twelve + 0.38) * fade };
}

/** The dust cloud that covers the cut from the close-up to the bare sand, 0 .. 1 and gone. */
export function dustAt(t: number): number {
  const u = wrap(t);
  return u < BUILD.dust || u > BUILD.from + 0.4 ? 0 : Math.sin(Math.PI * clamp01((u - BUILD.dust) / (BUILD.from + 0.4 - BUILD.dust)));
}

/** The female: her place in the world while she visits (null when she is not there). */
export function femaleAt(t: number): { readonly x: number; readonly y: number; readonly heading: number; readonly mirrored: boolean } | null {
  const u = wrap(t);
  if (u < CUTS.love || u >= CUTS.date) return null;
  const arrive = smooth((u - CUTS.love - 0.1) / 1.5);
  // Comes in over the rim from the right, hovers, then glides to the middle on "likes it".
  const hoverX = lerp(1250, 330, arrive);
  const hoverY = lerp(-420, -130, arrive) + 14 * Math.sin(u * 5);
  const toMiddle = smooth((u - AT.likes) / 1.2);
  const x = lerp(hoverX, 0, toMiddle);
  const y = lerp(hoverY, -170, toMiddle);
  return { x, y, heading: 0, mirrored: toMiddle < 0.6 };
}

/** The eggs laid in the middle: each pops in at its own moment, 0 .. 1 (a little over 1 on the way, for the pop). */
export const EGGS = 11;
export function eggAt(t: number, i: number): number {
  const u = wrap(t);
  if (u >= CUTS.date) return 0;
  const from = AT.eggs + 0.08 * i;
  const e = clamp01((u - from) / 0.28);
  // Ease out with a little overshoot: a pop.
  return e <= 0 ? 0 : 1 + 2.7 * (e - 1) ** 3 + 1.7 * (e - 1) ** 2;
}

/** Where egg i lies (world units), in a spiral round the middle. */
export function eggSpot(i: number): Pt {
  const a = i * 2.4 + 0.5;
  const r = 38 * Math.sqrt(i + 0.6);
  return { x: r * Math.cos(a), y: r * Math.sin(a) };
}

/** Hearts rising from the visit (and the date): their age 0 .. 1, or 0 when not shown. */
export function heartAt(t: number, i: number): number {
  const u = wrap(t);
  const from = u >= CUTS.date ? CUTS.date + 0.2 : CUTS.love + 0.8;
  const to = u >= CUTS.date ? AT.date : CUTS.nest + 1.2;
  if (u < from || u > to) return 0;
  const age = (((u - from) * 0.55 + i * 0.37) % 1 + 1) % 1;
  return age < 0.02 ? 0 : age;
}

/** The magnifying glass of the scientists, sliding over the circle on "scientists think": 0 .. 1. */
export function lensAt(t: number): number {
  const u = wrap(t);
  return ramp(u, AT.scientists - 0.15, AT.scientists + 0.25) * (1 - ramp(u, CUTS.nest - 0.3, CUTS.nest));
}

/** The date outfit: the bow tie and the rose are on from the cut to just before "remember", gone in a poof. */
export function dateOutfitAt(t: number): number {
  const u = wrap(t);
  if (u < CUTS.date) return 0;
  return u < POOF_AT ? ramp(u, CUTS.date, CUTS.date + 0.18) : 0;
}

/** The poof that takes the bow tie away as the camera pulls back: 0 .. 1 over its life. */
export const POOF_AT = 21.95;
export function poofAt(t: number): number {
  const u = wrap(t);
  return u < POOF_AT || u > POOF_AT + 0.5 ? 0 : (u - POOF_AT) / 0.5;
}

/** Tired shot: three sweat drops flying off, each at its own moment (age 0 .. 1, or 0). */
export function sweatAt(t: number, i: number): number {
  const u = wrap(t);
  const age = (u - CUTS.tired - 0.12 - 0.2 * i) / 0.6;
  return age <= 0 || age >= 1 ? 0 : age;
}

/** The mood tint over the frame, a new one every sentence. `a` is its strength, `vignette` the dark corners. */
export interface Mood {
  readonly r: number;
  readonly g: number;
  readonly b: number;
  readonly a: number;
  readonly vignette: number;
}

const MOODS: Readonly<Record<Shot, Mood>> = {
  hook: { r: 255, g: 214, b: 120, a: 0.1, vignette: 0.35 },
  fish: { r: 120, g: 190, b: 230, a: 0.06, vignette: 0.28 },
  build: { r: 255, g: 230, b: 150, a: 0.04, vignette: 0.3 },
  measure: { r: 140, g: 220, b: 200, a: 0.08, vignette: 0.25 },
  tired: { r: 210, g: 225, b: 120, a: 0.16, vignette: 0.45 },
  floor: { r: 80, g: 160, b: 220, a: 0.14, vignette: 0.32 },
  love: { r: 255, g: 110, b: 170, a: 0.2, vignette: 0.42 },
  nest: { r: 255, g: 160, b: 130, a: 0.17, vignette: 0.38 },
  eggs: { r: 255, g: 215, b: 140, a: 0.2, vignette: 0.4 },
  date: { r: 180, g: 140, b: 235, a: 0.16, vignette: 0.42 },
};

export function moodAt(t: number): Mood {
  const u = wrap(t);
  const shot = shotAt(u);
  const m = MOODS[shot];
  // The last second settles back into frame 1's mood so the loop has no seam.
  const back = ramp(u, AT.remember + 0.1, LOOP_S);
  const h = MOODS.hook;
  return {
    r: lerp(m.r, h.r, back), g: lerp(m.g, h.g, back), b: lerp(m.b, h.b, back), a: lerp(m.a, h.a, back), vignette: lerp(m.vignette, h.vignette, back),
  };
}

/** The line-boil frame at time t (the game's 8 fps, 3 drawings). */
export const boilAt = (t: number): number => Math.floor(wrap(t) * 8 + 1e-6);

/** The tail beat (radians): a whole number of beats a loop, so it matches at the seam. */
export const beatAt = (t: number): number => (2 * Math.PI * 36 * wrap(t)) / LOOP_S;
