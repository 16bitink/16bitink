import { describe, expect, it, vi } from 'vitest';
import { HUNTS } from '../src/coop/hunts';
import { COOP_LEVELS } from '../src/coop/levels';
import { makeKeeper } from '../src/party/keeper';
import { readToPlayer, writeToHost, type ToPlayer } from '../src/party/messages';
import { VERSION } from '../src/party/rules';

// Every round is won at once: what counts here is what the room makes of it.
vi.mock('../src/party/sea', async (load) => {
  const real = await load<typeof import('../src/party/sea')>();
  const makeSea = (...args: Parameters<typeof real.makeSea>) => {
    const sea = real.makeSea(...args);
    return { ...sea, left: 0, get team() { return { ...sea.team!, result: 'won', view: sea.team!.view }; } };
  };
  return { ...real, makeSea };
});

function win(mode: 'hunt' | 'together', map: string) {
  const keeper = makeKeeper();
  keeper.choose(mode);
  const got: ToPlayer[] = [];
  const all = ['Coral', 'Pearl'].map((name) => {
    const line = keeper.greet({ send: (text) => void got.push(readToPlayer(text)!), close: vi.fn() });
    const say = (m: Parameters<typeof writeToHost>[0]) => line.hear(writeToHost(m));
    say({ k: 'hello', v: VERSION, name, fish: 'ribbonfin' });
    return say;
  });
  const now = () => got.filter((m) => m.k === 'room').at(-1)!;
  keeper.goTo(map);
  for (const say of all) say({ k: 'ready', on: true, map: now().next });
  for (let t = 0; t < 3; t++) keeper.tick(t * 50);
  return now();
}

describe('what a win opens', () => {
  it('opens the next puzzle after a puzzle', () => {
    const room = win('together', COOP_LEVELS[0]!.id);
    expect(room.end?.won).toBe(true);
    expect(room.players[0]!.coop).toBe(1);
  });
  it('opens no puzzles after a hunt', () => {
    const room = win('hunt', HUNTS[2]!.id);
    expect(room.end?.won).toBe(true);
    expect(room.map).toBe(HUNTS[2]!.id);
    expect(room.players[0]!.coop).toBe(0);
  });
});
