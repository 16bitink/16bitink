import { BOIL_FPS } from '../../../src/art/textures';
import { lerp, ramp, smooth } from '../short';
import { LOOP_S, WORDS } from './words';

export { LOOP_S };

/**
 * "This shrimp punched a HOLE in his aquarium!": Tyson, a green mantis shrimp
 * about 4 inches (10 cm) long at the Sea Life centre in Great Yarmouth,
 * England, who broke the glass of his tank in 1998 and was moved to a tougher
 * one. Told by a narrator (words.ts), every beat timed to the words.
 *
 *   0     hook: from outside the tank, his club is through the glass at us,
 *         cracks across the frame, water jetting out, his face furious behind
 *   3.0   name: he shadow-boxes under a boxing-gloves poster, "TYSON"
 *   5.4   size: laid along a ruler, 4 in and 10 cm
 *   8.7   punch: slow motion, the club swings at a shell; the speed tag; the
 *         water flashes into bubbles between them
 *  12.4   snail: its shell falls apart like a nut; 14.0 crab: a chip off its
 *         shell, and it scuttles off offended
 *  15.5   england: his tank in a seaside hall, 1998; pushing in as he turns
 *         his eyes on the glass; 19.4 BAM!
 *  20.0   tough: a steel tank with thick glass slides in; he is already
 *         squaring up to it, winds up, and throws the punch that lands on
 *         frame 1
 */

export const wrap = (t: number): number => ((t % LOOP_S) + LOOP_S) % LOOP_S;

/** The line boil steps at the game's 8 a second: 180 steps, 60 whole cycles a loop. */
export const BOIL_STEPS = LOOP_S * BOIL_FPS;
export const boilAt = (t: number): number => Math.floor(wrap(t) * BOIL_FPS + 1e-9) % BOIL_STEPS;

/** Whole cycles a loop, as a phase in radians: for wiggles that must be where they were at the seam. */
export const cycles = (n: number, t: number): number => (2 * Math.PI * n * t) / LOOP_S;

/** When a word of the voiceover begins. */
export function said(text: string): number {
  const w = WORDS.find((x) => x.text === text);
  if (!w) throw new Error(`"${text}" isn't in the voiceover`);
  return w.start;
}

export const AT = {
  hole: said('HOLE'), tyson: said('Tyson.'), course: said('course'), mantis: said('mantis'), four: said('four'), ten: said('ten'),
  kind: said('kind'), fast: said('fast,'), boils: said('BOILS'), bubbles: said('bubbles!'), snails: said('Snails?'), smashed: said('Smashed.'),
  crabs: said('Crabs?'), cracked: said('Cracked.'), england: said('England,'), year: said('1998…'), looked: said('looked'), glass: said('glass.'),
  bam: said('BAM!'), they: said('They'), tougher: said('tougher'), tank: said('tank,'), because: said('because'),
} as const;

export type Scene = 'hook' | 'name' | 'size' | 'punch' | 'snail' | 'crab' | 'england' | 'bam' | 'tough';

export const CUTS: readonly { readonly at: number; readonly scene: Scene }[] = [
  { at: 0, scene: 'hook' },
  { at: 3.0, scene: 'name' },
  { at: 5.4, scene: 'size' },
  { at: 8.72, scene: 'punch' },
  { at: 12.42, scene: 'snail' },
  { at: 14.03, scene: 'crab' },
  { at: 15.55, scene: 'england' },
  { at: 19.4, scene: 'bam' },
  { at: 20.0, scene: 'tough' },
];

/** The scene on screen at t, and the seconds since it began. */
export function sceneAt(t: number): { readonly scene: Scene; readonly age: number } {
  const u = wrap(t);
  const cut = [...CUTS].reverse().find((c) => u >= c.at - 1e-9) ?? CUTS[0]!;
  return { scene: cut.scene, age: Math.max(0, u - cut.at) };
}

export const cutOf = (scene: Scene): number => CUTS.find((c) => c.scene === scene)!.at;

/** 0 → 1 past `from` over `dur`, overshooting a little before it settles: things that pop in. */
export function pop(t: number, from: number, dur = 0.32): number {
  const u = (t - from) / dur;
  if (u <= 0) return 0;
  if (u >= 1) return 1;
  return 1 + 2.7 * (u - 1) ** 3 + 1.7 * (u - 1) ** 2;
}

