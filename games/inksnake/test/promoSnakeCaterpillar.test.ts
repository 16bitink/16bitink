import { describe, expect, it } from 'vitest';
import { creditAt } from '../dev/promo/credit';
import { boilAt } from '../dev/promo/sprites';
import { project, type V3 } from '../dev/promo/titanoboa/gl/math';
import { bodyMesh, HOLD, jointAt, jointsOf, LENGTH, noseMesh, PROLEGS, puffAt, skinAt, STRIDE } from '../dev/promo/snakecaterpillar/model';
import { KEY_WORDS, LINE_WORDS, lineAt, LINES, MAX_LETTERS, MAX_WORDS, SOUNDS } from '../dev/promo/snakecaterpillar/script';
import { AT, birdAt, BONK, cameraAt, CUT, eyePoint, eyesOpen, FREEZE, HANG, LOOP_S, poseAt, puffing, REST, shadowAt, shotAt, wrap } from '../dev/promo/snakecaterpillar/story';
import { WORDS } from '../dev/promo/snakecaterpillar/words';

const FRAME = 1 / 30;
const FRAMES = Array.from({ length: Math.round(LOOP_S * 30) }, (_, i) => i * FRAME);
const CUTS: readonly number[] = Object.values(CUT);
const sameShot = (t: number): boolean => CUTS.every((c) => !(t < c && t + FRAME >= c));
const gap = (a: V3, b: V3): number => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]);

