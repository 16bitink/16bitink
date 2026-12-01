import { BOIL_FPS } from '../../../src/art/textures';
import { headFor, type PelicanHead, type PelicanPose, PELICAN_K, type Pt, worldToOwn } from '../pelican/rig';
import { clamp01, lerp, ramp, window01 } from '../short';
import type { PigeonPose } from '../pigeons/art/pigeon';
import { BANK_Y } from './art/park';
import { LOOP_S, TEMPO, WORDS } from './words';

export { LOOP_S };

/**
 * "A pelican swallowed a PIGEON… in the middle of London!": St James's Park,
 * 2006, a great white pelican grabbed a pigeon, held it in its pouch for over
 * twenty minutes, then swallowed it. Told by a narrator (words.ts), one park
 * seen through a camera that cuts between shots, every beat a pure function
 * of time over LOOP_S:
 *
 *   0     "A pelican swallowed a PIGEON… in the middle of London!" (surprised):
 *         frame 1, close: the pelican's head and pouch, a grey pigeon in it,
 *         its head and one wing over the pouch's rim; the towers of
 *         Westminster soft beyond the lake.
 *   3.2   "St James's Park, 2006." (curious): wide on the park, the pelican on
 *         the bank, pigeons pecking on the path; the place and year written.
 *   5.2   "A photographer watched a great white pelican" (curious): a
 *         photographer walks in on the path and raises a camera; on "great
 *         white pelican" the shot swings to the bird.
 *   7.4   "grab a pigeon…" (shock): the bill comes down on the nearest pigeon
 *         and lifts with it in the pouch.
 *   8.4   "and just hold it in its pouch, for over TWENTY minutes." (nervous):
 *         close, the pouch held; a clock face behind, its minute hand sweeping
 *         round a third of the face; the light goes cool.
 *  11.7   "Then it tipped its head back… GULP!" (dramatic): the bill swings up,
 *         dark; on "GULP!" it shuts, the pouch empties and a lump runs down
 *         the neck.
 *  14.3   "Gone." (chuckles): the bill level again, empty, one small grey
 *         feather drifting down; warm light.
 *  15.0   "Experts said it was almost unheard of." (sarcastic): low on the path,
 *         the other pigeons staring up at the pelican.
 *  17.4   "So if you feed the birds in London…" (mischievous): a hand drops
 *         breadcrumbs, pigeons gather.
 *  19.3   "watch out, because" (threat): the pelican's shadow falls over them,
 *         then the cut back to frame 1 as the head rises with the pigeon.
 */

export const BOIL_STEPS = LOOP_S * BOIL_FPS;
export const boilAt = (t: number): number => Math.floor(t * BOIL_FPS + 1e-9) % BOIL_STEPS;
export const wrap = (t: number): number => ((t % LOOP_S) + LOOP_S) % LOOP_S;

/** When a word of the voiceover begins, in voice.mp3. */
export function said(text: string, nth = 1): number {
  const w = WORDS.filter((x) => x.text === text)[nth - 1];
  if (!w) throw new Error(`"${text}" (#${nth}) isn't in the voiceover`);
  return w.start / TEMPO;
}

export const AT = {
  pelican: said('pelican'),
  pigeon: said('PIGEON…'),
  london: said('London!'),
  st: said('St'),
  park: said('Park,'),
  year: said('2006.'),
  a: said('A', 2),
  photographer: said('photographer'),
  watched: said('watched'),
  great: said('great'),
  pelican2: said('pelican', 2),
  grab: said('grab'),
  pigeon2: said('pigeon…'),
  and: said('and'),
  hold: said('hold'),
  pouch: said('pouch,'),
  over: said('over'),
  twenty: said('TWENTY'),
  minutes: said('minutes.'),
  then: said('Then'),
  tipped: said('tipped'),
  back: said('back…'),
  gulp: said('GULP!'),
  gone: said('Gone.'),
  experts: said('Experts'),
  unheard: said('unheard'),
  so: said('So'),
  feed: said('feed'),
  birds: said('birds'),
  london2: said('London…'),
  watch: said('watch'),
  out: said('out,'),
  because: said('because'),
} as const;

// ---------------------------------------------------------------- the shots

