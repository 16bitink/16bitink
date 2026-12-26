import { describe, expect, it } from 'vitest';
import { LEVELS } from '../src/levels/chapters';
import { makeField } from '../src/levels/field';
import { fresh } from '../src/logic/evolve';
import { STUCK_AFTER } from '../src/logic/mission';
import type { Goal } from '../src/play/goals';
import { makeHelper } from '../src/play/helper';
import type { World } from '../src/play/world';
import * as THREE from 'three';

const level = LEVELS.find((l) => l.goal.kind === 'fry')!;
const DT = 1 / 20;

/** A level with one thing to find, and a player who stays at the start. */
function setup(step: number, giant = false) {
  const root = new THREE.Object3D();
  root.position.set(level.start[0], level.start[1], 0);
  const said: string[] = [];
  const world = {
    level, step, own: fresh(), doors: [], plates: [], ice: [], air: 0, rising: 0, grew: 0, pending: 0,
    place: { field: makeField(level) }, you: { root, shown: 1 }, say: (text: string) => said.push(text),
  } as unknown as World;
  const at = level.goal.kind === 'fry' ? level.goal.at[0]! : level.start;
  let job = 'none';
  const goal = { label: () => job, finds: () => [{ at, pic: 'fry-reef' }], ...(giant ? { giant: {} } : {}) } as unknown as Goal;
  let on = false;
  const helper = makeHelper(world, goal, { show: () => void (on = true), hide: () => void (on = false) });
  const camera = new THREE.PerspectiveCamera();
  camera.position.z = 20;
  return {
    world, said,
    moveOn: () => void (job += '+'),
    /** Plays on for some seconds, and tells whether the arrow is there. */
    wait(seconds: number, needed = true): boolean {
      for (let t = 0; t < seconds; t += DT) helper.step(DT, needed);
      helper.draw(camera, DT);
      return on;
    },
  };
}

describe('when the arrow comes', () => {
  // `helper` reads the window size to place the bubble.
  Object.assign(globalThis, { window: globalThis.window ?? { innerWidth: 1000, innerHeight: 600 } });

  it('leaves a growing fish alone, but not for long', () => {
    const s = setup(1);
    expect(STUCK_AFTER).toBeLessThanOrEqual(20);
    expect(s.wait(STUCK_AFTER - 1)).toBe(false);
    expect(s.wait(2)).toBe(true);
    expect(s.said).toEqual(['Stuck? Follow the arrow.']);
  });

  it('is there at once at full size, and stays when the job moves on', () => {
    const s = setup(level.full);
    expect(s.wait(DT)).toBe(true);
    s.moveOn();
    expect(s.wait(DT)).toBe(true);
    s.wait(5);
    expect(s.said).toEqual(['Full size! Follow the arrow.']);
  });

  it('comes with the last growth, and speaks after the ability card', () => {
    const s = setup(level.full - 1);
    expect(s.wait(1)).toBe(false);
    Object.assign(s.world, { step: level.full, grew: 1 });
    expect(s.wait(1)).toBe(true);
    expect(s.said).toEqual([]);
    Object.assign(s.world, { grew: 0 });
    s.wait(4);
    expect(s.said).toHaveLength(1);
  });

  it('does not talk over a giant', () => {
    const s = setup(level.full, true);
    expect(s.wait(5)).toBe(true);
    expect(s.said).toEqual([]);
  });

  it('goes away when the job is done', () => {
    const s = setup(level.full);
    s.wait(1);
    expect(s.wait(1, false)).toBe(false);
  });
});
