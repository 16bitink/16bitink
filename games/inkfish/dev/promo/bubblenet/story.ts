import { BOIL_FPS } from '../../../src/art/textures';
import { clamp01, curveAt, type Key, lerp, ramp, window01 } from '../short';
import { LOOP_S, TEMPO, WORDS } from './words';

export { LOOP_S };

/**
 * "These whales build a trap out of bubbles": humpbacks' bubble-net feeding.
 * One whale circles below a herring school blowing a rising ring of bubbles
 * (up to about 30 m / 100 ft across), the herring won't cross it and bunch
 * up, a feeding call sounds, and the group lunges up through the middle,
 * mouths open. Every beat is a pure function of time over LOOP_S:
 *
 *   0     burst   frame 1: huge open mouths bursting up inside the bubble ring;
 *                 they shut and sink, and the ring is left churning ("out of bubbles!").
 *   3.2   dive    one humpback dives under the school and circles, blowing the ring.
 *   7.2   hate    a herring, close, recoils from the bubbles.
 *   8.9   ball    the silver ball tightens and the frame closes in.
 *  11.7   call    another whale's call, as rings of sound.
 *  14.0   rush    the team shoots up from below.
 *  15.6   gape    a mouth comes straight at the viewer and swallows the frame in foam.
 *  17.0   dinner  ten whales in a row in bibs of foam.
 *  18.7   hands / net / air: three quick gags.
 *  21.3   burst   the ring on a calm sea; the whales break through it into frame 1.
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
  trap: said('TRAP…'),
  bubbles: said('bubbles!'),
  one: said('One'),
  dives: said('dives'),
  blows: said('blows'),
  ring: said('ring,'),
  round: said('round'),
  herring: said('Herring'),
  hate: said('HATE'),
  flee: said('bubbles.'),
  so: said('So'),
  bunch: said('bunch'),
  tighter: said('tighter…'),
  tighter2: said('tighter…', 2),
  another: said('Another'),
  loud: said('loud'),
  call: said('call…'),
  team: said('team'),
  shoots: said('shoots'),
  mouths: said('mouths'),
  wide: said('WIDE'),
  open: said('open!'),
  dinner: said('Dinner'),
  ten: said('ten.'),
  no: said('No'),
  hands: said('hands.'),
  no2: said('No', 2),
  net: said('net.'),
  just: said('Just'),
  air: said('air.'),
  and: said('And'),
  how: said('how'),
} as const;

export type SceneId = 'burst' | 'dive' | 'hate' | 'ball' | 'call' | 'rush' | 'gape' | 'dinner' | 'hands' | 'net' | 'air';

/** When each scene starts; `burst` also holds the loop's last beat, so it runs through the loop point. */
export const CUTS: readonly { readonly id: SceneId; readonly from: number }[] = [
  { id: 'burst', from: 0 },
  { id: 'dive', from: AT.one - 0.1 },
  { id: 'hate', from: AT.herring - 0.08 },
  { id: 'ball', from: AT.so - 0.08 },
  { id: 'call', from: AT.another - 0.08 },
  { id: 'rush', from: said('and', 3) - 0.04 },
  { id: 'gape', from: AT.mouths - 0.08 },
  { id: 'dinner', from: 17.0 },
  { id: 'hands', from: AT.no - 0.08 },
  { id: 'net', from: AT.no2 - 0.06 },
  { id: 'air', from: AT.just - 0.08 },
  { id: 'burst', from: AT.and - 0.1 },
];

/** The scene at time t and the seconds since it began (the burst counts from the loop point: negative before it). */
export function sceneAt(t: number): { readonly id: SceneId; readonly since: number } {
  const u = wrap(t);
  let i = CUTS.length - 1;
  while (i > 0 && CUTS[i]!.from > u) i--;
  const cut = CUTS[i]!;
  if (cut.id === 'burst') return { id: 'burst', since: i === 0 ? u : u - LOOP_S };
  return { id: cut.id, since: u - cut.from };
}

export interface Pt {
  readonly x: number;
  readonly y: number;
}

// ---------------------------------------------------------------- burst (u = seconds from the loop point)

