import { fishAt, wrap, type FishState } from '../bearfish/story';
import { add, pt, rotate } from './geom';
import { FISH_UNITS, TAIL_ROOT } from './fishFace';
import { armJoints, HOLD_NUDGE, poseAt, toWorld, type Speech } from './pose';
import { clamp01, smooth } from '../short';

/**
 * Where the golden fish is in bearanim: bearfish/story.ts's fishAt, with two changes for the rig.
 * Held (frame 1 and from the catch to the loop end): nudged so its head end is over his open mouth.
 * The catch (16.72-17.36): instead of flying past his face, it rides up in his right paw on his right side, held by
 * the tail with its head flung up, and swings level into the hold only as the paw comes in over the top of his head.
 */

export { HOLD_NUDGE };
export const CATCH_FISH = { from: 16.72, to: 17.36 } as const;

const held = (f: FishState): FishState => ({ ...f, x: f.x + HOLD_NUDGE.x, y: f.y + HOLD_NUDGE.y, rot: f.rot + HOLD_NUDGE.rot, width: f.width * HOLD_NUDGE.scale });

export function fishPlaceAt(time: number, talking: boolean, bear: Speech | null): FishState {
  const t = wrap(time);
  const f = fishAt(t, talking);
  const catching = t >= CATCH_FISH.from && t < CATCH_FISH.to;
  if (!catching) return f.held ? held(f) : f;
  // in his right paw: the tail root at the paw, head up, swinging level as the paw comes over his head
  const u = clamp01((t - CATCH_FISH.from) / (CATCH_FISH.to - CATCH_FISH.from));
  const end = held(fishAt(CATCH_FISH.to, talking));
  const pose = poseAt(t, bear);
  const paw = toWorld(pose, armJoints(pose, 'r').p);
  // level only once the paw is up high on his right, so the swinging head end clears his head
  const level = smooth(clamp01((smooth(u) - 0.74) / 0.24));
  const rot = 1.95 * (1 - level) + end.rot * level;
  // small as it comes up beside his cheek (its veils clear of his face), full size as it swings into the hold
  const width = end.width * (0.6 + 0.4 * smooth(clamp01((u - 0.45) / 0.55)));
  const k = width / FISH_UNITS;
  const inPaw = add(paw, rotate(pt(-TAIL_ROOT.x * k, -TAIL_ROOT.y * k), rot));
  // it stays in the paw; only the last moment eases out the small difference to the hold's place
  const settle = smooth(clamp01((u - 0.84) / 0.16));
  const x = inPaw.x + (end.x - inPaw.x) * settle;
  const y = inPaw.y + (end.y - inPaw.y) * settle;
  return { ...f, x, y, rot, width, alpha: 1, glow: 0.5, held: false, key: end.key };
}
