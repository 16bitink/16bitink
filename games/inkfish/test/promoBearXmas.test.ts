import { describe, expect, it } from 'vitest';
import { layoutBubble, type Measure } from '../dev/promo/bearfish/bubble';
import { EYE_FAR, EYE_NEAR, fishToWorld, MOUTH_AT } from '../dev/promo/bearanim/fishFace';
import { dist, pt, type Pt } from '../dev/promo/bearanim/geom';
import { POSE_KEYS, SNAP_KEYS, type BearPose, type PoseKey } from '../dev/promo/bearanim/channels';
import { headCentre, solveBear } from '../dev/promo/bearanim/skeleton';
import { clipAt, LINES, speakerEnvelope, speakerWords, spokenAt } from '../dev/promo/bearxmas/lines';
import { fishFaceAt } from '../dev/promo/bearxmas/fishface';
import { KEY_POSES, MOVE, poseAt, toWorld, trackAt, TRACK, type Speech } from '../dev/promo/bearxmas/pose';
import {
  BUBBLE_BOX, bubbleAt, bubbleWindows, CREDIT, creditAt, FISH_T, fishAt, GIFT, HEAP, heavySnowAt, LOOP_S, ORNAMENT, ORNAMENT_REST, POOF_S, POOF_TIMES,
  POOFS, shakeAt, snowedAt, TREE, treeShownAt, W,
} from '../dev/promo/bearxmas/story';

const FRAME = 1 / 30;
const TEXT_TOP = 270;
const TEXT_BOTTOM = 1250;
const WIDE: Measure = (text, size) => text.length * size * 0.5;
const BEAR: Speech = { words: speakerWords('bear'), envelope: speakerEnvelope('bear', LOOP_S) };
const ARM_CH = /^[lr](Raise|Fwd|Elbow|Plane|Wrist)$/;
const SMOOTH_KEYS = POSE_KEYS.filter((k) => !SNAP_KEYS.has(k) && !ARM_CH.test(k));
const cap = (k: PoseKey): number => (k === 'rootX' || k === 'rootY' ? 40 : 0.5);
const joints = (pose: BearPose): Pt[] => solveBear(pose).bones.flatMap((b) => [b.head, b.tail]).map((q) => toWorld(q));
const frames = (step = FRAME): number[] => Array.from({ length: Math.round(LOOP_S / step) }, (_, i) => i * step);

/** The faces on screen at t: the bear's (head and hat), the fish's while it shows. */
function facesAt(t: number): { readonly c: Pt; readonly r: number }[] {
  const pose = poseAt(t, BEAR);
  const out = [{ c: toWorld(headCentre(pose)), r: 190 }];
  const f = fishAt(t);
  if (f.alpha > 0.01) for (const p of [EYE_NEAR, EYE_FAR, MOUTH_AT]) out.push({ c: fishToWorld(f, p), r: 40 * (f.width / 600) });
  if (treeShownAt(t) && t < ORNAMENT.grabAt) {
    for (const p of [EYE_NEAR, EYE_FAR, MOUTH_AT]) out.push({ c: fishToWorld(ORNAMENT_REST, p), r: 60 * (ORNAMENT_REST.width / 600) });
  }
  return out;
}

const boxHitsCircle = (b: { x: number; y: number; w: number; h: number }, c: Pt, r: number): boolean => {
  const nx = Math.max(b.x, Math.min(c.x, b.x + b.w));
  const ny = Math.max(b.y, Math.min(c.y, b.y + b.h));
  return Math.hypot(c.x - nx, c.y - ny) < r;
};

