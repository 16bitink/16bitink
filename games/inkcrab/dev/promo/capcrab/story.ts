import { lerp, ramp, smooth, window01 } from '../short';
import { inVoice, WORDS, type Word } from './words';

/**
 * #168 "This hermit crab lives in a bottle cap", narrated: every beat a pure
 * function of time, timed from the voice's words (words.ts). From Jagiello,
 * Dylewski & Szulkin 2024 (Science of the Total Environment): searching
 * social-media and iNaturalist pictures, they found 386 hermit crabs using
 * artificial shells, about 85% of them plastic, the rest metal and glass.
 * Only the script's claims are shown: no other numbers, nothing about crabs
 * dying or preferring plastic.
 *
 * Frame 1 is the game's own hermit crab striding along a sunny beach in a
 * bright blue bottle cap, big. Then: scientists at a laptop map with beach
 * photos flicking past; a beach filling with tiny crabs in caps, cans and
 * jars; a grey close-up of the cap on "plastic"; a cap, a can and a jar;
 * the crab settling into its cap on a doormat; and a shell walking on the
 * beach, which the camera follows ahead to the cap crab, back at frame 1.
 * Every view change is a hard cut on one frame (two crab drawings never
 * cross-fade).
 */
export const LOOP_S = 21;

/** When a word of the voiceover begins in the loop (`nth` for a word said more than once). */
export function said(text: string, nth = 1): number {
  const w = WORDS.filter((x) => x.text === text)[nth - 1];
  if (!w) throw new Error(`The script has no "${text}" (${nth})`);
  return inVoice(w.start);
}

export const AT = {
  cap: said('CAP!'),
  lab: said('In'),
  scientists: said('scientists'),
  photos: said('searched'),
  world: said('world…'),
  all: said('all'),
  crowd: said('and') - 0.07,
  found: said('found'),
  n400: said('400'),
  crabs: said('crabs'),
  trash: said('trash.'),
  grey: said('Most') - 0.16,
  plastic: said('plastic.'),
  trio: said('Caps,') - 0.17,
  caps: said('Caps,'),
  cans: said('cans,'),
  glass: said('bits'),
  home: said('Home') - 0.15,
  sweet: said('sweet'),
  end: said('So') - 0.1,
  shell: said('shell'),
  look: said('look'),
  because: said('because'),
} as const;

export type ShotId = 'walk' | 'lab' | 'crowd' | 'grey' | 'trio' | 'home';

const CUTS: readonly (readonly [number, ShotId])[] = [
  [0, 'walk'], [AT.lab, 'lab'], [AT.crowd, 'crowd'], [AT.grey, 'grey'], [AT.trio, 'trio'], [AT.home, 'home'], [AT.end, 'walk'],
];

/** Which view is on screen: hard cuts, one drawing per frame. */
export function shotAt(time: number): ShotId {
  const t = ((time % LOOP_S) + LOOP_S) % LOOP_S;
  return [...CUTS].reverse().find(([at]) => t >= at)![1];
}

// ---------------------------------------------------------------- crabs

export type HomeId = 'cap' | 'cap1' | 'cap2' | 'cap3' | 'cap4' | 'cap5' | 'can' | 'jar' | 'whelk';

/** A crab in its home: its ground point (the game's FOOT) on screen, size, which way it faces. */
export interface CrabPlace {
  readonly x: number;
  readonly y: number;
  /** Screen px per game unit (the game's crab in a whelk is ~180 units long). */
  readonly k: number;
  readonly facing: 1 | -1;
  readonly home: HomeId;
  /** 0 out .. 1 pulled back into the opening. */
  readonly tuck?: number;
  /** Rocked, radians. */
  readonly rot?: number;
  /** A fixed leg pose instead of the boil frame's. */
  readonly legs?: number;
  readonly alpha?: number;
}

// ---------------------------------------------------------------- walking (frame 1 and the end)