export type ShotName = 'hook' | 'park' | 'photo' | 'hold' | 'experts' | 'feed' | 'back';
export const SHOTS: readonly ShotName[] = ['hook', 'park', 'photo', 'hold', 'experts', 'feed', 'back'];

export const CUTS = {
  park: AT.st - 0.12,
  photo: AT.a - 0.12,
  hold: AT.and - 0.12,
  experts: AT.experts - 0.12,
  feed: AT.so - 0.12,
  /** Back to frame 1: the head rising with the pigeon in its pouch. */
  back: AT.because - 0.1,
} as const;

export function shotAt(t: number): ShotName {
  const u = wrap(t);
  let name: ShotName = 'hook';
  for (const n of SHOTS.slice(1)) if (u >= CUTS[n as Exclude<ShotName, 'hook'>]) name = n;
  return name;
}

export interface Cam {
  readonly zoom: number;
  readonly cx: number;
  readonly cy: number;
}

const mixCam = (a: Cam, b: Cam, u: number): Cam => ({ zoom: lerp(a.zoom, b.zoom, u), cx: lerp(a.cx, b.cx, u), cy: lerp(a.cy, b.cy, u) });

/** Frame 1: the head and the full pouch big, the bill's tip near the left edge. */
export const HOOK_CAM: Cam = { zoom: 2.15, cx: 282, cy: 1110 };
const WIDE: Cam = { zoom: 1.0, cx: 540, cy: 1000 };
const PHOTO: Cam = { zoom: 1.3, cx: 360, cy: 1380 };
const GRAB: Cam = { zoom: 1.75, cx: 470, cy: 1150 };
/** Following the head up with the pigeon in its pouch. */
const LIFT: Cam = { zoom: 1.9, cx: 330, cy: 1060 };
const TIP: Cam = { zoom: 1.75, cx: 380, cy: 960 };
const EXPERTS: Cam = { zoom: 1.7, cx: 525, cy: 1400 };
const FEED: Cam = { zoom: 1.75, cx: 520, cy: 1600 };

export function camAt(t: number): Cam {
  const u = wrap(t);
  switch (shotAt(u)) {
    case 'hook':
      // A slow push in over the first sentence; the 'back' shot ends where this starts.
      return { ...HOOK_CAM, zoom: HOOK_CAM.zoom + 0.03 * u, cx: HOOK_CAM.cx + 4 * u };
    case 'park':
      return { ...WIDE, zoom: WIDE.zoom + 0.03 * (u - CUTS.park) };
    case 'photo': {
      const toBird = ramp(u, AT.great - 0.15, AT.pelican2 + 0.1);
      const up = ramp(u, AT.grab + 0.3, CUTS.hold);
      return mixCam(mixCam(PHOTO, GRAB, toBird), LIFT, up);
    }
    case 'hold': {
      const tip = ramp(u, AT.then, AT.back);
      const gone = ramp(u, AT.gone - 0.2, AT.gone + 0.2);
      return mixCam(mixCam({ ...HOOK_CAM, zoom: 2.05 + 0.04 * (u - CUTS.hold) }, TIP, tip), { ...HOOK_CAM, zoom: 2.1 }, gone);
    }
    case 'experts':
      return { ...EXPERTS, zoom: EXPERTS.zoom + 0.05 * (u - CUTS.experts) };
    case 'feed': {
      const look = ramp(u, AT.watch - 0.2, AT.out);
      return { ...FEED, zoom: FEED.zoom + 0.03 * (u - CUTS.feed) + 0.12 * look, cy: FEED.cy - 20 * look };
    }
    case 'back': {
      const s = clamp01((u - CUTS.back) / (LOOP_S - CUTS.back));
      return { zoom: HOOK_CAM.zoom - 0.12 * (1 - s) ** 2, cx: HOOK_CAM.cx, cy: HOOK_CAM.cy + 30 * (1 - s) ** 2 };
    }
  }
}

// ---------------------------------------------------------------- the pelican

/** Where it stands, on the bank, facing left (towards the path's pigeons). */
export const PEL = { x: 640, y: BANK_Y, k: PELICAN_K, face: -1 } as const;