// ---------------------------------------------------------------- the front view (hook, england, bam, tough)

/** The view through the tank's front glass: zoom about (540, 700) in glass space, which lands on (540 + x, y) on screen. */
export interface View {
  readonly z: number;
  readonly x: number;
  readonly y: number;
}

/** How close the camera is when a punch lands (the tank's frame is out of sight). */
export const CLOSE = 1.12;
const WIDE = { z: 0.62, y: 800 } as const;

export function viewAt(t: number): View {
  const u = wrap(t);
  const { scene, age } = sceneAt(u);
  // Knocked back by the punch.
  if (scene === 'hook') return { z: lerp(CLOSE, 1, 1 - (1 - Math.min(1, age / 0.7)) ** 3) + 0.05 * ramp(age, 1.0, 3.0), x: 0, y: 700 };
  if (scene === 'england') {
    const k = ramp(u, AT.year + 0.75, AT.glass + 0.2);
    return { z: lerp(WIDE.z + 0.02 * age, CLOSE + 0.06, k), x: 0, y: lerp(WIDE.y, 720, k) };
  }
  if (scene === 'bam') return { z: lerp(CLOSE + 0.08, 1.02, 1 - (1 - Math.min(1, age / 0.5)) ** 3), x: 0, y: 700 };
  const k = ramp(u, AT.tank + 0.05, LOOP_S - 0.12);
  const slide = 1 - Math.min(1, age / 0.42);
  return { z: lerp(0.66, CLOSE, k), x: 1150 * slide ** 3 + 26 * Math.sin(age * 16) * Math.exp(-age * 5), y: lerp(790, 700, k) };
}

/** Seconds since the club went through the glass (null while it is whole). */
export function smashAge(t: number): number | null {
  const { scene, age } = sceneAt(t);
  return scene === 'hook' || scene === 'bam' ? age : null;
}

/** His punch at us: -0.35 wound right back .. 0 in his guard .. 1 through the glass. */
export function punchAt(t: number): number {
  const u = wrap(t);
  const { scene, age } = sceneAt(u);
  if (scene === 'hook' || scene === 'bam') return 1 + 0.14 * Math.sin(Math.min(1, age / 0.22) * Math.PI) - 0.07 * ramp(age, 2.3, 2.7) + 0.012 * Math.sin(age * 40) * Math.exp(-age * 3);
  const land = scene === 'england' ? AT.bam - 0.01 : LOOP_S;
  const wind = -0.35 * ramp(u, land - 0.75, land - 0.24);
  return u < land - 0.14 ? wind : lerp(-0.35, 0.8, Math.min(1, (u - (land - 0.14)) / 0.14) ** 1.6);
}

/** Where his eyes point, -1..1 (he rolls each one on its own, until the glass has his whole attention). */
export function gazeAt(t: number): { readonly l: { x: number; y: number }; readonly r: { x: number; y: number }; readonly angry: number } {
  const u = wrap(t);
  const { scene, age } = sceneAt(u);
  if (scene === 'england') {
    const k = ramp(u, AT.looked - 0.05, AT.looked + 0.22);
    const roll = (n: number, p: number): { x: number; y: number } => ({ x: lerp(0.75 * Math.sin(age * n + p), 0, k), y: lerp(0.5 * Math.cos(age * n * 0.8 + p), 0.1, k) });
    return { l: roll(1.9, 2.2), r: roll(2.4, 0.3), angry: lerp(0.15, 1, ramp(u, AT.glass - 0.1, AT.glass + 0.2)) };
  }
  if (scene === 'tough') {
    const k = ramp(u, AT.they + 0.75, AT.they + 1.0);
    const look = { x: lerp(-0.8, 0, k), y: lerp(-0.3, 0.1, k) };
    const other = { x: lerp(0.8, 0, k), y: lerp(0.3, 0.1, k) };
    return { l: look, r: other, angry: lerp(0.2, 1, ramp(u, AT.tougher + 0.2, AT.tank + 0.2)) };
  }
  // Furious; then, on the chuckle, a satisfied look at his own fist.
  const fist = scene === 'hook' ? ramp(age, 2.35, 2.55) : 0;
  return { l: { x: 0.35 * fist, y: lerp(0.1, 0.7, fist) }, r: { x: -0.35 * fist, y: lerp(0.1, 0.7, fist) }, angry: lerp(1, 0.45, fist) };
}