/** The game's crab walks this fast at this size (its legs cycle 8/3 times a second). */
export const WALK_K = 5.3;
export const WALK_V = 110;
export const WALK_GROUND = 1190;
/** Where the cap crab's ground point sits on screen once the camera has it. */
export const WALK_FOOT_X = 350;
/** How far behind the cap crab the whelk crab walks. */
export const WHELK_GAP = 1150;
const PAN = { from: said('look') - 0.05, to: said('because') + 0.33 } as const;
const STEP_HZ = 8 / 3;

/** Loop time on the walk's own clock: the end leads straight into frame 1 (negative before the loop point). */
const walkClock = (t: number): number => (t >= AT.end ? t - LOOP_S : t);

export interface Walk {
  /** World x at the screen's middle. */
  readonly camX: number;
  readonly cap: CrabPlace;
  readonly whelk: CrabPlace;
  /** 0..1, the surf's reach. */
  readonly wash: number;
}

/** Surf reach: three slow washes a loop. */
export const washAt = (t: number): number => 0.5 + 0.5 * Math.sin((t / LOOP_S) * Math.PI * 2 * 3);

export function walkAt(t: number): Walk {
  const c = walkClock(t);
  const capX = WALK_V * c;
  // "look again": the camera leaves the whelk and catches up with the crab ahead.
  const behind = t >= AT.end ? WHELK_GAP * (1 - smooth((t - PAN.from) / (PAN.to - PAN.from))) : 0;
  const camX = capX + (540 - WALK_FOOT_X) - behind;
  const toScreen = (x: number): number => x - camX + 540;
  const bob = 3 * Math.sin(c * STEP_HZ * Math.PI * 2);
  const at = (x: number, home: HomeId, phase: number): CrabPlace => ({
    x: toScreen(x), y: WALK_GROUND + bob * (phase ? -1 : 1), k: WALK_K, facing: 1, home, rot: 0.015 * Math.sin(c * STEP_HZ * Math.PI * 2 + phase),
  });
  return { camX, cap: at(capX, 'cap', 0), whelk: at(capX - WHELK_GAP, 'whelk', 1), wash: washAt(t) };
}

// ---------------------------------------------------------------- the lab

/** The scientists' picture (art/lab.png, 1280×720): the part shown and where it goes on screen. */
export const LAB = { sx: 180, sy: 120, sw: 920, sh: 600, x: 0, y: 640, w: 1080, h: (600 * 1080) / 920 } as const;
export const labToScreen = (rx: number, ry: number): { x: number; y: number } => ({ x: LAB.x + ((rx - LAB.sx) * LAB.w) / LAB.sw, y: LAB.y + ((ry - LAB.sy) * LAB.h) / LAB.sh });

/** The pins on the laptop's map, in the picture's px. */
export const MAP_PINS: readonly (readonly [number, number])[] = [
  [545, 397], [552, 421], [590, 436], [612, 470], [588, 503], [649, 400], [745, 414], [733, 452], [768, 494],
];

/** The polaroids on the wall: two rows of four. */
export const PHOTO = { w: 210, h: 232, cols: [150, 400, 650, 905], rows: [396, 636] } as const;
export const PHOTO_COUNT = 12;
const FLICK_S = 0.26;

export interface PhotoSlot {
  readonly cx: number;
  readonly top: number;
  /** Which photo it shows. */
  readonly photo: number;
  /** 0..1 how wide it is (it flips edge-on to change). */
  readonly open: number;
  readonly tilt: number;
}

/** The wall of photos: still while the scientists are named, flicking from "searched". */
export function photosAt(t: number): readonly PhotoSlot[] {
  return PHOTO.rows.flatMap((top, r) => PHOTO.cols.map((cx, c) => {
    const slot = r * PHOTO.cols.length + c;
    const tilt = 0.05 * Math.sin(slot * 2.3 + 1);
    const u = (t - AT.photos + slot * 0.045) / FLICK_S;
    if (u < 0) return { cx, top, photo: slot % PHOTO_COUNT, open: 1, tilt };
    const flips = Math.floor(u);
    const frac = u - flips;
    return { cx, top, photo: (slot + 5 * (flips + 1)) % PHOTO_COUNT, open: Math.min(1, frac / 0.3), tilt };
  }));
}