export const REST: PelicanHead = { x: 132, y: -292, a: 0.95, gape: 0, sack: 20, bulge: 0.4, seeThrough: 0, alarm: 0, squint: 0 };
/** Frame 1 and the long hold: the bill a little down, the jaws apart, the pouch full round the pigeon. */
export const HOLD: PelicanHead = { x: 150, y: -300, a: 0.14, gape: 0.4, sack: 112, bulge: 0.5, seeThrough: 0.24, alarm: 0, squint: 0 };
/** The head thrown back, the bill pointing up. */
const TIPPED: PelicanHead = { ...HOLD, x: 104, y: -336, a: -1.0, gape: 0.3, sack: 104 };
/** After the gulp: bill shut, pouch slack, still up. */
const GULPED: PelicanHead = { ...TIPPED, gape: 0, sack: 16, seeThrough: 0 };
/** "Gone.": the bill level again, slightly open, empty, a pleased half-shut eye. */
const GONE: PelicanHead = { ...REST, x: 150, y: -300, a: 0.32, gape: 0.1, sack: 24, squint: 0.55 };
/** Shown in the 'back' shot: lower and still swinging up into HOLD. */
const RISING: PelicanHead = { ...HOLD, x: 165, y: -250, a: 0.5, gape: 0.42, sack: 108 };

function blendHead(a: PelicanHead, b: PelicanHead, u: number): PelicanHead {
  const v = clamp01(u);
  return {
    x: lerp(a.x, b.x, v), y: lerp(a.y, b.y, v), a: lerp(a.a, b.a, v), gape: lerp(a.gape, b.gape, v), sack: lerp(a.sack, b.sack, v), bulge: lerp(a.bulge, b.bulge, v),
    seeThrough: lerp(a.seeThrough, b.seeThrough, v), alarm: lerp(a.alarm, b.alarm, v), squint: lerp(a.squint, b.squint, v),
  };
}

// ---------------------------------------------------------------- the pigeons

/** One pigeon on the ground, world: where it stands, its size (px per 100 units) and the way it faces. */
export interface Walker {
  readonly x: number;
  readonly y: number;
  readonly face: 1 | -1;
  readonly tone: number;
}

const PIGEON_LEN = 140;
/** The one it grabs, pecking on the grass just in front of it. */
export const TAKEN: Walker = { x: 330, y: BANK_Y + 22, face: -1, tone: 0 };
/** The others on the path. */
export const FLOCK: readonly Walker[] = [
  { x: 120, y: 1500, face: 1, tone: 1 },
  { x: 470, y: 1560, face: -1, tone: 2 },
  { x: 880, y: 1520, face: -1, tone: 0 },
  { x: 720, y: 1710, face: -1, tone: 1 },
  { x: 300, y: 1730, face: 1, tone: 0 },
];
/** The three that stare at the pelican on "Experts…": in front of it on the path, facing it. */
export const STARERS: readonly Walker[] = [
  { x: 370, y: 1405, face: 1, tone: 1 },
  { x: 545, y: 1440, face: 1, tone: 0 },
  { x: 765, y: 1415, face: -1, tone: 2 },
];

/** How far each starer has turned to stare (0 .. 1), one after another. */
export const starerAt = (u: number, i: number): number => ramp(u, CUTS.experts + 0.05 + i * 0.12, CUTS.experts + 0.3 + i * 0.12);

/** Where the breadcrumbs land. */
export const CRUMBS: Pt = { x: 520, y: 1650 };
/** Where each of the flock ends up round the crumbs. */
const GATHER: readonly Pt[] = [
  { x: 390, y: 1590 }, { x: 615, y: 1580 }, { x: 680, y: 1655 }, { x: 545, y: 1700 }, { x: 405, y: 1680 },
];

/** Seconds after "grab" begins when the open bill is down round the pigeon and it is inside. */
const GRABBED_S = 0;

/** The point in the bill (head frame) that comes down on the pigeon, and the bill's angle there. */
const IN_BILL: Pt = { x: 215, y: 30 };
const GRAB_A = 0.55;

