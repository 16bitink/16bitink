import { describe, expect, it } from 'vitest';
import { layoutBubble, type Measure } from '../dev/promo/bearfish/bubble';
import { LINES, speakerEnvelope, speakerWords, spokenAt } from '../dev/promo/bearfish/lines';
import { BEAR_TRACK, BUBBLE_BOX, CREDIT, HOLD, LOOP_S, POOF_S, POOFS, W, type BearKey } from '../dev/promo/bearfish/story';
import { BODY_HALF, EYE_FAR, EYE_NEAR, EYE_R, FISH_UNITS, fishFaceAt, fishToWorld, MOUTH_AT, TAIL_ROOT } from '../dev/promo/bearanim/fishFace';
import { CATCH_FISH, fishPlaceAt } from '../dev/promo/bearanim/catch';
import { dist, pt, rotate, sub, type Pt } from '../dev/promo/bearanim/geom';
import { armJoints, FRAME_X, headCentre, KEY_POSES, mouthWorld, POSE_KEYS, poseAt, PAW_R, SNAP_KEYS, toWorld, trackAt, type BearPose, type PoseKey } from '../dev/promo/bearanim/pose';
import { LIMITS, type Side } from '../dev/promo/bearanim/channels';
import { BONES, bonePose, boneOf, elevation, scapulaTurn, SIGN, solveBear } from '../dev/promo/bearanim/skeleton';
import { aboveWater } from '../dev/promo/bearanim/holy';
import { salmonAt, SALMON, WATERLINE } from '../dev/promo/bearfish/story';
import type { FishState } from '../dev/promo/bearfish/story';
import { salmonBendAt } from '../dev/promo/bearanim/salmon';

const FRAME = 1 / 30;
const FINE = 1 / 600;
const TEXT_TOP = 270;
const TEXT_BOTTOM = 1250;
const WIDE: Measure = (text, size) => text.length * size * 0.5;
const BEAR = { words: speakerWords('bear'), envelope: speakerEnvelope('bear', LOOP_S) };

const PX_KEYS: ReadonlySet<PoseKey> = new Set(['rootX', 'rootY']);
/** The most a non-arm channel may move in one video frame (the arms are checked by their joints' paths). */
const cap = (k: PoseKey): number => (PX_KEYS.has(k) ? 40 : 0.5);
const underPoof = (t: number): boolean => POOFS.some((p) => t >= p && t <= p + POOF_S);
const ARM_CH = /^[lr](Raise|Fwd|Elbow|Plane|Wrist)$/;
const SMOOTH_KEYS = POSE_KEYS.filter((k) => !SNAP_KEYS.has(k) && !ARM_CH.test(k));
const SIDES = ['l', 'r'] as const;

/** A screen point in the fish's own units (facing left, mid-line y = 0). */
const inFish = (f: FishState, p: Pt): Pt => {
  const k = f.width / FISH_UNITS;
  const d = rotate(sub(p, pt(f.x, f.y)), -f.rot);
  return pt(d.x / k, d.y / k);
};

/** Every joint of the skeleton on screen. */
const joints = (pose: BearPose): Pt[] => solveBear(pose).bones.flatMap((b) => [b.head, b.tail]).map((q) => toWorld(pose, q));

