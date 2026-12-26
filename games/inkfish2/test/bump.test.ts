import { describe, expect, it } from 'vitest';
import { BIOMES } from '../src/engine/biomes';
import { apart, bodyOf } from '../src/logic/bodies';
import { bounced, flierBody, LEAST, settle, solidOf, STILL, type Sway } from '../src/logic/bump';
import { sizeOf } from '../src/logic/growth';
import { FLIER_BODIES, type FlierName } from '../src/play/flierBodies';

const NAMES = Object.keys(FLIER_BODIES) as FlierName[];
const wideOf = (name: FlierName): number => Object.values(BIOMES).flatMap((b) => [b.flyer, b.raider]).find((l) => l.picture === name)!.wide;

describe('the solid part of a flying animal', () => {
  it('covers the body from the nose on, and never more than the picture', () => {
    for (const name of NAMES) {
      const s = solidOf(FLIER_BODIES[name]);
      const thick = Math.max(...FLIER_BODIES[name].body.map(([, half]) => half));
      expect(s.r).toBeGreaterThan(thick);
      expect(s.r).toBeLessThan(0.25);
      expect(s.nose).toBeCloseTo(0.5 - FLIER_BODIES[name].body[0]![0]);
      expect(s.nose - s.tail).toBeGreaterThanOrEqual(s.r * 2 - 1e-9);
      expect(s.tail).toBeGreaterThanOrEqual(-0.5);
    }
  });
  it('stops a fish from every side, whichever way it flies', () => {
    for (const name of NAMES) for (const dir of [1, -1]) {
      const wide = wideOf(name) * sizeOf(3);
      const s = solidOf(FLIER_BODIES[name]);
      const b = flierBody({ x: 10, y: 9 }, dir, 0, wide, s);
      const mid = 10 + dir * wide * ((s.nose + s.tail) / 2);
      for (const [dx, dy] of [[0, -0.3], [0, 0.3], [0.3, 0], [-0.3, 0]] as const) for (const facing of [1, -1]) {
        const you = bodyOf({ x: mid + dx, y: 9 + dy }, facing, 0, sizeOf(2));
        const by = apart(you, b);
        expect(by).toBeDefined();
        expect(apart({ ...you, x: you.x + by!.x * 1.01, y: you.y + by!.y * 1.01 }, b)).toBeUndefined();
      }
      expect(apart(bodyOf({ x: mid, y: 9 - wide }, 1, 0, sizeOf(2)), b)).toBeUndefined();
    }
  });
});

describe('a bump', () => {
  it('throws you back the way you came', () => {
    const v = bounced({ x: 0, y: 10 }, { x: 0, y: -0.2 }, { x: 0, y: 0 }, 1);
    expect(v.y).toBeLessThan(-LEAST + 1e-9);
    expect(v.y).toBeGreaterThan(-10);
    expect(v.x).toBe(0);
  });
  it('keeps the speed along it', () => {
    const v = bounced({ x: 5, y: 6 }, { x: 0, y: -0.1 }, { x: 0, y: 0 }, 1);
    expect(v.x).toBeCloseTo(5);
  });
  it('pushes you along when it flies into you', () => {
    const v = bounced({ x: 0, y: 0 }, { x: 0.1, y: 0 }, { x: 2, y: 0 }, 1);
    expect(v.x).toBeGreaterThanOrEqual(2 + LEAST);
  });
  it('leaves you alone when you are already on the way out', () => {
    const v = { x: 1, y: -9 };
    expect(bounced(v, { x: 0, y: -0.2 }, { x: 0, y: 0 }, 1)).toEqual(v);
  });
  it('does not fling you when a hunter darts past', () => {
    const v = bounced({ x: 0, y: 0 }, { x: 0.2, y: 0 }, { x: 80, y: 0 }, 1);
    expect(v.x).toBeLessThan(10);
  });
  it('lets nobody sit on its back: you slide off over the tail', () => {
    for (const dir of [1, -1]) expect(bounced({ x: 0, y: -3 }, { x: 0, y: 0.2 }, { x: dir * 2, y: 0 }, dir).x * dir).toBeLessThan(-1);
  });
  it('makes it dip and come back to rest', () => {
    let s: Sway = { y: 0, v: 3 };
    let most = 0;
    for (let i = 0; i < 60 * 4; i++) {
      s = settle(s, 1 / 60);
      most = Math.max(most, Math.abs(s.y));
    }
    expect(most).toBeGreaterThan(0.1);
    expect(most).toBeLessThan(0.6);
    expect(Math.abs(s.y)).toBeLessThan(0.01);
    expect(settle(STILL, 1 / 60)).toEqual(STILL);
  });
});
