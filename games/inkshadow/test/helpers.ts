import type { Layout } from '../src/sim/layout';
import { Loop } from '../src/sim/loop';
import { freshProfile, type Profile } from '../src/sim/profile';
import { parseChunk } from '../src/sim/rooms/parse';
import { stampLayout } from '../src/sim/stamp';
import { NO_INPUT, type Input } from '../src/sim/state';

/** A one-room layout from ASCII rows (legend as in the room chunks). */
export function roomLayout(rows: readonly string[]): Layout {
  const chunk = parseChunk({ id: 'test', kinds: ['corridor'], rows });
  return stampLayout(1, [{ chunk, kind: 'corridor', x: 0, y: 0, depth: 0, main: true, parent: -1, used: new Set() }], [], [0], false);
}

export function testLoop(rows: readonly string[], profile: Profile = { ...freshProfile(), loopCount: 1 }): Loop {
  return new Loop(profile, { layout: roomLayout(rows), scripted: false });
}

export const press = (over: Partial<Input>): Input => ({ ...NO_INPUT, ...over });

/** Steps until the body settles on the ground. */
export function settle(loop: Loop, steps = 60): void {
  for (let i = 0; i < steps; i++) loop.step(NO_INPUT);
}
