import { expect, it } from 'vitest';
import { bend, gait, ON_GROUND, stepsFor } from '../src/logic/legs';

it('keeps a standing foot where it is while the body walks on', () => {
  const reach = 20;
  let phase = 0.05;
  let body = 0;
  const spot = body + gait(phase).ahead * reach;
  while (phase < ON_GROUND - 0.02) {
    body += 0.5;
    phase += stepsFor(0.5, reach);
    expect(gait(phase).lift).toBe(0);
    expect(body + gait(phase).ahead * reach).toBeCloseTo(spot, 5);
  }
});

it('lifts the foot only to swing it forward, without a jump at either end', () => {
  for (let p = 0; p < 2; p += 0.001) {
    expect(Math.abs(gait(p + 0.001).ahead - gait(p).ahead)).toBeLessThan(0.02);
    expect(Math.abs(gait(p + 0.001).lift - gait(p).lift)).toBeLessThan(0.02);
  }
  expect(gait(ON_GROUND + (1 - ON_GROUND) / 2).lift).toBeCloseTo(1);
  expect(gait(-0.25)).toEqual(gait(0.75));
});

it('bends the knee so both parts keep their length, and draws in a foot that is out of reach', () => {
  for (const foot of [[30, 40], [-20, 60], [0, 200], [1, 2]] as const) for (const side of [1, -1]) {
    const to = bend([0, 0], foot, 40, 60, side);
    expect(Math.hypot(...to.knee)).toBeCloseTo(40, 3);
    expect(Math.hypot(to.foot[0] - to.knee[0], to.foot[1] - to.knee[1])).toBeCloseTo(60, 3);
  }
  expect(bend([0, 0], [30, 40], 40, 60, 1).foot).toEqual([30, 40]);
});