/** The head down on the taken pigeon, jaws open round it. */
function grabHead(open: number): PelicanHead {
  const target = worldToOwn(PEL, { x: TAKEN.x, y: TAKEN.y - 22 });
  const at = headFor(target, IN_BILL, GRAB_A);
  return { ...REST, x: at.x, y: at.y, a: GRAB_A, gape: 0.2 + 0.4 * open, sack: 40 + 40 * (1 - open), bulge: 0.5, seeThrough: 0.3 * (1 - open) };
}

export interface PelicanState {
  readonly pose: PelicanPose;
  /** The pigeon in the pouch: 0 none .. 1 there (and how full the pouch looks). */
  readonly held: number;
  /** A lump in the neck after the gulp. */
  readonly lump: { readonly u: number; readonly size: number } | null;
}

const posed = (head: PelicanHead, lean = 0): PelicanPose => ({ ...PEL, head, lean, step: 0, walk: 0 });

/** The slow heave of a pouch with something alive in it. */
const wriggle = (t: number, amount: number): number => amount * Math.sin((t * 34 * Math.PI) / LOOP_S) * Math.sin((t * 12 * Math.PI) / LOOP_S);

export function pelicanAt(t: number): PelicanState {
  const u = wrap(t);
  const shot = shotAt(u);
  if (shot === 'hook' || shot === 'back') {
    const rise = shot === 'back' ? clamp01((u - CUTS.back) / (LOOP_S - CUTS.back)) : 1;
    const e = 1 - (1 - rise) ** 3;
    const head = blendHead(RISING, HOLD, e);
    const w = wriggle(u, 1);
    return { pose: posed({ ...head, sack: head.sack + 3 * w, y: head.y + 1.5 * w }), held: 1, lump: null };
  }
  if (shot === 'park' || (shot === 'photo' && u < AT.grab - 0.3)) {
    // Resting: the bill down on its chest, a slow look about.
    const look = 0.04 * Math.sin(u * 1.3);
    return { pose: posed({ ...REST, a: REST.a + look }), held: 0, lump: null };
  }
  if (shot === 'photo') {
    const down = ramp(u, AT.grab - 0.3, AT.grab + 0.05);
    const shut = ramp(u, AT.grab + 0.12, AT.grab + 0.3);
    const lift = ramp(u, AT.grab + 0.3, AT.pigeon2 + 0.2);
    const reach = blendHead(REST, grabHead(1), down);
    const closed = blendHead(reach, grabHead(0.3), shut);
    const head = blendHead(closed, HOLD, lift);
    return { pose: posed(head, 0.14 * down * (1 - lift)), held: u >= AT.grab + GRABBED_S ? 1 : 0, lump: null };
  }
  if (shot === 'hold') {
    const tip = ramp(u, AT.then, AT.back);
    const gulp = ramp(u, AT.gulp - 0.05, AT.gulp + 0.28);
    const level = ramp(u, AT.gone - 0.15, AT.gone + 0.3);
    const nervy = wriggle(u, 1 - tip);
    const held = blendHead({ ...HOLD, sack: HOLD.sack + 4 * nervy, y: HOLD.y + 2 * nervy }, TIPPED, tip);
    const head = blendHead(blendHead(held, GULPED, gulp), GONE, level);
    const run = clamp01((u - AT.gulp - 0.1) / 0.75);
    const lump = run > 0 && run < 1 ? { u: 0.95 - 0.95 * run, size: 18 * Math.sin(Math.PI * Math.min(1, run * 1.4)) + 6 } : null;
    return { pose: posed(head), held: 1 - gulp, lump };
  }
  if (shot === 'experts') {
    const down = ramp(u, CUTS.experts, CUTS.experts + 0.5);
    const smug: PelicanHead = { ...REST, x: 175, y: -215, a: 0.85, sack: 22, squint: 0.6 };
    return { pose: posed(blendHead({ ...REST, a: 0.75 }, smug, down), 0.1 * down), held: 0, lump: null };
  }
  // On the path shots the pelican stands over the flock, looking down at it.
  const watch = shot === 'feed' ? ramp(u, AT.watch - 0.3, AT.out) : 0;
  const head: PelicanHead = { ...REST, a: 0.75 - 0.2 * watch, x: 140 + 20 * watch, y: -300 + 10 * watch, squint: 0.3 + 0.5 * watch };
  return { pose: posed(head, 0.08 * watch), held: 0, lump: null };
}

