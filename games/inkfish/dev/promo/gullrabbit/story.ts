import { BOIL_FPS } from '../../../src/art/textures';
import { clamp01, lerp, ramp, window01 } from '../short';
import { billTipAt, type GullHead, type GullPose } from './art/gull';
import type { RabbitPose } from './art/rabbit';
import { GRAB_HEAD, HOOK_HEAD, LIFT_HEAD, REST_HEAD } from './poses';
import { LOOP_S, WORDS } from './words';

export { LOOP_S };

/**
 * "This seagull swallowed a whole RABBIT!": on Skomer Island, in Wales, a
 * great black-backed gull (the biggest gull) grabbed a young rabbit, tipped
 * its head back and swallowed it headfirst. Told by a narrator (words.ts),
 * every beat a pure function of time over LOOP_S:
 *
 *   0     "This seagull swallowed a whole RABBIT!" (surprise): frame 1, close:
 *         the gull's head tipped back, bill wide, the rabbit's hind half, hind
 *         feet and cotton tail sticking up out of it, the throat bulging; gulps.
 *   2.2   "On Skomer Island, in Wales," (curious): the island from the sea,
 *         written "Skomer Island, Wales".
 *   4.0   "the biggest gull in the world" (proud): on the clifftop, beside a
 *         herring gull; it puffs up on "biggest".
 *   5.4   "grabbed a rabbit…" (sudden): it lunges at a nibbling rabbit and
 *         lifts it, hanging from the bill.
 *   6.4   "tipped its head back…" (drama): the head swings up, the rabbit up with it.
 *   7.5   "and down it went, HEADFIRST!": gulp by gulp it slides in, the bulge
 *         travels down the neck; a flash on "HEADFIRST!".
 *   9.6   "Weird? Not for this gull." (chuckle): a cocked head and a "?",
 *         then a smug squint, chest full.
 *  11.4   "Great black-backed gulls hunt rabbits there." (sly): rabbits
 *         nibbling by their burrows, three of the gulls watching them.
 *  13.6   "So the next time a gull stares at you…" (nervous): the gull's
 *         head big, its pale eye staring at you; the colour goes cold.
 *  15.7   "just be glad you're not a rabbit, because" (sarcastic): back on the
 *         frame-1 swallow, the camera easing in to frame 1 by the loop point.
 */

export const BOIL_STEPS = LOOP_S * BOIL_FPS;
export const boilAt = (t: number): number => Math.floor(t * BOIL_FPS + 1e-9) % BOIL_STEPS;
export const wrap = (t: number): number => ((t % LOOP_S) + LOOP_S) % LOOP_S;

/** When a word of the voiceover begins (the nth time it is said). */
export function said(text: string, nth = 1): number {
  const w = WORDS.filter((x) => x.text === text)[nth - 1];
  if (!w) throw new Error(`"${text}" (#${nth}) isn't in the voiceover`);
  return w.start;
}

export const AT = {
  seagull: said('seagull'),
  rabbit: said('RABBIT!'),
  on: said('On'),
  skomer: said('Skomer'),
  wales: said('Wales,'),
  biggest: said('biggest'),
  gull: said('gull'),
  world: said('world'),
  grabbed: said('grabbed'),
  rabbit2: said('rabbit…'),
  tipped: said('tipped'),
  back: said('back…'),
  and: said('and'),
  down: said('down'),
  went: said('went,'),
  headfirst: said('HEADFIRST!'),
  weird: said('Weird?'),
  not: said('Not'),
  gull2: said('gull.'),
  great: said('Great'),
  gulls: said('gulls'),
  hunt: said('hunt'),
  rabbits: said('rabbits'),
  so: said('So'),
  gull3: said('gull', 2),
  stares: said('stares'),
  you: said('you…'),
  just: said('just'),
  rabbit3: said('rabbit,'),
  because: said('because'),
} as const;

// ---------------------------------------------------------------- the shots

export type ShotName = 'hook' | 'island' | 'biggest' | 'grab' | 'tip' | 'down' | 'smug' | 'rabbits' | 'stare';
type Cut = Exclude<ShotName, 'hook'> | 'back';

export const CUTS: Readonly<Record<Cut, number>> = {
  island: AT.on - 0.06,
  biggest: AT.wales + 0.5,
  grab: AT.grabbed - 0.08,
  tip: AT.tipped - 0.06,
  down: AT.and - 0.06,
  smug: AT.weird - 0.25,
  rabbits: AT.great - 0.06,
  stare: AT.so - 0.06,
  /** Back on the frame-1 swallow for the last line. */
  back: AT.just - 0.05,
};