// ---------------------------------------------------------------- the side view (name, size, punch, snail, crab)

/** One claw's swing: 0 folded under him .. 1 struck out in front. Slow motion in the punch scene. */
export function strikeAt(t: number): number {
  const u = wrap(t);
  const { scene } = sceneAt(u);
  const jab = (at: number): number => (u < at ? 0 : u < at + 0.07 ? (u - at) / 0.07 : 1 - smooth((u - at - 0.16) / 0.35));
  if (scene === 'name') return Math.max(jab(3.2), jab(AT.tyson + 0.05), jab(AT.course + 0.05));
  if (scene === 'punch') return u < AT.fast - 0.1 ? 0 : Math.min(1, ((u - AT.fast + 0.1) / (AT.boils - AT.fast + 0.1)) ** 1.25);
  if (scene === 'snail') return jab(AT.smashed - 0.02);
  if (scene === 'crab') return jab(AT.cracked - 0.02);
  return 0;
}

/** The far claw's jabs, between the near one's. */
export function farStrikeAt(t: number): number {
  const u = wrap(t);
  if (sceneAt(u).scene !== 'name') return 0;
  const jab = (at: number): number => (u < at ? 0 : u < at + 0.07 ? (u - at) / 0.07 : 1 - smooth((u - at - 0.14) / 0.3));
  return Math.max(jab(3.42), jab(AT.tyson + 0.28), jab(AT.course + 0.28));
}

/** Seconds since the snail's shell broke / the crab was hit (negative before). */
export const smashedAge = (t: number): number => wrap(t) - (AT.smashed + 0.05);
export const crackedAge = (t: number): number => wrap(t) - (AT.cracked + 0.05);

/** The bubbles between club and shell: 0 none .. 1 a full boil, and the flash as they collapse. */
export function boilingAt(t: number): { readonly grow: number; readonly flash: number } {
  const u = wrap(t);
  if (sceneAt(u).scene !== 'punch') return { grow: 0, flash: 0 };
  const s = u - (AT.boils + 0.02);
  return { grow: s < 0 ? 0 : 1 - Math.exp(-s * 3.4), flash: s < 0 ? 0 : Math.exp(-s * 5) + 0.7 * Math.exp(-(((s - 0.74) / 0.07) ** 2)) };
}

// ---------------------------------------------------------------- the whole frame

/** White flashes on the big moments (0..1). None on frame 1: it must read at once. */
export function flashAt(t: number): number {
  const u = wrap(t);
  return [{ at: AT.bam - 0.01, a: 0.85 }, { at: AT.smashed + 0.04, a: 0.35 }, { at: AT.cracked + 0.04, a: 0.35 }].reduce((m, f) => {
    const s = u - f.at;
    return s < 0 || s > 0.2 ? m : Math.max(m, f.a * (1 - s / 0.2) ** 2);
  }, 0);
}

const JOLTS = [
  { at: 0, amp: 26 }, { at: AT.tyson + 0.05, amp: 8 }, { at: AT.course + 0.05, amp: 9 }, { at: AT.boils, amp: 12 }, { at: AT.smashed + 0.04, amp: 20 },
  { at: AT.cracked + 0.04, amp: 20 }, { at: AT.cracked + 0.26, amp: 9 }, { at: AT.bam, amp: 34 }, { at: AT.they + 0.3, amp: 10 },
] as const;

/** Jolts of the picture, px. */
export function shakeAt(t: number): { readonly x: number; readonly y: number } {
  const u = wrap(t);
  return JOLTS.reduce((acc, j) => {
    const s = u - j.at;
    if (s < 0 || s > 0.4) return acc;
    const amp = j.amp * (1 - s / 0.4) ** 2;
    return { x: acc.x + amp * Math.sin(s * 110), y: acc.y + amp * 0.7 * Math.sin(s * 143) };
  }, { x: 0, y: 0 });
}