/** The pigeon held in the pouch (lower jaw's frame): a real pigeon's size, about two-thirds of the bill. */
const POUCHED = { x: 128, y: 92, len: 205, rot: -0.4 } as const;

/** Where the pigeon's body presses the pouch out (lower jaw's frame), for the pouch's shading. */
export function pouchPress(p: PigeonPose): { readonly x: number; readonly y: number; readonly rx: number; readonly ry: number } {
  const k = p.len / 100;
  const r = p.rot ?? 0;
  return { x: p.x + 18 * k * Math.sin(r), y: p.y - 18 * k * Math.cos(r) + 6 * k, rx: 36 * k, ry: 26 * k };
}

/**
 * The pigeon in the pouch, in the lower jaw's frame (pelican units): body in
 * the bag, head and a wing up between the jaws. Just grabbed, it is still
 * upright where it stood, out between the open jaws (its rotation undoes the
 * jaw's), sinking into the pouch as the jaws close so its head stays
 * between them, then drawn back as the head lifts.
 */
export function pouchPigeon(t: number, held: number, ink: number, head: Pick<PelicanHead, 'a' | 'gape'> = HOLD): PigeonPose {
  const u = wrap(t);
  const w = wriggle(u, 1);
  const g = shotAt(u) === 'photo' ? 1 - ramp(u, AT.grab + 0.3, AT.pigeon2 + 0.2) : 0;
  const upright = -(head.a + head.gape);
  return {
    x: lerp(POUCHED.x + 2 * w, 205, g), y: lerp(POUCHED.y, lerp(12, -46, clamp01((head.gape - 0.3) / 0.3)), g) + (1 - held) * 80, len: lerp(POUCHED.len, 120, g), face: 1, rot: lerp(POUCHED.rot + 0.04 * w, upright, g),
    wings: lerp(0.5 + 0.05 * w, 0.2, g), flap: 0.2, alarm: lerp(0.25, 0.7, g), look: 0.6, tone: 0, ink,
  };
}

/** The flock (and the taken pigeon while it is on the ground), world. */
export function pigeonsAt(t: number): PigeonPose[] {
  const u = wrap(t);
  const shot = shotAt(u);
  const peck = (i: number): number => Math.max(0, Math.sin(u * 3.2 + i * 1.9)) ** 2;
  const out: PigeonPose[] = [];
  const takenOnGround = shot === 'park' || (shot === 'photo' && u < AT.grab + GRABBED_S);
  if (takenOnGround) {
    const startle = ramp(u, AT.grab - 0.25, AT.grab);
    out.push({ x: TAKEN.x, y: TAKEN.y, len: PIGEON_LEN, face: TAKEN.face, tone: TAKEN.tone, bow: peck(9) * (1 - startle), alarm: startle, look: 1 });
  }
  if (shot === 'hook' || shot === 'back' || shot === 'hold') return out;
  if (shot === 'experts') {
    STARERS.forEach((p, i) => {
      const stare = starerAt(u, i);
      out.push({ x: p.x, y: p.y - 6 * stare, len: PIGEON_LEN * 1.05, face: p.face, tone: p.tone, alarm: stare, look: 1, rot: -0.16 * stare * p.face });
    });
    return out;
  }
  FLOCK.forEach((p, i) => {
    if (shot === 'feed') {
      const go = ramp(u, AT.feed + i * 0.12, AT.london2 + 0.1 + i * 0.1);
      const g = GATHER[i]!;
      const x = lerp(p.x, g.x, go);
      const y = lerp(p.y, g.y, go);
      const face: 1 | -1 = go < 0.98 ? (g.x > p.x ? 1 : -1) : CRUMBS.x > x ? 1 : -1;
      const fear = ramp(u, AT.watch - 0.1 + i * 0.05, AT.out + i * 0.05);
      const walking = go > 0.02 && go < 0.98;
      out.push({ x, y: y - (walking ? 4 * Math.abs(Math.sin(u * 14 + i)) : 0), len: PIGEON_LEN, face, tone: p.tone, bow: walking ? 0 : peck(i) * (1 - fear), alarm: fear, look: fear > 0.5 ? -1 : 1, foot: walking ? Math.max(0, Math.sin(u * 14 + i)) : 0 });
      return;
    }
    out.push({ x: p.x, y: p.y, len: PIGEON_LEN, face: p.face, tone: p.tone, bow: peck(i), look: 1 });
  });
  return out;
}