const ORDER: readonly Exclude<ShotName, 'hook'>[] = ['island', 'biggest', 'grab', 'tip', 'down', 'smug', 'rabbits', 'stare'];

export interface Shot {
  readonly name: ShotName;
  /** Seconds into the shot; the hook runs across the loop point, from before it (negative) to after. */
  readonly s: number;
}

export function shotAt(t: number): Shot {
  const u = wrap(t);
  if (u >= CUTS.back) return { name: 'hook', s: u - LOOP_S };
  if (u < CUTS.island) return { name: 'hook', s: u };
  let name: Exclude<ShotName, 'hook'> = 'island';
  for (const n of ORDER) if (u >= CUTS[n]) name = n;
  return { name, s: u - CUTS[name] };
}

// ---------------------------------------------------------------- the cast

/** The frame-1 depth: the rabbit's front half in, its hind half out. */
export const HOOK_DEPTH = 105;
/** Deep enough that nothing of the rabbit shows past the corner of the mouth. */
export const GONE_DEPTH = 345;
/** The rabbit the gull grabs, nibbling in front of it. */
export const PREY: RabbitPose = { x: 330, y: 0, k: 1, face: -1, nibble: 0.7, alert: 0 };
/** How far into the lift the rabbit swings from sitting to hanging (clear of the grass). */
export const HANG_AT = 0.72;
export const HERRING_AT = { x: -480, y: -30, k: 0.74 } as const;

const blendHead = (a: GullHead, b: GullHead, u: number): GullHead => {
  const v = clamp01(u);
  return { x: lerp(a.x, b.x, v), y: lerp(a.y, b.y, v), a: lerp(a.a, b.a, v), gape: lerp(a.gape, b.gape, v), squint: lerp(a.squint, b.squint, v) };
};

const gull = (head: GullHead, extra: Partial<GullPose> = {}): GullPose => ({ x: 0, y: 0, k: 1, face: 1, lean: 0, head, depth: null, crop: 0, puff: 0, ...extra });

/** The frame-1 swallow at shot time s (continuous across the loop point): small gulps, the head bobbing. */
function hookPose(s: number): GullPose {
  const gulp = Math.sin((2 * Math.PI * s) / 0.95);
  const head: GullHead = { ...HOOK_HEAD, y: HOOK_HEAD.y - 5 * gulp, a: HOOK_HEAD.a - 0.03 * gulp, gape: HOOK_HEAD.gape + 0.03 * gulp };
  return gull(head, { depth: HOOK_DEPTH + 7 * Math.max(0, gulp) });
}

/** How deep the rabbit is while it goes down: three gulps, then gone. */
export function depthAt(t: number): number {
  const steps: readonly [number, number, number][] = [
    [AT.down - 0.1, AT.down + 0.2, 150],
    [AT.went - 0.08, AT.went + 0.22, 230],
    [AT.headfirst - 0.05, AT.headfirst + 0.4, GONE_DEPTH],
  ];
  let d = 90;
  for (const [a, b, to] of steps) d = lerp(d, to, ramp(t, a, b));
  return d;
}

export interface Cast {
  readonly gull: GullPose | null;
  /** The herring gull beside it (the "biggest" beat). */
  readonly herring: GullPose | null;
  /** The rabbit sitting on the grass (before the grab). */
  readonly prey: RabbitPose | null;
  /** The rabbits by their burrows and the gulls watching them. */
  readonly colony: boolean;
}

