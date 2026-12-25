import { describe, expect, it, vi } from 'vitest';
import { makeKeeper, type Wire } from '../src/party/keeper';
import { readToHost, readToPlayer, writeToHost, writeToPlayer, type ToHost, type ToPlayer } from '../src/party/messages';
import { VERSION } from '../src/party/rules';
import { makeEar, QUIET_AFTER } from '../src/party/talk';

function guest(keeper: ReturnType<typeof makeKeeper>, name: string) {
  const got: ToPlayer[] = [];
  const wire: Wire = { send: (text) => void got.push(readToPlayer(text)!), close: vi.fn() };
  const line = keeper.greet(wire);
  const say = (m: ToHost): void => line.hear(writeToHost(m));
  say({ k: 'hello', v: VERSION, name, fish: 'ribbonfin' });
  const mics = () => got.filter((m) => m.k === 'room').at(-1)!.players.map((p) => p.mic);
  return { got, say, mics, get id() { return line.id!; } };
}

describe('voices in a room', () => {
  it('start switched off, and everybody sees who switched theirs on', () => {
    const keeper = makeKeeper();
    const [a, b] = [guest(keeper, 'Ana'), guest(keeper, 'Ben')];
    expect(b.mics()).toEqual([false, false]);
    expect(keeper.hears(b.id, a.id)).toBe(false);
    a.say({ k: 'mic', on: true });
    expect(b.mics()).toEqual([true, false]);
    expect(keeper.hears(b.id, a.id)).toBe(true);
    expect(keeper.hears(a.id, b.id)).toBe(false);
    a.say({ k: 'mic', on: false });
    expect(b.mics()).toEqual([false, false]);
    expect(keeper.hears(b.id, a.id)).toBe(false);
  });
  it('do not flood the room when somebody presses like mad, and end up right', () => {
    const keeper = makeKeeper();
    const [a, b] = [guest(keeper, 'Ana'), guest(keeper, 'Ben')];
    keeper.tick(5000);
    const before = b.got.length;
    for (let i = 0; i < 41; i++) a.say({ k: 'mic', on: i % 2 === 0 });
    expect(b.got.length - before).toBeLessThanOrEqual(5);
    keeper.tick(7000);
    expect(b.mics()).toEqual([true, false]);
    a.say({ k: 'mic', on: false });
    expect(b.mics()).toEqual([false, false]);
  });
  it('never play back to the one who speaks', () => {
    const keeper = makeKeeper();
    const a = guest(keeper, 'Ana');
    a.say({ k: 'mic', on: true });
    expect(keeper.hears(a.id, a.id)).toBe(false);
  });
  it('can be switched during a round', () => {
    const keeper = makeKeeper();
    const [a, b] = [guest(keeper, 'Ana'), guest(keeper, 'Ben')];
    keeper.start();
    a.say({ k: 'mic', on: true });
    expect(b.mics()).toEqual([true, false]);
    expect(keeper.hears(b.id, a.id)).toBe(true);
  });
  it('are muted only for the one who asks', () => {
    const keeper = makeKeeper();
    const [a, b, c] = [guest(keeper, 'Ana'), guest(keeper, 'Ben'), guest(keeper, 'Cy')];
    a.say({ k: 'mic', on: true });
    b.say({ k: 'mute', id: a.id, on: true });
    expect(keeper.hears(b.id, a.id)).toBe(false);
    expect(keeper.hears(c.id, a.id)).toBe(true);
    b.say({ k: 'mute', id: a.id, on: false });
    expect(keeper.hears(b.id, a.id)).toBe(true);
    b.say({ k: 'mute', id: 999, on: true });
  });
  it('tell who talks, only when it changes, and only those with a microphone on', () => {
    const keeper = makeKeeper();
    const [a, b] = [guest(keeper, 'Ana'), guest(keeper, 'Ben')];
    a.say({ k: 'mic', on: true });
    for (const ids of [[a.id], [a.id, b.id], [a.id], []]) keeper.talking(ids);
    expect(b.got.filter((m) => m.k === 'talk')).toEqual([{ k: 'talk', ids: [a.id] }, { k: 'talk', ids: [] }]);
  });
  it('do not reach somebody who is gone', () => {
    const keeper = makeKeeper();
    const [a, b] = [guest(keeper, 'Ana'), guest(keeper, 'Ben')];
    a.say({ k: 'mic', on: true });
    const { id } = b;
    b.say({ k: 'bye' });
    expect(keeper.hears(id, a.id)).toBe(false);
  });
});

describe('messages about voices', () => {
  it('are checked', () => {
    for (const m of [{ k: 'mic', on: 1 }, { k: 'mic' }, { k: 'mute', id: -1, on: true }, { k: 'mute', id: 1 }]) expect(readToHost(JSON.stringify(m))).toBeUndefined();
    for (const ids of [[1.5], 'x', [0, 1, 2, 3, 4, 5, 6], [-1]]) expect(readToPlayer(JSON.stringify({ k: 'talk', ids }))).toBeUndefined();
    expect(readToPlayer(writeToPlayer({ k: 'talk', ids: [2] }))).toEqual({ k: 'talk', ids: [2] });
    const room = { k: 'room', you: 0, phase: 'lobby', map: 'lagoon', mode: 'feast', round: 0, result: [], players: [{ id: 0, name: 'Ana', fish: 'ribbonfin', color: 0, mic: 'yes' }] };
    expect(readToPlayer(JSON.stringify(room))).toBeUndefined();
  });
});

describe('the ear', () => {
  it('hears a voice at once and lets short pauses pass', () => {
    const ear = makeEar();
    expect(ear.talks(0.0005, 0)).toBe(false);
    expect(ear.talks(0.05, 100)).toBe(true);
    expect(ear.talks(0, 100 + QUIET_AFTER - 1)).toBe(true);
    expect(ear.talks(0, 100 + QUIET_AFTER + 1)).toBe(false);
  });
});
