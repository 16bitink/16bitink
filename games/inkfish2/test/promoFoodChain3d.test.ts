import { describe, expect, it } from 'vitest';
import { spotOn, type Pose } from '../dev/promo/actors';
import { BEAT, LOOP_S } from '../dev/promo/foodchain3d/beats';
import { joltAt, shotAt } from '../dev/promo/foodchain3d/camera';
import { FRIENDS, friendAt, giantAt, hunterAt, lanternAt, playerAt } from '../dev/promo/foodchain3d/story';
import { CREDIT, creditAlpha, LINE_GAP, LINE_Y, lineAlpha, LINES } from '../dev/promo/foodchain3d/words';
import { track } from '../dev/promo/timing';

const FRAME = 1 / 30;
const times = Array.from({ length: Math.round(LOOP_S / FRAME) }, (_, i) => i * FRAME);
const actors: Record<string, (t: number) => Pose | null> = { lantern: lanternAt, player: playerAt, hunter: hunterAt, giant: giantAt, ...Object.fromEntries(FRIENDS.map((f, i) => [`friend ${i}`, (t: number) => friendAt(f, t)])) };

describe('the loop', () => {
  it('lasts 12 seconds, a multiple of 1.5', () => {
    expect(LOOP_S % 1.5).toBe(0);
    expect(LOOP_S).toBe(12);
  });
  it('ends where it begins: the last instant is the first', () => {
    const end = LOOP_S - 1e-6;
    for (const [name, at] of Object.entries(actors)) {
      const [a, b] = [at(0), at(end)];
      expect(b === null, name).toBe(a === null);
      if (!a || !b) continue;
      for (const key of ['x', 'y', 'z', 'size', 'gape', 'pitch', 'swim', 'glow', 'roll'] as const) expect(b[key] ?? 0, `${name} ${key}`).toBeCloseTo(a[key] ?? 0, 2);
      expect(Math.cos(b.yaw ?? 0), `${name} yaw`).toBeCloseTo(Math.cos(a.yaw ?? 0), 2);
    }
    const [first, last] = [shotAt(0), shotAt(end)];
    first.eye.forEach((v, i) => expect(last.eye[i]).toBeCloseTo(v, 2));
    expect(last.day).toBeCloseTo(first.day, 3);
    expect(last.clock).toBeCloseTo(first.clock, 3);
    expect(last.fov).toBeCloseTo(first.fov!, 3);
    expect(joltAt(end)).toBeLessThan(0.001);
  });
  it('moves the sea’s clock back only inside the throat', () => {
    const jumps = times.slice(1).filter((t) => Math.abs(shotAt(t).clock - shotAt(t - FRAME).clock) > 0.1);
    expect(jumps).toHaveLength(1);
    expect(jumps[0]).toBeCloseTo(BEAT.engulf, 1);
  });
});

describe('the food chain', () => {
  const lips = (p: Pose): { x: number; y: number; z: number } => spotOn(p, 1.6, -0.1);
  const meals = [['lantern', 'player', BEAT.snap1], ['player', 'hunter', BEAT.snap2], ['hunter', 'giant', BEAT.snap3]] as const;
  it.each(meals)('%s is between the jaws of the %s as they close, then gone', (prey, eater, at) => {
    const [a, b] = [actors[prey]!(at - 0.1)!, actors[eater]!(at - 0.1)!];
    const mouth = lips(b);
    expect(Math.hypot(a.x - mouth.x, a.y - mouth.y)).toBeLessThan(a.size * 2 + b.size * 0.3);
    expect(b.size).toBeGreaterThan(a.size * 1.8);
    expect(actors[prey]!(at + 0.01)).toBeNull();
    expect(actors[eater]!(at)!.gape ?? 0).toBeLessThan(0.05);
  });
});

describe('the words', () => {
  it('stay in the part of the picture that apps leave free', () => {
    for (const y of [LINE_Y, LINE_Y + LINE_GAP]) {
      expect(y - 64).toBeGreaterThan(270);
      expect(y + 64).toBeLessThan(1250);
    }
  });
  it('leave the answer up, both lines whole, for at least 1.3 seconds', () => {
    const both = times.filter((t) => LINES.slice(-2).every((line) => lineAlpha(line, t) > 0.99));
    expect(both.length * FRAME).toBeGreaterThanOrEqual(1.3);
  });
  it('ask the question on frame 1, and on the last frame too', () => {
    expect(lineAlpha(LINES[0]!, 0)).toBe(1);
    expect(lineAlpha(LINES[0]!, LOOP_S - FRAME)).toBe(1);
  });
  it('show the credit from 40% until 0.6 s before the end', () => {
    expect(creditAlpha(0.4 * LOOP_S)).toBe(0);
    expect(creditAlpha(0.4 * LOOP_S + 0.5)).toBeCloseTo(CREDIT.alpha);
    expect(creditAlpha(LOOP_S - 0.6)).toBe(0);
  });
});

describe('track', () => {
  it('passes its keys, holds its ends and never overshoots', () => {
    const keys = [[0, 0], [1, 2], [2, 2], [3, 5]] as const;
    keys.forEach(([t, v]) => expect(track(keys, t)).toBeCloseTo(v));
    expect(track(keys, -1)).toBe(0);
    expect(track(keys, 9)).toBe(5);
    expect(track(keys, 1.5)).toBeCloseTo(2);
  });
});