describe('promo short: this is NOT a snake (narrated, InkSnake)', () => {
  it('is 19.5 s, a multiple of 1.5 s, and the voice ends about 0.3 s before the loop point', () => {
    expect((LOOP_S / 1.5) % 1).toBe(0);
    expect(boilAt(LOOP_S)).toBe(boilAt(0));
    const last = WORDS[WORDS.length - 1]!;
    expect(last.text).toBe('me,');
    expect(LOOP_S - last.end).toBeGreaterThan(0.2);
    expect(LOOP_S - last.end).toBeLessThan(0.45);
  });

  it('has words in order inside the loop, and captions that cover them all within limits', () => {
    WORDS.forEach((w, i) => {
      expect(w.end, w.text).toBeGreaterThan(w.start);
      if (i > 0) expect(w.start, w.text).toBeGreaterThanOrEqual(WORDS[i - 1]!.end);
    });
    expect(LINE_WORDS.reduce((s, n) => s + n, 0)).toBe(WORDS.length);
    expect(LINES[0]!.from).toBe(0);
    expect(LINES[LINES.length - 1]!.to).toBe(LOOP_S);
    LINES.forEach((l, i) => {
      expect(l.words.length).toBeLessThanOrEqual(MAX_WORDS);
      expect(l.words.map((w) => w.text).join(' ').length).toBeLessThanOrEqual(MAX_LETTERS);
      if (i > 0) expect(l.from).toBeCloseTo(LINES[i - 1]!.to, 9);
    });
    for (const k of KEY_WORDS) expect(WORDS.some((w) => w.text === k), k).toBe(true);
    for (const t of FRAMES) expect(lineAt(t)).toBeDefined();
  });

  it('cuts only between words', () => {
    for (const c of CUTS) for (const w of WORDS) expect(c > w.start && c < w.end, `${c} cuts "${w.text}"`).toBe(false);
  });

  it('loops: pose and camera run into frame 1', () => {
    const [a, b] = [poseAt(LOOP_S - 1e-6), poseAt(0)];
    for (const k of Object.keys(b) as (keyof typeof b)[]) expect(a[k], k).toBeCloseTo(b[k], 2);
    const [p, q] = [shotAt(LOOP_S - 1e-6), shotAt(0)];
    for (const k of ['dist', 'yaw', 'pitch', 'cx', 'cy'] as const) expect(p[k], k).toBeCloseTo(q[k], 2);
    expect(gap(p.at, q.at)).toBeLessThan(1e-6);
  });

  it('frame 1: the false head fills the frame, both eyes open and inside the safe area', () => {
    const joints = jointsOf(poseAt(0));
    const eyes = ([1, -1] as const).map((s) => project(cameraAt(0), eyePoint(joints, s, 1)));
    expect(Math.abs(eyes[0]!.x - eyes[1]!.x)).toBeGreaterThan(600);
    for (const e of eyes) {
      expect(e.x).toBeGreaterThan(40);
      expect(e.x).toBeLessThan(1040);
      expect(e.y).toBeGreaterThan(270);
      expect(e.y).toBeLessThan(1250);
    }
    expect(eyesOpen(poseAt(0))).toBe(1);
  });

  it('the trick is one unbroken move: rest, hang, flip, puff', () => {
    expect(poseAt(CUT.trick).puff).toBe(0);
    expect(poseAt(CUT.trick).drop).toBeCloseTo(REST.drop, 1);
    expect(poseAt(AT.back).drop).toBeGreaterThan(60);
    expect(poseAt(AT.back).roll).toBeCloseTo(REST.roll, 5);
    expect(poseAt(AT.puffs).roll).toBeGreaterThan(70);
    expect(puffing(AT.puffs)).toBe(0);
    expect(puffing(AT.end + 0.3)).toBeCloseTo(1, 1);
    expect(eyesOpen(poseAt(AT.flips))).toBe(0);
    for (const t of FRAMES.filter((f) => f >= CUT.trick && f + FRAME < CUT.bird)) {
      const [a, b] = [jointsOf(poseAt(t)), jointsOf(poseAt(t + FRAME))];
      expect(gap(jointAt(a, 0.5).p, jointAt(b, 0.5).p), `body at ${t.toFixed(2)}`).toBeLessThan(1);
    }
  });

  it('holds the twig with its hind legs in every pose', () => {
    const still = jointsOf(REST);
    for (const leg of PROLEGS.filter((l) => l.holds)) {
      expect(leg.s).toBeLessThan(HOLD);
      for (const t of FRAMES) expect(gap(jointAt(jointsOf(poseAt(t)), leg.s).p, jointAt(still, leg.s).p)).toBeLessThan(0.2);
    }
  });

  it('the swollen head is broader than the neck and than the head at rest', () => {
    const wide = (d: number, puff: number): number => skinAt(1 - d / LENGTH, 90, puff).side;
    expect(wide(1.75, 1)).toBeGreaterThan(1.9 * wide(2.9, 1));
    expect(wide(1.75, 1)).toBeGreaterThan(1.7 * wide(1.75, 0));
    expect(puffAt(0.5, 3)).toBeGreaterThan(puffAt(0.5, 0.2));
  });

  it('meshes hold only finite numbers', () => {
    const joints = jointsOf(HANG);
    for (const m of [bodyMesh(joints, HANG), noseMesh(joints, { ...HANG, squash: 1 })]) {
      expect(m.v.length % STRIDE).toBe(0);
      expect(m.v.every((x) => Number.isFinite(x))).toBe(true);
    }
  });

  it('the camera never jumps inside a shot', () => {
    for (const t of FRAMES.filter(sameShot)) {
      const [a, b] = [shotAt(t), shotAt(t + FRAME)];
      expect(Math.abs(Math.log(b.dist / a.dist)), `zoom at ${t.toFixed(2)}`).toBeLessThan(0.4);
    }
  });

  it('something scares it as he says so; the bird freezes in the air and creeps off', () => {
    expect(shadowAt(AT.scares)).not.toBeNull();
    expect(shadowAt(CUT.trick)).toBeNull();
    expect(BONK).toBeGreaterThan(AT.strikes);
    const held = birdAt((FREEZE.from + FREEZE.to) / 2)!;
    expect(held.lift).toBeGreaterThan(60);
    expect(held.alarm).toBe(1);
    expect(birdAt(CUT.face - 0.02)!.x).toBeLessThan(held.x - 100);
    expect(birdAt(1)).toBeNull();
  });

  it('keeps the credit out of the hook and gone before the loop point, and its sounds inside the loop', () => {
    expect(creditAt(LOOP_S * 0.4 - 0.01, LOOP_S)).toBe(0);
    expect(creditAt(LOOP_S - 0.6, LOOP_S)).toBe(0);
    expect(wrap(LOOP_S + 0.5)).toBeCloseTo(0.5, 9);
    for (const c of SOUNDS) {
      expect(c.t).toBeGreaterThanOrEqual(0);
      expect(c.t).toBeLessThan(LOOP_S);
    }
  });
});
