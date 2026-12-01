import { fishAt, LOOP_S, wrap, type FishKey, type FishState } from '../bearfish/story';
import { pt, rotate, type Pt } from './geom';
import { blinkAt, blinkTimes } from './pose';

/**
 * The golden fish's face as numbers, per #173's fish faces (begging, worried, horrified, granting, sly),
 * blended smoothly from one to the next (a short running average over the story's face keys), with its own blinks
 * and its jaw opening with its line. Pure, so the tests can use it; goldfish.ts draws it.
 * Fish units: 1000 nose-to-tail, facing left (-x), the body's middle at 0,0.
 */

export type FishFaceKey = FishKey;

export interface FishFace {
  readonly eyeOpen: number;
  /** Upper lids, 0 open .. 1 shut. */
  readonly lid: number;
  /** The far eye shut in a happy arc (a wink), and both eyes shut happily (granting a wish). */
  readonly wink: number;
  readonly closed: number;
  readonly lookX: number;
  readonly lookY: number;
  readonly brow: number;
  /** -1 worried (inner ends up) .. 1 sly. */
  readonly browTilt: number;
  /** Mouth open 0..1, how round, how wavy (worry), smile -1..1. */
  readonly mouth: number;
  readonly round: number;
  readonly wavy: number;
  readonly smile: number;
  readonly sparkle: number;
}

const FACE_KEYS = ['eyeOpen', 'lid', 'wink', 'closed', 'lookX', 'lookY', 'brow', 'browTilt', 'mouth', 'round', 'wavy', 'smile', 'sparkle'] as const;

const BEG: FishFace = { eyeOpen: 1.14, lid: 0.04, wink: 0, closed: 0, lookX: -0.15, lookY: 0.15, brow: 0.75, browTilt: -1, mouth: 0.08, round: 0.4, wavy: 0.3, smile: -0.4, sparkle: 0.3 };

export const FISH_FACES: Readonly<Record<FishFaceKey, FishFace>> = {
  'fish-open': BEG,
  'fish-shut': BEG,
  'fish-worried': { eyeOpen: 1, lid: 0.22, wink: 0, closed: 0, lookX: 0.6, lookY: 0.45, brow: 0.5, browTilt: -1, mouth: 0, round: 0, wavy: 1, smile: -0.55, sparkle: 0.2 },
  'fish-horrified': { eyeOpen: 1.4, lid: 0, wink: 0, closed: 0, lookX: 0.25, lookY: 0.35, brow: 1, browTilt: -0.55, mouth: 0.9, round: 1, wavy: 0, smile: -1, sparkle: 0 },
  'fish-grant': { eyeOpen: 1, lid: 0, wink: 0, closed: 1, lookX: 0, lookY: 0, brow: 0.35, browTilt: 0.25, mouth: 0.05, round: 0, wavy: 0, smile: 0.9, sparkle: 1 },
  'fish-sly': { eyeOpen: 1, lid: 0.42, wink: 1, closed: 0, lookX: 0.45, lookY: 0.05, brow: 0.3, browTilt: 0.7, mouth: 0, round: 0, wavy: 0, smile: 1, sparkle: 0.6 },
};

const FISH_BLINKS = blinkTimes(17);

function withLife(f: FishFace, t: number, blinks: readonly number[], talk: number): FishFace {
  const blink = blinkAt(t, blinks) * (1 - f.closed);
  return { ...f, lid: Math.max(f.lid, blink), mouth: Math.max(f.mouth, talk), round: talk > 0 ? Math.max(f.round, 0.35) : f.round, wavy: talk > 0 ? 0 : f.wavy };
}

/** One face key alive (the kit): blinking, and `talk` 0..1 opening the mouth. */
export function fishFaceOf(key: FishFaceKey, t: number, seed: number, talk: number): FishFace {
  return withLife(FISH_FACES[key], t, blinkTimes(seed + 5, 6), talk);
}

const AVG_N = 8;
const AVG_DT = 0.024;

/** The story's fish face at t: the keys of the last ~0.2 s averaged (so faces change smoothly), plus blinks and the voice. */
export function fishFaceAt(time: number, talk: number): FishFace {
  const t = wrap(time);
  const sum: Record<string, number> = {};
  for (const k of FACE_KEYS) sum[k] = 0;
  for (let i = 0; i < AVG_N; i++) {
    const f = FISH_FACES[fishAt(wrap(t - i * AVG_DT)).key];
    for (const k of FACE_KEYS) sum[k]! += f[k] / AVG_N;
  }
  return withLife(sum as unknown as FishFace, t, FISH_BLINKS, talk);
}

// ------------------------------------------------------------------ landmarks (fish units)

export const FISH_UNITS = 1000;
// on the painted body's blank face (parts.ts: body.png, BODY_C at 0,0, FISH_PX units per px)
export const EYE_NEAR: Pt = pt(-196, -24);
export const EYE_FAR: Pt = pt(-286, -28);
export const EYE_R = 47;
export const TAIL_ROOT: Pt = pt(170, 0);
/** The body's belly under the face and the gills: where his left paw holds it from below. */
export const LOWER_FIN: Pt = pt(-60, 104);
export const MOUTH_AT: Pt = pt(-322, 40);
/** The body's half height at the face (units): the mid-line is y = 0. */
export const BODY_HALF = 110;

/** A fish-unit point on screen for a fish state. */
export function fishToWorld(s: Pick<FishState, 'x' | 'y' | 'width' | 'rot'>, p: Pt): Pt {
  const k = s.width / FISH_UNITS;
  const r = rotate(pt(p.x * k, p.y * k), s.rot);
  return pt(s.x + r.x, s.y + r.y);
}

export const FISH_LOOP_S = LOOP_S;
