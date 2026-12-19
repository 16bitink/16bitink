import { FISH_FACES, type FishFace } from '../bearanim/fishFace';
import { blinkAt, blinkTimes } from '../bearanim/pose';
import { fishMoodAt, LOOP_S, wrap, type FishMood } from './story';

/**
 * The golden fish's faces in the Christmas sequel, as bearanim's FishFace numbers (goldfish.ts draws them):
 * a groan with its eyes rolled up, grumbling, flat and unimpressed, a long sigh, bored, the happy shut eyes of a
 * granted wish (bearanim's), a sly smirk after the snow heap, squeezed in the hug (bearanim's horrified).
 * Blended over the last ~0.2 s so faces change smoothly; its own blinks; its mouth opens with its voice.
 */

export const MOODS: Readonly<Record<FishMood, FishFace>> = {
  groan: { eyeOpen: 1.08, lid: 0.42, wink: 0, closed: 0, lookX: 0.35, lookY: -1, brow: 0.15, browTilt: 0.35, mouth: 0, round: 0.2, wavy: 0.6, smile: -0.75, sparkle: 0.2 },
  grumble: { eyeOpen: 1.04, lid: 0.32, wink: 0, closed: 0, lookX: 0.55, lookY: -0.2, brow: 0.25, browTilt: 0.55, mouth: 0, round: 0.2, wavy: 0.3, smile: -0.7, sparkle: 0.2 },
  flat: { eyeOpen: 1, lid: 0.5, wink: 0, closed: 0, lookX: 0.8, lookY: 0.1, brow: 0.1, browTilt: 0.4, mouth: 0, round: 0, wavy: 0, smile: -0.45, sparkle: 0.2 },
  sigh: { eyeOpen: 1, lid: 0.66, wink: 0, closed: 0, lookX: 0.2, lookY: 0.5, brow: 0.05, browTilt: -0.4, mouth: 0, round: 0.4, wavy: 0.2, smile: -0.5, sparkle: 0.2 },
  bored: { eyeOpen: 1, lid: 0.48, wink: 0, closed: 0, lookX: 0.6, lookY: 0.4, brow: 0.15, browTilt: 0.3, mouth: 0, round: 0, wavy: 0.25, smile: -0.35, sparkle: 0.3 },
  grant: FISH_FACES['fish-grant'],
  sly: FISH_FACES['fish-sly'],
  squeezed: { ...FISH_FACES['fish-horrified'], mouth: 0.35, eyeOpen: 1.3 },
};

const KEYS = ['eyeOpen', 'lid', 'wink', 'closed', 'lookX', 'lookY', 'brow', 'browTilt', 'mouth', 'round', 'wavy', 'smile', 'sparkle'] as const;
const FISH_BLINKS = blinkTimes(23, LOOP_S);
const AVG_N = 8;
const AVG_DT = 0.024;

/** The fish's face at t; `talk` 0..1 opens its mouth with its voice. */
export function fishFaceAt(time: number, talk: number): FishFace {
  const t = wrap(time);
  const sum: Record<string, number> = {};
  for (const k of KEYS) sum[k] = 0;
  for (let i = 0; i < AVG_N; i++) {
    const f = MOODS[fishMoodAt(wrap(t - i * AVG_DT))];
    for (const k of KEYS) sum[k]! += f[k] / AVG_N;
  }
  const f = sum as unknown as FishFace;
  const blink = blinkAt(t, FISH_BLINKS) * (1 - f.closed);
  return { ...f, lid: Math.max(f.lid, blink), mouth: Math.max(f.mouth, talk), round: talk > 0 ? Math.max(f.round, 0.35) : f.round, wavy: talk > 0 ? 0 : f.wavy };
}
