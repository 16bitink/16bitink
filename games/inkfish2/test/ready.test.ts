import { describe, expect, it, vi } from 'vitest';
import { HUNTS } from '../src/coop/hunts';
import { makeKeeper, type Wire } from '../src/party/keeper';
import { FIRST_MAP, MAPS } from '../src/party/maps';
import { readToPlayer, writeToHost, type ToPlayer } from '../src/party/messages';
import type { ModeId } from '../src/party/modes';
import { VERSION } from '../src/party/rules';

function room(mode: ModeId = 'hunger', size = 2) {
  const keeper = makeKeeper();
  keeper.choose(mode);
  const enter = (name: string) => {
    const got: ToPlayer[] = [];
    const wire: Wire = { send: (text) => void got.push(readToPlayer(text)!), close: vi.fn() };
    const line = keeper.greet(wire);
    const say = (m: Parameters<typeof writeToHost>[0]) => line.hear(writeToHost(m));
    say({ k: 'hello', v: VERSION, name, fish: 'ribbonfin' });
    const now = () => got.filter((m) => m.k === 'room').at(-1)!;
    return { ...line, say, now, ready: (on = true, map = now().next) => say({ k: 'ready', on, map }) };
  };
  return { keeper, enter, all: Array.from({ length: size }, (_, i) => enter(`Fish ${i}`)) };
}
const readies = (p: { now(): Extract<ToPlayer, { k: 'room' }> }) => p.now().players.map((c) => c.ready === true);

describe('ready', () => {
  it.each(['hunt', 'together', 'hunger', 'feast'] as ModeId[])('starts %s when everybody is, the host too, and not before', (mode) => {
    const { keeper, all } = room(mode, 3);
    all[1]!.ready();
    all[2]!.ready();
    expect(keeper.phase).toBe('lobby');
    expect(readies(all[0]!)).toEqual([false, true, true]);
    all[0]!.ready();
    expect(keeper.phase).toBe('play');
    expect(readies(all[0]!)).toEqual([false, false, false]);
  });
  it('can be taken back', () => {
    const { keeper, all } = room();
    all[0]!.ready();
    all[0]!.ready(false);
    all[1]!.ready();
    expect(keeper.phase).toBe('lobby');
  });
  it('is asked again when something else is picked, and a late yes to the old one does not count', () => {
    const { keeper, all } = room();
    all[1]!.ready();
    keeper.goTo(MAPS.filter((m) => !m.paid).at(-1)!.id);
    expect(readies(all[0]!)).toEqual([false, false]);
    all[1]!.ready(true, FIRST_MAP.id);
    expect(readies(all[0]!)).toEqual([false, false]);
    all[1]!.ready();
    keeper.choose('feast');
    expect(readies(all[0]!)).toEqual([false, false]);
  });
  it('does not wait for who leaves or plays alone, but does for who comes', () => {
    const { keeper, enter, all } = room('hunger', 3);
    all[0]!.ready();
    all[1]!.ready();
    const late = enter('Late');
    all[2]!.gone();
    expect(keeper.phase).toBe('lobby');
    late.say({ k: 'away', on: true });
    expect(keeper.phase).toBe('play');
  });
  it('is not enough alone', () => {
    const { keeper, all } = room('hunt', 1);
    all[0]!.ready();
    expect(keeper.phase).toBe('lobby');
  });
  it('plays the same one again when it was not finished', () => {
    const { keeper, all } = room('hunt');
    for (const p of all) p.ready();
    keeper.lobby();
    expect(all[0]!.now()).toMatchObject({ map: HUNTS[0]!.id, next: HUNTS[0]!.id });
  });
});