describe('promo short: the bear and the golden fish at Christmas (bearxmas)', () => {
  it('is a loop of whole frames, a multiple of 1.5 s, about 22-25 s', () => {
    expect((LOOP_S / 1.5) % 1).toBe(0);
    expect((LOOP_S * 30) % 1).toBe(0);
    expect(LOOP_S).toBeGreaterThanOrEqual(22);
    expect(LOOP_S).toBeLessThanOrEqual(25);
  });

  it('loops seamlessly: the last frame flows into frame 1, with no Christmas leftovers at the seam', () => {
    const [a, b] = [poseAt(0, BEAR), poseAt(LOOP_S, BEAR)];
    for (const k of POSE_KEYS) expect(b[k], k).toBeCloseTo(a[k], 9);
    const last = poseAt(LOOP_S - FRAME, BEAR);
    for (const k of SMOOTH_KEYS) expect(Math.abs(last[k] - a[k]), k).toBeLessThan(cap(k));
    const ja = joints(a);
    joints(last).forEach((q, i) => expect(dist(q, ja[i]!), `joint ${i}`).toBeLessThan(30));
    // the track has settled back on the hold well before the seam
    const settled = trackAt(LOOP_S - 0.2).pose;
    for (const k of POSE_KEYS) expect(settled[k], k).toBeCloseTo(KEY_POSES.hold[k], 6);
    // the fish is in his paws on both sides, in the same place and with the same face
    const [f0, f1] = [fishAt(0), fishAt(LOOP_S - FRAME)];
    expect(f0.held && f1.held).toBe(true);
    expect(dist(pt(f0.x, f0.y), pt(f1.x, f1.y))).toBeLessThan(10);
    expect(fishFaceAt(LOOP_S, 0)).toEqual(fishFaceAt(0, 0));
    // no snow on him, no heavy snowfall, no tree, no gift or socks, no poof smoke at the seam
    for (const t of [0, LOOP_S - FRAME]) {
      expect(snowedAt(t)).toBe(0);
      expect(heavySnowAt(t)).toBe(0);
      expect(treeShownAt(t)).toBe(0);
      expect(shakeAt(t).k).toBe(0);
      expect(t >= GIFT.appear && t < GIFT.gone).toBe(false);
      expect(POOF_TIMES.some((p) => t >= p && t <= p + POOF_S)).toBe(false);
    }
    // the fish's bubble is already up at frame 1 and still up on the last frame
    expect(bubbleAt(0)?.id).toBe('notyou');
    expect(bubbleAt(0)!.alpha).toBe(1);
    expect(bubbleAt(LOOP_S - FRAME)?.id).toBe('notyou');
  });

  it('moves smoothly: no joint jumps over 150 px in a frame and no channel snaps, except under a poof or in the shake', () => {
    const quiet = (t: number): boolean => !POOF_TIMES.some((p) => t >= p && t <= p + POOF_S) && shakeAt(t).k === 0 && shakeAt(t + FRAME).k === 0;
    let prev = joints(poseAt(0, BEAR));
    let prevPose = poseAt(0, BEAR);
    for (const t of frames().slice(1)) {
      const pose = poseAt(t, BEAR);
      const js = joints(pose);
      if (quiet(t)) {
        js.forEach((q, i) => expect(dist(q, prev[i]!), `joint ${i} at ${t.toFixed(2)}`).toBeLessThan(150));
        for (const k of SMOOTH_KEYS) expect(Math.abs(pose[k] - prevPose[k]), `${k} at ${t.toFixed(2)}`).toBeLessThan(cap(k));
      }
      prev = js;
      prevPose = pose;
    }
  });

  it('plays the beats in the script order', () => {
    const order = LINES.map((l) => l.id);
    expect(order).toEqual(['notyou', 'christmas', 'fine', 'white', 'notme', 'present', 'socks', 'forever', 'merry']);
    // the clips never overlap and all end inside the loop
    LINES.forEach((l, i) => {
      if (i > 0) expect(clipAt(l).start, l.id).toBeGreaterThanOrEqual(clipAt(LINES[i - 1]!).end - 0.05);
      expect(clipAt(l).end, l.id).toBeLessThan(LOOP_S);
    });
    const end = (id: string): number => spokenAt(LINES.find((l) => l.id === id)!).end;
    const start = (id: string): number => spokenAt(LINES.find((l) => l.id === id)!).start;
    const [white, present, forever, pluck] = POOF_TIMES as [number, number, number, number];
    // each wish poofs after it is said and before the reply
    expect(white).toBeGreaterThan(end('white'));
    expect(white).toBeLessThan(start('notme'));
    expect(HEAP.land).toBeLessThan(start('notme'));
    expect(present).toBeGreaterThan(end('present'));
    expect(GIFT.land).toBeLessThan(GIFT.pop);
    expect(GIFT.socks).toBeLessThan(start('socks'));
    expect(GIFT.toss).toBeGreaterThan(end('socks'));
    expect(FISH_T.hugged).toBeLessThan(start('forever'));
    expect(forever).toBeGreaterThan(end('forever'));
    expect(TREE.from).toBeLessThan(start('merry'));
    // then he shakes the snow off, plucks the ornament, and the poof gives him back the fish
    expect(HEAP.shake).toBeGreaterThan(end('merry'));
    expect(ORNAMENT.grabAt).toBeGreaterThan(HEAP.clean);
    expect(pluck).toBeGreaterThan(ORNAMENT.grabAt);
    expect(FISH_T.back).toBeGreaterThan(pluck);
    expect(TREE.to).toBeGreaterThan(pluck);
    // the pose track is in time order, and each change is done before the next one starts
    TRACK.forEach(([at, k], i) => {
      if (i === 0) return;
      expect(at, k).toBeGreaterThan(TRACK[i - 1]![0]);
      const next = TRACK[i + 1]?.[0] ?? LOOP_S;
      expect(at + MOVE[k].d, k).toBeLessThanOrEqual(next + 1e-9);
    });
    expect([...POOFS].map((p) => p.t)).toEqual([...POOFS].map((p) => p.t).sort((x, y) => x - y));
  });

  it('keeps every bubble and the credit between y 270 and 1250, inside the frame, never over a face', () => {
    for (const line of LINES) {
      const { box } = layoutBubble(line.words.map((w) => w.text), WIDE);
      expect(box.y, line.id).toBeGreaterThanOrEqual(TEXT_TOP);
      expect(box.y + box.h, line.id).toBeLessThanOrEqual(TEXT_BOTTOM);
      expect(box.x, line.id).toBeGreaterThanOrEqual(0);
      expect(box.x + box.w, line.id).toBeLessThanOrEqual(W);
    }
    expect(BUBBLE_BOX.top).toBeGreaterThanOrEqual(TEXT_TOP);
    const creditBox = { x: CREDIT.x - 180, y: CREDIT.y - CREDIT.size, w: 360, h: CREDIT.size * 1.25 };
    expect(creditBox.y).toBeGreaterThanOrEqual(TEXT_TOP);
    expect(creditBox.y + creditBox.h).toBeLessThanOrEqual(TEXT_BOTTOM);
    for (const t of frames(0.1)) {
      const faces = facesAt(t);
      const now = bubbleAt(t);
      if (now) {
        const { box } = layoutBubble(now.words, WIDE);
        for (const f of faces) expect(boxHitsCircle(box, f.c, f.r), `bubble ${now.id} at ${t.toFixed(1)}`).toBe(false);
      }
      if (creditAt(t) > 0) for (const f of faces) expect(boxHitsCircle(creditBox, f.c, f.r), `credit at ${t.toFixed(1)}`).toBe(false);
    }
  });

  it('shows every line as a bubble while it is spoken', () => {
    const windows = bubbleWindows();
    LINES.forEach((l, i) => {
      const { start, end } = spokenAt(l);
      expect(windows[i]!.from, l.id).toBeLessThanOrEqual(start);
      expect(windows[i]!.to, l.id).toBeGreaterThanOrEqual(end);
      for (let t = start; t <= end; t += 0.05) expect(bubbleAt(t)?.id, `${l.id} at ${t.toFixed(2)}`).toBe(l.id);
      for (const w of l.words) expect(w.end, `${l.id} ${w.text}`).toBeLessThanOrEqual(l.envelope.length / 30);
    });
  });
});