const RISE: readonly Key[] = [
  { t: -0.85, at: 0, rate: 0 }, { t: -0.3, at: 0.72 }, { t: 0, at: 0.97, rate: 0.35 }, { t: 0.35, at: 1.02, rate: 0 },
  { t: 1.5, at: 0.92 }, { t: 2.4, at: 0.3 }, { t: 3, at: 0, rate: 0 },
];
/** How far the whales are out of the water, 0 under .. 1 highest. */
export const riseAt = (u: number): number => curveAt(RISE, u).at;
/** The jaws: opening as they break through, wide at frame 1, shut on "TRAP". */
export const burstGape = (u: number): number => ramp(u, -0.8, -0.2) * (1 - ramp(u, 1.15, 1.9));
export const burstThroat = (u: number): number => 0.45 * ramp(u, -0.6, 0) + 0.45 * ramp(u, 0.5, 1.6);
export const burstZoom = (u: number): number => curveAt([{ t: -1.3, at: 0.92, rate: 0 }, { t: -0.15, at: 1 }, { t: 0.5, at: 1.05 }, { t: 1.4, at: 1.02 }, { t: 3.2, at: 1.0, rate: 0 }], u).at;
/** The ring's glow on "out of bubbles". */
export const ringGlow = (u: number): number => window01(u, AT.bubbles - 0.5, 3.4, 0.35);

// ---------------------------------------------------------------- dive (u = loop time)

export const ORBIT = { x: 540, y: 1010, rx: 130, ry: 95 } as const;
export const BLOW_FROM = AT.blows - 0.05;
/** The whale's angle on its circle: it starts at the front heading right, and speeds up round and round. */
export function orbitAngle(t: number): number {
  const s = Math.max(0, t - BLOW_FROM);
  return Math.PI / 2 - (3.6 * s + 0.75 * s * s);
}
export const orbitPoint = (a: number): Pt => ({ x: ORBIT.x + ORBIT.rx * Math.cos(a), y: ORBIT.y + ORBIT.ry * Math.sin(a) });
export const DIVE_END = AT.herring - 0.08;

const DIVE_X: readonly Key[] = [{ t: AT.one - 0.1, at: 150 }, { t: AT.dives, at: 280 }, { t: AT.dives + 0.6, at: 400 }, { t: BLOW_FROM, at: ORBIT.x, rate: 540 }];
const DIVE_Y: readonly Key[] = [{ t: AT.one - 0.1, at: 520 }, { t: AT.dives, at: 760 }, { t: AT.dives + 0.6, at: 1010 }, { t: BLOW_FROM, at: ORBIT.y + ORBIT.ry, rate: 0 }];

export interface Diver extends Pt {
  readonly angle: number;
  /** Screen length, and the squeeze across as it turns (negative: heading left). */
  readonly length: number;
  readonly squeeze: number;
  readonly front: boolean;
}

export function diverAt(t: number): Diver {
  if (t < BLOW_FROM) {
    const x = curveAt(DIVE_X, t);
    const y = curveAt(DIVE_Y, t);
    return { x: x.at, y: y.at, angle: Math.atan2(y.rate, Math.max(200, x.rate)), length: lerp(1300, 960, ramp(t, AT.dives, BLOW_FROM)), squeeze: 1, front: true };
  }
  const a = orbitAngle(t);
  const p = orbitPoint(a);
  const s = Math.sin(a);
  const squeeze = Math.sign(s || 1) * Math.max(0.58, Math.min(1, Math.abs(s) * 1.7));
  return { ...p, angle: 0, length: 890 + 70 * s, squeeze, front: s > 0 };
}

/** The "up to 100 ft (30 m) wide" tag over the ring. */
export const tagAt = (t: number): number => window01(t, AT.ring - 0.1, DIVE_END + 0.2, 0.2) * (t < DIVE_END ? 1 : 0);

// ---------------------------------------------------------------- ball

/** How tight the herring are, 0 loose .. 1 packed: a step on "bunch up" and one on each "tighter". */
export const packAt = (t: number): number =>
  0.3 * ramp(t, AT.bunch - 0.1, AT.bunch + 0.4) + 0.35 * ramp(t, AT.tighter - 0.05, AT.tighter + 0.4) + 0.35 * ramp(t, AT.tighter2 - 0.05, AT.tighter2 + 0.45);

// ---------------------------------------------------------------- gape

export const GAPE_FROM = AT.mouths - 0.08;
export const GAPE_END = 17.0;
/** The mouth's size on screen (1: its lips span about 1,100 px), rushing at the viewer. */
export const gapeScale = (t: number): number =>
  curveAt([{ t: GAPE_FROM, at: 0.3 }, { t: AT.wide, at: 0.72 }, { t: AT.open + 0.1, at: 1.0, rate: 0.25 }, { t: 16.72, at: 1.12, rate: 0.6 }, { t: GAPE_END, at: 2.1 }], t).at;
/** Foam covering the frame at the end of the gulp. */
export const gulpFoam = (t: number): number => clamp01((t - 16.7) / 0.3);

// ---------------------------------------------------------------- dinner

export const DINERS = 10;
/** The k-th whale's bob and pop-in: they come up one after another. */
export const dinerUp = (since: number, k: number): number => {
  const s = clamp01((since + 0.12 - 0.045 * k) / 0.3);
  return 1 - (1 - s) ** 3 + 0.12 * Math.sin(Math.PI * s);
};