describe('promo short: the bear and the golden fish, animated in code (bearanim)', () => {
  it('loops seamlessly: the pose and the skeleton at 0 equal those at the loop point, and the last frame flows into the first', () => {
    const [a, b] = [poseAt(0, BEAR), poseAt(LOOP_S, BEAR)];
    for (const k of POSE_KEYS) expect(b[k], k).toBeCloseTo(a[k], 9);
    const [ja, jb] = [joints(a), joints(b)];
    ja.forEach((q, i) => expect(dist(q, jb[i]!), `joint ${i}`).toBeLessThan(1e-6));
    const last = poseAt(LOOP_S - FRAME, BEAR);
    for (const k of SMOOTH_KEYS) expect(Math.abs(last[k] - a[k]), k).toBeLessThan(cap(k));
    joints(last).forEach((q, i) => expect(dist(q, ja[i]!), `joint ${i}`).toBeLessThan(40));
    // the track itself has settled back on the grab pose well before the seam
    const settled = trackAt(LOOP_S - 0.05).pose;
    for (const k of POSE_KEYS) expect(settled[k], k).toBeCloseTo(KEY_POSES.grab[k], 6);
    const [f0, f1] = [fishFaceAt(0, 0), fishFaceAt(LOOP_S, 0)];
    expect(f1).toEqual(f0);
    expect(salmonBendAt(LOOP_S)).toBe(salmonBendAt(0));
  });

  it('moves smoothly: no joint jumps over 1/30 s (under 200 px a frame, speed changing under 120 px a frame) nor within a frame, and no other channel snaps, except under a poof', () => {
    let prev: Pt[] | null = null;
    let prevStep: Pt[] | null = null;
    for (let t = 0; t < LOOP_S; t += FRAME) {
      const now = joints(poseAt(t, BEAR));
      const next = joints(poseAt(t + FRAME, BEAR));
      const fine = joints(poseAt(t + FINE, BEAR));
      const step = next.map((q, i) => sub(q, now[i]!));
      if (!underPoof(t) && !underPoof(t + FRAME)) {
        step.forEach((d, i) => expect(Math.hypot(d.x, d.y), `joint ${i} at ${t.toFixed(2)}`).toBeLessThan(200));
        fine.forEach((q, i) => expect(dist(q, now[i]!), `joint ${i} within the frame at ${t.toFixed(2)}`).toBeLessThan(20));
        if (prevStep && prev) step.forEach((d, i) => expect(dist(d, prevStep![i]!), `joint ${i} speed change at ${t.toFixed(2)}`).toBeLessThan(120));
        const [pa, pb] = [poseAt(t, BEAR), poseAt(t + FRAME, BEAR)];
        for (const k of SMOOTH_KEYS) expect(Math.abs(pb[k] - pa[k]), `${k} at ${t.toFixed(2)}`).toBeLessThan(cap(k));
      }
      prev = now;
      prevStep = underPoof(t) ? null : step;
    }
  });

  it('holds every joint inside its limits in every frame of the story (1/30 s)', () => {
    const boneLimits = new Map(BONES.map((b) => [b.name, b]));
    for (let t = 0; t < LOOP_S; t += FRAME) {
      const p = poseAt(t, BEAR);
      for (const [k, [lo, hi]] of Object.entries(LIMITS) as [PoseKey, readonly [number, number]][]) {
        expect(p[k], `${k} at ${t.toFixed(2)}`).toBeGreaterThanOrEqual(lo - 1e-9);
        expect(p[k], `${k} at ${t.toFixed(2)}`).toBeLessThanOrEqual(hi + 1e-9);
      }
      // and the bones the channels drive stay inside the bones' own limits (no clamping needed)
      for (const [name, bp] of Object.entries(bonePose(p))) {
        const def = boneLimits.get(name)!;
        if (bp?.rot !== undefined && def.min !== undefined) expect(bp.rot, `${name} at ${t.toFixed(2)}`).toBeGreaterThanOrEqual(def.min - 1e-9);
        if (bp?.rot !== undefined && def.max !== undefined) expect(bp.rot, `${name} at ${t.toFixed(2)}`).toBeLessThanOrEqual(def.max + 1e-9);
        if (bp?.pitch !== undefined && def.pitchMax !== undefined) expect(bp.pitch, `${name} pitch at ${t.toFixed(2)}`).toBeLessThanOrEqual(def.pitchMax + 1e-9);
      }
    }
  });

  it('keeps every bone its length in every frame', () => {
    for (let t = 0; t < LOOP_S; t += 0.1) {
      const sk = solveBear(poseAt(t, BEAR));
      for (const [i, def] of BONES.entries()) expect(dist(sk.bones[i]!.head, sk.bones[i]!.tail), def.name).toBeCloseTo(def.length * Math.abs(sk.bones[i]!.k), 6);
      for (const side of SIDES) {
        expect(dist(sk.by(boneOf(side, 'humerus')).tail, sk.by(boneOf(side, 'forearm')).head)).toBeLessThan(1e-6);
        expect(dist(sk.by(boneOf(side, 'forearm')).tail, sk.by(boneOf(side, 'paw')).head)).toBeLessThan(1e-6);
      }
    }
  });

  it('follows the scapulohumeral rhythm: the scapula turns 1 deg per 2 past ~60 deg of raise, so overhead arms lift the shoulders', () => {
    const deg = Math.PI / 180;
    expect(scapulaTurn(50 * deg)).toBe(0);
    expect(scapulaTurn(170 * deg) - scapulaTurn(130 * deg)).toBeCloseTo(20 * deg, 6);
    for (let t = 0; t < LOOP_S; t += 0.2) {
      const p = poseAt(t, BEAR);
      const bp = bonePose(p);
      for (const side of SIDES) {
        const e = elevation(side === 'l' ? p.lRaise : p.rRaise, side === 'l' ? p.lFwd : p.rFwd);
        expect(bp[boneOf(side, 'scapula')]!.rot!).toBeCloseTo(SIGN[side] * scapulaTurn(e), 9);
      }
    }
    // the grab's shoulders sit well above the hanging arms' (dopey), and out
    for (const side of SIDES) {
      const up = armJoints(KEY_POSES.grab, side).s;
      const down = armJoints(KEY_POSES.dopey, side).s;
      expect(down.y - up.y, side).toBeGreaterThan(50);
      expect(Math.abs(up.x), side).toBeGreaterThan(Math.abs(down.x));
    }
  });

  it('never bends an elbow the wrong way: flexion stays 0-150 deg and, bent in the picture, the elbow points out or down (outside the poofs\' smoke)', () => {
    for (let t = 0; t < LOOP_S; t += FRAME) {
      if (underPoof(t)) continue;
      const p = poseAt(t, BEAR);
      for (const side of SIDES) {
        const flex = side === 'l' ? p.lElbow : p.rElbow;
        const plane = side === 'l' ? p.lPlane : p.rPlane;
        const fwd = side === 'l' ? p.lFwd : p.rFwd;
        expect(flex).toBeGreaterThanOrEqual(0);
        if (flex < 0.45 || Math.sin(plane) > 0.3 || fwd > 0.35) continue;
        const j = armJoints(p, side);
        const d = sub(j.w, j.s);
        const n = pt(-d.y, d.x);
        const out = pt(side === 'l' ? -1 : 1, 1);
        const towardOut = n.x * out.x + n.y * out.y > 0 ? n : pt(-n.x, -n.y);
        const e = sub(j.e, j.s);
        // out of the shoulder-wrist line, or the arm's lowest point (pointing down, a scoop)
        const down = j.e.y > j.s.y && j.e.y > j.w.y;
        expect(down || e.x * towardOut.x + e.y * towardOut.y > -5, `${side} elbow at ${t.toFixed(2)}`).toBe(true);
      }
    }
  });

  it('moves the arms and the head between key poses (joint angles eased, not swapped pictures)', () => {
    const changes = BEAR_TRACK.slice(1).map(([at]) => at);
    for (const at of changes) {
      const before = poseAt(at - 0.02, BEAR);
      const mid = poseAt(at + 0.12, BEAR);
      const after = poseAt(at + 0.8, BEAR);
      const between = (k: PoseKey): boolean => Math.abs(mid[k] - before[k]) > 1e-3 && Math.abs(mid[k] - after[k]) > 1e-3;
      expect(['lRaise', 'rRaise', 'lElbow', 'rElbow'].some((k) => between(k as PoseKey)), `arms at ${at}`).toBe(true);
    }
  });

  it('brings the arms down from the hold on arcs inside the frame (3.9-4.6 s): elbows with their fur and paws within x 40-1040', () => {
    for (let t = 3.9; t <= 5.2; t += FRAME / 2) {
      const p = poseAt(t, BEAR);
      for (const side of SIDES) {
        const j = armJoints(p, side);
        const e = toWorld(p, j.e);
        const paw = toWorld(p, j.p);
        expect(e.x - 100, `${side} elbow at ${t.toFixed(2)}`).toBeGreaterThanOrEqual(FRAME_X[0]);
        expect(e.x + 100, `${side} elbow at ${t.toFixed(2)}`).toBeLessThanOrEqual(FRAME_X[1]);
        expect(paw.x - PAW_R * 0.8, `${side} paw at ${t.toFixed(2)}`).toBeGreaterThanOrEqual(FRAME_X[0]);
        expect(paw.x + PAW_R * 0.8, `${side} paw at ${t.toFixed(2)}`).toBeLessThanOrEqual(FRAME_X[1]);
      }
    }
  });

  it('gives the holy salmon\'s light to his face only while it lies on his head, and drowns its glow in the river', () => {
    expect(poseAt(10, BEAR).gild).toBe(0);
    expect(poseAt(12.4, BEAR).gild).toBeCloseTo(1, 6);
    expect(poseAt(16, BEAR).gild).toBe(0);
    const onHead = salmonAt(12.4)!;
    expect(aboveWater(onHead)).toBe(1);
    // as it slides into the river its light dims (the glow drowns)
    let least = 1;
    for (let t = SALMON.slide; t < SALMON.gone; t += 0.01) least = Math.min(least, aboveWater(salmonAt(t)!));
    expect(least).toBeLessThan(0.75);
    expect(salmonAt(SALMON.gone - 0.01)!.y).toBeGreaterThan(WATERLINE - 40);
  });

  it('keeps the fish face changing smoothly from frame to frame', () => {
    for (let t = 0; t < LOOP_S; t += FRAME) {
      const a = fishFaceAt(t, 0);
      const b = fishFaceAt(t + FRAME, 0);
      for (const k of ['eyeOpen', 'browTilt', 'brow', 'smile', 'closed', 'wink'] as const) expect(Math.abs(b[k] - a[k]), `${k} at ${t.toFixed(2)}`).toBeLessThan(0.55);
    }
  });

  it('holds the fish in the grab pose: paws below or beside its mid-line, one on the tail root, none over its eyes or mouth', () => {
    for (const t of [0, 0.3, 1.2, 2.5, 3.9, 17.7, 17.97]) {
      for (const talking of [false, true]) {
        const pose = poseAt(t, BEAR);
        const fish = fishPlaceAt(t, talking, BEAR);
        expect(fish.held).toBe(true);
        const k = fish.width / FISH_UNITS;
        const paws = (['l', 'r'] as const).map((s) => toWorld(pose, armJoints(pose, s).p));
        for (const p of paws) {
          const local = inFish(fish, p);
          expect(local.y > BODY_HALF * 0.5 || local.x > TAIL_ROOT.x - 60, `paw at ${t}: ${local.x.toFixed(0)},${local.y.toFixed(0)}`).toBe(true);
        }
        expect(Math.min(...paws.map((p) => dist(p, fishToWorld(fish, TAIL_ROOT)))), `tail root at ${t}`).toBeLessThan(PAW_R * 1.2);
        const eyeR = EYE_R * 1.1 * k;
        // the eyes, and the mouth down to the bottom of its widest open
        for (const eye of [EYE_NEAR, EYE_FAR, MOUTH_AT, pt(MOUTH_AT.x, MOUTH_AT.y + 90)]) {
          const e = fishToWorld(fish, eye);
          for (const p of paws) expect(dist(p, e), `face at ${t}`).toBeGreaterThan(PAW_R + eyeR);
        }
      }
    }
  });

  it('stages the grab as an overhead hold: elbows out beside his head, forearms up clear of his face, paws above it', () => {
    for (const t of [0, 1.2, 3.9, 17.7, 17.97]) {
      const pose = poseAt(t, BEAR);
      const head = toWorld(pose, headCentre(pose));
      for (const side of ['l', 'r'] as const) {
        const j = armJoints(pose, side);
        const [e, w, p] = [toWorld(pose, j.e), toWorld(pose, j.w), toWorld(pose, j.p)];
        // the elbow beside the head, outside its outline; the paw above the top of his head
        expect(Math.abs(e.x - head.x), `${side} elbow at ${t}`).toBeGreaterThan(200);
        expect(p.y, `${side} paw at ${t}`).toBeLessThan(head.y - 260);
        // the forearm rises (more up than across) and never comes over his face (eyes, brows, muzzle within ~190 px)
        expect(e.y - w.y, `${side} forearm at ${t}`).toBeGreaterThan(Math.abs(w.x - e.x) * 0.6);
        for (let u = 0; u <= 1; u += 0.1) {
          const q = pt(e.x + (w.x - e.x) * u, e.y + (w.y - e.y) * u);
          expect(dist(q, head), `${side} forearm over the face at ${t}`).toBeGreaterThan(190 + 70);
        }
      }
    }
  });

  it('holds a bigger fish in frame 1, its head end tipped down towards his mouth', () => {
    const fish = fishPlaceAt(0, false, BEAR);
    expect(fish.width).toBeGreaterThan(1.3 * HOLD.width);
    expect(fishToWorld(fish, MOUTH_AT).y).toBeGreaterThan(fishToWorld(fish, TAIL_ROOT).y);
    // the whole fish (nose to tail tip) stays in the frame
    for (const q of [MOUTH_AT, pt(-345, 0), pt(640, 0)]) {
      const s = fishToWorld(fish, q);
      expect(s.x).toBeGreaterThan(40);
      expect(s.x).toBeLessThan(W - 40);
    }
  });

  it('opens on the hook: frame 1 is the grab, the fish above his wide-open mouth with a clear gap', () => {
    const pose = poseAt(0, BEAR);
    expect(trackAt(0).weight('grab')).toBe(1);
    expect(pose.gape).toBeGreaterThan(0.6);
    const fish = fishPlaceAt(0, false, BEAR);
    const belly = fish.y + BODY_HALF * (fish.width / FISH_UNITS);
    expect(belly).toBeLessThan(mouthWorld(pose).y - 150);
    // the fish's head end is over his mouth (within the head's width)
    expect(Math.abs(fishToWorld(fish, EYE_NEAR).x - mouthWorld(pose).x)).toBeLessThan(220);
  });

  it('catches the fish in his right paw without it crossing his face', () => {
    for (let t = CATCH_FISH.from; t < CATCH_FISH.to; t += FRAME / 4) {
      const pose = poseAt(t, BEAR);
      const fish = fishPlaceAt(t, false, BEAR);
      const head = toWorld(pose, headCentre(pose));
      for (const p of [pt(fish.x, fish.y), fishToWorld(fish, EYE_NEAR), fishToWorld(fish, MOUTH_AT)]) {
        // the face (eyes, muzzle, mouth) lies within ~180 px of the head's centre
        expect(dist(p, head), `t=${t.toFixed(3)}`).toBeGreaterThan(200);
      }
    }
    // the paw and the fish stay inside x 60-1020 on the way
    for (let t = CATCH_FISH.from; t < CATCH_FISH.to; t += FRAME / 4) {
      const pose = poseAt(t, BEAR);
      const fish = fishPlaceAt(t, false, BEAR);
      const paw = toWorld(pose, armJoints(pose, 'r').p);
      for (const x of [paw.x, fish.x]) {
        expect(x, `t=${t.toFixed(3)}`).toBeGreaterThanOrEqual(60);
        expect(x, `t=${t.toFixed(3)}`).toBeLessThanOrEqual(1020);
      }
    }
    // and it lands in the hold without a jump
    const a = fishPlaceAt(CATCH_FISH.to - 1 / 600, false, BEAR);
    const b = fishPlaceAt(CATCH_FISH.to, false, BEAR);
    expect(dist(pt(a.x, a.y), pt(b.x, b.y))).toBeLessThan(6);
  });

  it('acts each line in its pose, with the glasses only from the first wish to the third', () => {
    const mid = (i: number): number => (spokenAt(LINES[i]!).start + spokenAt(LINES[i]!).end) / 2;
    const want: readonly (readonly [number, BearKey])[] = [[mid(1), 'think'], [mid(2), 'amazed'], [mid(3), 'shocked'], [POOFS[0] + 0.5, 'smart']];
    for (const [t, k] of want) expect(trackAt(t).weight(k), `${k} at ${t}`).toBeGreaterThan(0.99);
    for (let t = 0; t < LOOP_S; t += 0.1) {
      if (underPoof(t)) continue;
      expect(poseAt(t, BEAR).glasses > 0.5, `t=${t.toFixed(1)}`).toBe(t > POOFS[0] && t < POOFS[2]);
    }
  });

  it('keeps every bubble and the credit inside y 270-1250 and the frame width', () => {
    for (const line of LINES) {
      const { box } = layoutBubble(line.words.map((w) => w.text), WIDE);
      expect(box.y, line.id).toBeGreaterThanOrEqual(TEXT_TOP);
      expect(box.y + box.h, line.id).toBeLessThanOrEqual(TEXT_BOTTOM);
      expect(box.x).toBeGreaterThanOrEqual(0);
      expect(box.x + box.w).toBeLessThanOrEqual(W);
      expect(box.y - box.h * 0.06).toBeGreaterThanOrEqual(TEXT_TOP);
    }
    expect(BUBBLE_BOX.top).toBeGreaterThanOrEqual(TEXT_TOP);
    expect(CREDIT.y - CREDIT.size).toBeGreaterThanOrEqual(TEXT_TOP);
    expect(CREDIT.y).toBeLessThanOrEqual(TEXT_BOTTOM);
  });

  it('keeps every key pose a real pose (finite numbers)', () => {
    for (const p of Object.values(KEY_POSES) as BearPose[]) for (const k of POSE_KEYS) expect(Number.isFinite(p[k])).toBe(true);
  });
});