/** Rings pulsing out of the map's pins, one after another from "all over the world". */
export const pinPulse = (t: number, i: number): number => {
  const u = (t - AT.all - i * 0.09) / 0.7;
  return u < 0 ? -1 : u % 1;
};

// ---------------------------------------------------------------- the crowd ("nearly 400")

export interface CrowdCrab {
  readonly x: number;
  readonly y: number;
  readonly k: number;
  readonly facing: 1 | -1;
  readonly home: HomeId;
  readonly appear: number;
}

/** A small seeded generator, so the crowd is the same every frame. */
function seeded(seed: number): () => number {
  let s = seed >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 2 ** 32;
  };
}

const CROWD_HOMES: readonly HomeId[] = ['cap', 'cap1', 'cap2', 'cap3', 'cap4', 'cap5', 'cap', 'cap1', 'cap2', 'cap4', 'can', 'jar'];

/** Tiny crabs in caps, cans and jars, in rows down the beach, near ones bigger; they pop up from "found" to "trash". */
export const CROWD: readonly CrowdCrab[] = (() => {
  const rnd = seeded(400);
  const out: CrowdCrab[] = [];
  // Rows down the beach, leaving the credit's band (y ~1250–1320) clear.
  const ROW_Y = [800, 868, 942, 1022, 1108, 1200, 1390, 1490] as const;
  for (let r = 0; r < ROW_Y.length; r++) {
    const y = ROW_Y[r]!;
    const k = 0.32 + 0.07 * r + 0.004 * r * r;
    const n = 7 - Math.floor(r / 3);
    for (let i = 0; i < n; i++) {
      const x = ((i + 0.5 + (rnd() - 0.5) * 0.6) / n) * 1080 + (r % 2 ? 40 : -40);
      out.push({
        x, y: y + (rnd() - 0.5) * 18, k, facing: rnd() < 0.5 ? 1 : -1, home: CROWD_HOMES[Math.floor(rnd() * CROWD_HOMES.length)]!,
        appear: lerp(AT.found - 0.1, AT.trash - 0.2, rnd()),
      });
    }
  }
  return out.sort((a, b) => a.y - b.y);
})();

/** A crowd crab at time t (null before it pops up): popping in with a little overshoot, then strolling. */
export function crowdCrabAt(c: CrowdCrab, t: number): CrabPlace | null {
  const u = (t - c.appear) / 0.25;
  if (u < 0) return null;
  const pop = u >= 1 ? 1 : 1 + 0.25 * Math.sin(u * Math.PI) - (1 - u) * (1 - u) * 0.6;
  return { x: c.x + c.facing * 30 * c.k * (t - c.appear), y: c.y, k: c.k * pop, facing: c.facing, home: c.home };
}

export const crowdZoom = (t: number): number => 1 + 0.06 * ramp(t, AT.crowd, AT.grey);

// ---------------------------------------------------------------- "Most of it… plastic." (grey)

export const GREY_CRAB: CrabPlace = { x: 560, y: 1212, k: 7.4, facing: 1, home: 'cap', tuck: 0.3 };
/** How grey the light is: overcast from the cut, greyer on "plastic". */
export const greyAt = (t: number): number => (shotAt(t) === 'grey' ? 0.55 + 0.35 * ramp(t, AT.plastic - 0.1, AT.plastic + 0.4) : 0);
export const greyZoom = (t: number): number => 1 + 0.07 * ramp(t, AT.grey, AT.trio);

// ---------------------------------------------------------------- "Caps, cans, bits of glass."

