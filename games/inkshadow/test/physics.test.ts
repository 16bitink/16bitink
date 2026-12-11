import { describe, expect, it } from 'vitest';
import { MOVE, STEP, TILE } from '../src/sim/constants';
import { NO_INPUT } from '../src/sim/state';
import { press, settle, testLoop } from './helpers';

const ROOM = [
  '########################',
  '#......................#',
  '#......................#',
  '#......................#',
  '#......................#',
  '#......................#',
  '#......................#',
  '#......................#',
  '#......................#',
  '#.............=====....#',
  '#......................#',
  '#..S...................#',
  '########################',
];

const GAP = [
  '##############################',
  '#............................#',
  '#............................#',
  '#............................#',
  '#..S.........................#',
  '#######.................######',
  '#............................#',
  '#............................#',
  '#............................#',
  '##############################',
];

/** Highest rise (px) of Flint's feet after a jump held for `hold` steps. */
function jumpRise(hold: number, double = false): number {
  const loop = testLoop(ROOM);
  settle(loop);
  const b = loop.w.flint.body;
  const floor = b.y;
  let top = floor;
  for (let i = 0; i < 120; i++) {
    const second = double && i === 26;
    loop.step(press({ jump: i < hold || second || (double && i > 26 && i < 26 + hold) }));
    if (double && i === 25) loop.step(NO_INPUT);
    top = Math.min(top, b.y);
  }
  return floor - top;
}

describe('physics', () => {
  it('a held jump rises about 4 tiles', () => {
    const rise = jumpRise(60);
    expect(rise).toBeGreaterThan(3.8 * TILE);
    expect(rise).toBeLessThan(4.4 * TILE);
  });

  it('releasing early cuts the rising speed to 45%', () => {
    const loop = testLoop(ROOM);
    settle(loop);
    const b = loop.w.flint.body;
    loop.step(press({ jump: true }));
    loop.step(press({ jump: true }));
    const before = b.vy;
    loop.step(NO_INPUT);
    expect(b.vy).toBeCloseTo(before * MOVE.jumpCut + MOVE.gravity * STEP, 0);
    expect(jumpRise(3)).toBeLessThan(jumpRise(60) * 0.6);
  });

  it('the double jump goes higher than one jump', () => {
    expect(jumpRise(60, true)).toBeGreaterThan(jumpRise(60) + 2 * TILE);
  });

  it('coyote time: a jump just after running off a ledge still works', () => {
    const loop = testLoop(GAP);
    settle(loop);
    const f = loop.w.flint;
    let left = 0;
    for (let i = 0; i < 200 && left === 0; i++) {
      loop.step(press({ right: true }));
      if (!f.body.onGround) left = i;
    }
    for (let i = 0; i < 3; i++) loop.step(press({ right: true }));
    const yBefore = f.body.y;
    loop.step(press({ right: true, jump: true }));
    loop.step(press({ right: true, jump: true }));
    expect(f.body.vy).toBeLessThan(0);
    expect(f.body.y).toBeLessThan(yBefore);
  });

  it('no coyote jump long after leaving the ledge (only the double jump is left)', () => {
    const loop = testLoop(GAP);
    settle(loop);
    const f = loop.w.flint;
    for (let i = 0; i < 200 && f.body.onGround; i++) loop.step(press({ right: true }));
    for (let i = 0; i < Math.ceil(MOVE.coyote / STEP) + 4; i++) loop.step(press({ right: true }));
    loop.step(press({ right: true, jump: true }));
    expect(f.airJumps).toBe(0);
  });

  it('one-way platforms hold from above, let through from below, and drop with Down+Jump', () => {
    const loop = testLoop(ROOM);
    settle(loop);
    const f = loop.w.flint;
    const oy = loop.w.layout.rooms[0]!.y;
    const ox = loop.w.layout.rooms[0]!.x;
    const platformTop = (oy + 9) * TILE;
    for (let i = 0; i < 200 && f.body.x < (ox + 15) * TILE; i++) loop.step(press({ right: true }));
    for (let i = 0; i < 90; i++) loop.step(press({ jump: i < 30 }));
    expect(f.body.y + f.body.h).toBeCloseTo(platformTop, 0);
    expect(f.body.onGround).toBe(true);
    loop.step(press({ down: true, jump: true }));
    for (let i = 0; i < 60; i++) loop.step(NO_INPUT);
    expect(f.body.y + f.body.h).toBeCloseTo((oy + 12) * TILE, 0);
  });

  it('runs at 144 px/s with a short ramp', () => {
    const loop = testLoop(ROOM);
    settle(loop);
    const f = loop.w.flint;
    loop.step(press({ right: true }));
    expect(f.body.vx).toBeLessThan(MOVE.run);
    for (let i = 0; i < 6; i++) loop.step(press({ right: true }));
    expect(f.body.vx).toBeCloseTo(MOVE.run, 5);
  });

  it('a roll is invulnerable and has a cooldown', () => {
    const loop = testLoop(ROOM);
    settle(loop);
    const f = loop.w.flint;
    loop.step(press({ roll: true }));
    expect(f.roll).toBeGreaterThan(0);
    for (let i = 0; i < 25; i++) loop.step(NO_INPUT);
    loop.step(press({ roll: true }));
    expect(f.roll).toBe(0);
  });
});