export function castAt(t: number): Cast {
  const { name, s } = shotAt(t);
  const none = { herring: null, prey: null, colony: false };
  switch (name) {
    case 'hook':
      return { ...none, gull: hookPose(s) };
    case 'island':
      return { ...none, gull: null };
    case 'biggest': {
      const puff = ramp(t, AT.biggest - 0.1, AT.biggest + 0.3);
      const head: GullHead = { ...REST_HEAD, y: REST_HEAD.y - 14 * puff, a: REST_HEAD.a - 0.18 * puff };
      return {
        gull: gull(head, { puff }),
        herring: { ...gull(REST_HEAD), ...HERRING_AT, face: 1 },
        prey: null,
        colony: false,
      };
    }
    case 'grab': {
      const lunge = ramp(t, AT.grabbed - 0.02, AT.grabbed + 0.2);
      const lift = ramp(t, AT.rabbit2 - 0.12, AT.rabbit2 + 0.25);
      const down = blendHead({ ...REST_HEAD, gape: 0.5 * lunge }, GRAB_HEAD, lunge);
      const head = blendHead(down, LIFT_HEAD, lift);
      const pose = gull(head, { lean: 0.45 * lunge - 0.35 * lift });
      // Snatched: first carried up as it sat (its head in the bill), then hanging once clear of the grass.
      const hanging = lift >= HANG_AT;
      if (hanging) return { gull: { ...pose, depth: lerp(70, 80, lift) }, herring: null, prey: null, colony: false };
      const contact = billTipAt(gull(GRAB_HEAD, { lean: 0.45 }));
      const tip = billTipAt(pose);
      const carried = lunge >= 0.999 ? { x: PREY.x + tip.x - contact.x, y: PREY.y + tip.y - contact.y } : PREY;
      // The bill bites shut on the rabbit's scruff as it snatches.
      const bitten = lunge >= 0.999 ? { ...pose, head: { ...pose.head, gape: 0.28 } } : pose;
      return { gull: bitten, herring: null, prey: { ...PREY, ...carried }, colony: false };
    }
    case 'tip': {
      const swing = ramp(t, AT.tipped - 0.02, AT.back + 0.1);
      const head = blendHead(LIFT_HEAD, HOOK_HEAD, swing);
      const toss = Math.sin(Math.PI * swing);
      return { ...none, gull: gull({ ...head, y: head.y - 30 * toss }, { lean: 0.1 * (1 - swing), depth: lerp(55, 90, swing) }) };
    }
    case 'down': {
      const depth = depthAt(t);
      const close = ramp(t, AT.headfirst + 0.45, AT.headfirst + 0.85);
      const gulp = depth < GONE_DEPTH - 1 ? 0.04 * Math.sin((t - CUTS.down) * 14) : 0;
      const head = blendHead({ ...HOOK_HEAD, gape: HOOK_HEAD.gape + gulp }, { ...REST_HEAD, a: -0.25 }, close);
      return { ...none, gull: gull(head, { depth, crop: ramp(depth, 290, GONE_DEPTH) }) };
    }
    case 'smug': {
      const cock = window01(t, AT.weird - 0.15, AT.not - 0.05, 0.15);
      const smug = ramp(t, AT.not - 0.05, AT.not + 0.25);
      const head: GullHead = { ...REST_HEAD, a: -0.25 + 0.3 * cock - 0.1 * smug, y: REST_HEAD.y - 6 * smug, squint: 0.85 * smug };
      return { ...none, gull: gull(head, { crop: 1, puff: 0.6 + 0.4 * smug, depth: GONE_DEPTH }) };
    }
    case 'rabbits': {
      const eye = ramp(t, AT.hunt - 0.1, AT.hunt + 0.4);
      const head: GullHead = { ...REST_HEAD, x: REST_HEAD.x + 20 * eye, y: REST_HEAD.y + 40 * eye, a: 0.35 * eye, squint: 0.5 * eye };
      return { ...none, gull: gull(head, { lean: 0.12 * eye, x: -250 }), colony: true };
    }
    case 'stare': {
      const turn = ramp(t, CUTS.stare, CUTS.back);
      return { ...none, gull: gull({ ...REST_HEAD, a: lerp(0.06, -0.04, turn) }, { crop: 1, depth: GONE_DEPTH }) };
    }
  }
}

/** The colony's rabbits (world units): nibbling, ears pricked now and then. */
export function colonyAt(t: number): readonly RabbitPose[] {
  const u = wrap(t);
  const bob = (i: number): number => 0.5 + 0.5 * Math.sin(u * 3.1 + i * 2.2);
  return [
    { x: 60, y: 60, k: 1.25, face: -1, nibble: bob(0), alert: 0 },
    { x: 330, y: 0, k: 1.05, face: 1, nibble: bob(1), alert: 0.3 },
    { x: 540, y: 110, k: 1.35, face: -1, nibble: 1 - bob(2), alert: 0 },
  ];
}

/** The other two gulls in the colony shot, farther back (world units). */
export const COLONY_GULLS: readonly { readonly x: number; readonly y: number; readonly k: number; readonly face: 1 | -1 }[] = [
  { x: 520, y: -170, k: 0.55, face: -1 },
  { x: 60, y: -215, k: 0.46, face: 1 },
];

export const BURROWS = [{ x: 180, y: 60 }, { x: 470, y: 120 }, { x: -120, y: 130 }] as const;

// ---------------------------------------------------------------- the camera

export interface Cam {
  readonly zoom: number;
  readonly cx: number;
  readonly cy: number;
}

/** The frame-1 camera (shot time 0 of the hook). */
/** Close: the head, the bill and the rabbit fill most of the frame's width. */
export const HOOK_CAM: Cam = { zoom: 3.3, cx: 200, cy: -411 };
const HOOK_FROM = CUTS.back - LOOP_S;