// ---------------------------------------------------------------- the rest of the cast and the props

/** The photographer on the path: walks in, raises the camera, a shutter flash on "watched". */
export function photographerAt(t: number): { readonly x: number; readonly walk: number; readonly step: number; readonly shown: boolean; readonly flash: number } {
  const u = wrap(t);
  const shot = shotAt(u);
  const shown = shot === 'photo' || shot === 'park';
  const inAt = ramp(u, CUTS.photo - 0.3, AT.photographer + 0.35);
  const x = lerp(-320, 60, inAt);
  const walk = inAt > 0 && inAt < 1 ? 1 : 0;
  const flash = Math.max(window01(u, AT.watched, AT.watched + 0.22, 0.08), window01(u, AT.grab + 0.05, AT.grab + 0.25, 0.08));
  return { x, walk, step: (x / 60) * Math.PI, shown, flash };
}

/** The clock behind the held pouch: how much of it shows and how many minutes have gone. */
export function clockAt(t: number): { readonly alpha: number; readonly minutes: number } {
  const u = wrap(t);
  const alpha = shotAt(u) === 'hold' ? window01(u, AT.and - 0.05, AT.then + 0.05, 0.3) : 0;
  // From the hour round to a little past twenty minutes, faster as "TWENTY" lands.
  const minutes = 22 * ramp(u, AT.hold, AT.minutes + 0.2);
  return { alpha, minutes };
}

/** The one small feather after "Gone.": where it is and how it turns, or null. */
export function featherAt(t: number): { readonly x: number; readonly y: number; readonly a: number } | null {
  const u = wrap(t);
  if (shotAt(u) !== 'hold' || u < AT.gone - 0.15) return null;
  const s = u - (AT.gone - 0.15);
  return { x: 150 + 26 * Math.sin(s * 3.2), y: 1010 + 60 * s, a: 0.4 * Math.sin(s * 3.2 + 0.6) };
}

/** The hand with breadcrumbs (screen px): how far in it is, and the crumbs falling from it (0 .. 1 of the drop). */
export function handAt(t: number): { readonly in: number; readonly tip: number; readonly fall: number } {
  const u = wrap(t);
  if (shotAt(u) !== 'feed') return { in: 0, tip: 0, fall: 0 };
  const inn = ramp(u, CUTS.feed, AT.feed) * (1 - ramp(u, AT.watch - 0.1, AT.out + 0.1));
  return { in: inn, tip: ramp(u, AT.feed - 0.1, AT.birds), fall: clamp01((u - AT.feed) / 0.9) };
}

/** The pelican's shadow over the flock on "watch out". */
export function shadowAt(t: number): number {
  const u = wrap(t);
  return shotAt(u) === 'feed' ? ramp(u, AT.london2 + 0.15, AT.out) : 0;
}

/** The mood: drain (cool, nervous), dark (dramatic), warm (cheeky), flash. */
export function moodAt(t: number): { readonly drain: number; readonly dark: number; readonly warm: number; readonly flash: number } {
  const u = wrap(t);
  const nervous = window01(u, AT.and, AT.then + 0.2, 0.4);
  const dark = Math.max(window01(u, AT.then, AT.gone, 0.35) * 0.85, shadowAt(u) * 0.5);
  const warm = Math.max(window01(u, AT.gone, AT.experts - 0.12, 0.25) * 0.5, window01(u, CUTS.feed, AT.watch, 0.3) * 0.45, window01(u, CUTS.park, CUTS.photo + 1, 0.4) * 0.2);
  const flash = Math.max(window01(u, AT.gulp, AT.gulp + 0.18, 0.06) * 0.7, window01(u, AT.grab, AT.grab + 0.16, 0.05) * 0.4);
  return { drain: nervous * 0.45, dark, warm, flash };
}