/** The three homes, each popping in on its word. */
export const TRIO: readonly (CrabPlace & { readonly at: number })[] = [
  { x: 330, y: 880, k: 1.9, facing: 1, home: 'cap', at: AT.caps },
  { x: 800, y: 1050, k: 1.8, facing: -1, home: 'can', at: AT.cans },
  { x: 430, y: 1225, k: 1.9, facing: 1, home: 'jar', at: AT.glass },
];

export function trioAt(t: number): readonly CrabPlace[] {
  return TRIO.flatMap((c) => {
    const u = (t - c.at + 0.08) / 0.3;
    if (u < 0) return [];
    const pop = u >= 1 ? 1 : 0.4 + 0.6 * u + 0.25 * Math.sin(u * Math.PI);
    return [{ ...c, k: c.k * pop, y: c.y }];
  });
}

// ---------------------------------------------------------------- "Home sweet home."

export const HOME_FOOT = { x: 330, y: 1190 } as const;
/** The doormat in front of the opening, screen px. */
export const MAT = { x: 330, y: 1186, w: 600, h: 70 } as const;

/** The crab steps onto its mat, shuffles back into the cap (it rocks), and settles with its head out. */
export function homeCrab(t: number): CrabPlace {
  const x = lerp(HOME_FOOT.x - 90, HOME_FOOT.x, ramp(t, AT.home, AT.home + 0.4));
  const tuck = 0.3 * window01(t, AT.home + 0.38, AT.sweet + 0.5, 0.18);
  const rot = 0.06 * Math.sin((t - AT.home) * 22) * window01(t, AT.home + 0.38, AT.sweet + 0.35, 0.1);
  return { x, y: HOME_FOOT.y, k: WALK_K, facing: 1, home: 'cap', tuck, rot };
}

// ---------------------------------------------------------------- captions

export interface SpokenRow {
  readonly words: readonly string[];
  readonly current: number;
  readonly y: number;
  readonly size: number;
  readonly unsaid: number;
}

const LINE_WORDS = [4, 4, 2, 2, 2, 5, 4, 2, 4, 3, 1, 2, 3, 3, 4, 3, 3, 2, 1] as const;
const HOOK_LINES = 2;
export const HOOK_ROWS = [{ y: 392, size: 116 }, { y: 520, size: 116 }] as const;
/** In the sky over the beach; on the wall over the lab's photos. */
export const ROW_SKY = { y: 430, size: 118 } as const;
export const ROW_WALL = { y: 362, size: 104 } as const;

export const LINES: readonly (readonly Word[])[] = LINE_WORDS.reduce<{ at: number; lines: (readonly Word[])[] }>(
  (acc, n) => ({ at: acc.at + n, lines: [...acc.lines, WORDS.slice(acc.at, acc.at + n)] }),
  { at: 0, lines: [] },
).lines;

const startOf = (line: readonly Word[]): number => inVoice(line[0]!.start);
const currentIn = (line: readonly Word[], t: number): number => line.reduce((c, w, i) => (t >= inVoice(w.start) ? i : c), -1);
const texts = (line: readonly Word[]): readonly string[] => line.map((w) => w.text);

export function spokenAt(time: number): readonly SpokenRow[] {
  const t = ((time % LOOP_S) + LOOP_S) % LOOP_S;
  if (t < startOf(LINES[HOOK_LINES]!)) {
    const second = currentIn(LINES[1]!, t) >= 0;
    return LINES.slice(0, HOOK_LINES).map((line, i) => ({
      words: texts(line), current: i === 0 ? (second ? line.length : Math.max(0, currentIn(line, t))) : currentIn(line, t), unsaid: 1, ...HOOK_ROWS[i]!,
    }));
  }
  const line = [...LINES].reverse().find((l) => t >= startOf(l))!;
  const row = shotAt(t) === 'lab' ? ROW_WALL : ROW_SKY;
  return [{ words: texts(line), current: currentIn(line, t), unsaid: 0.55, ...row }];
}