export function camAt(t: number): Cam {
  const { name, s } = shotAt(t);
  switch (name) {
    case 'hook': {
      // Eases in across the seam: wider when the last line starts, frame 1 at 0, a touch closer by the cut.
      const k = (s - HOOK_FROM) / (CUTS.island - HOOK_FROM);
      const at0 = -HOOK_FROM / (CUTS.island - HOOK_FROM);
      return { zoom: HOOK_CAM.zoom + 0.35 * (k - at0), cx: HOOK_CAM.cx, cy: HOOK_CAM.cy + 30 * (k - at0) };
    }
    case 'island':
      return { zoom: 1, cx: 0, cy: 0 };
    case 'biggest': {
      const u = s / (CUTS.grab - CUTS.biggest);
      return { zoom: lerp(1.3, 1.4, u), cx: lerp(-120, -100, u), cy: -250 };
    }
    case 'grab': {
      const lift = ramp(t, AT.rabbit2 - 0.12, AT.rabbit2 + 0.25);
      return { zoom: lerp(1.6, 1.75, lift), cx: lerp(170, 150, lift), cy: lerp(-200, -250, lift) };
    }
    case 'tip': {
      const u = s / (CUTS.down - CUTS.tip);
      return { zoom: lerp(1.9, 2.15, u), cx: lerp(190, 200, u), cy: lerp(-330, -420, u) };
    }
    case 'down': {
      const follow = ramp(t, AT.down, AT.headfirst + 0.6);
      return { zoom: lerp(2.25, 2.0, follow), cx: lerp(190, 120, follow), cy: lerp(-440, -330, follow) };
    }
    case 'smug': {
      const u = s / (CUTS.rabbits - CUTS.smug);
      return { zoom: lerp(1.7, 1.85, u), cx: lerp(60, 80, u), cy: -300 };
    }
    case 'rabbits': {
      const u = s / (CUTS.stare - CUTS.rabbits);
      return { zoom: lerp(1.15, 1.22, u), cx: lerp(150, 165, u), cy: -170 };
    }
    case 'stare': {
      const u = s / (CUTS.back - CUTS.stare);
      return { zoom: lerp(5.0, 6.4, u), cx: lerp(176, 170, u), cy: lerp(-338, -346, u) };
    }
  }
}

// ---------------------------------------------------------------- mood and writing

export interface Mood {
  /** Cold, drained colour (the nervous stare), 0 .. 1. */
  readonly cold: number;
  /** Warm golden light (the smug and sly beats), 0 .. 1. */
  readonly warm: number;
  /** Darkened edges (the drama of the swallow), 0 .. 1. */
  readonly drama: number;
}

export function moodAt(t: number): Mood {
  const u = wrap(t);
  return {
    cold: 0.6 * window01(u, CUTS.stare, CUTS.back, 0.25),
    warm: 0.35 * (window01(u, CUTS.smug, CUTS.stare, 0.3) + 0.6 * window01(u, CUTS.biggest, CUTS.grab, 0.2)),
    drama: 0.7 * window01(u, CUTS.grab, CUTS.smug, 0.25),
  };
}

/** The white flash on "HEADFIRST!". */
export function flashAt(t: number): number {
  const u = wrap(t);
  return u < AT.headfirst ? 0 : 0.4 * (1 - ramp(u, AT.headfirst, AT.headfirst + 0.35));
}

/** "Skomer Island, Wales" over the island. */
export const placeAt = (t: number): number => window01(wrap(t), AT.skomer - 0.1, CUTS.biggest - 0.05, 0.2);
/** The "?" on "Weird?". */
export const askAt = (t: number): number => window01(wrap(t), AT.weird - 0.05, AT.not, 0.12);
/** The dust and grass bits where the bill hits the grass. */
export const puffAt = (t: number): number => {
  const u = wrap(t) - (AT.grabbed + 0.2);
  return u < 0 || u > 0.6 ? 0 : u / 0.6;
};

/** Kicks a loop: 25 kicks in LOOP_S, so the legs match at the seam. */
const KICKS = 25;

/** The rabbit's hind legs kicking in turn (-1 tucked .. 1 kicked out): it's alive the whole way in. */
export function kickAt(t: number): { readonly near: number; readonly far: number } {
  const ph = (2 * Math.PI * KICKS * wrap(t)) / LOOP_S;
  return { near: Math.sin(ph + Math.PI / 2), far: Math.sin(ph - Math.PI / 2) };
}
