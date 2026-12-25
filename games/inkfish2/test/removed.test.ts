import { describe, expect, it, vi } from 'vitest';
import { makeKeeper } from '../src/party/keeper';
import { readToPlayer, writeToHost, type ToPlayer } from '../src/party/messages';
import { VERSION } from '../src/party/rules';

const enter = (keeper: ReturnType<typeof makeKeeper>, name: string, who: string) => {
  const heard: ToPlayer[] = [];
  const seat = keeper.greet({ send: (t) => void heard.push(readToPlayer(t)!), close: () => undefined });
  seat.hear(writeToHost({ k: 'hello', v: VERSION, name, fish: 'ribbonfin', who }));
  const room = () => heard.filter((m) => m.k === 'room').at(-1);
  return { heard, room };
};
describe('the host and the room', () => {
  it('can take somebody out, who does not get back in with that device', () => {
    vi.useFakeTimers();
    const keeper = makeKeeper();
    const host = enter(keeper, 'Ana', 'device-host');
    const ben = enter(keeper, 'Ben', 'device-ben1');
    keeper.start();
    keeper.remove(ben.room()!.you);
    expect(ben.heard.at(-1)).toEqual({ k: 'bye', why: 'removed' });
    expect(host.room()!.players.map((p) => p.name)).toEqual(['Ana']);
    expect(enter(keeper, 'Ben again', 'device-ben1').heard).toEqual([{ k: 'bye', why: 'removed' }]);
    expect(enter(keeper, 'Cleo', 'device-cleo').room()!.players).toHaveLength(2);
    keeper.remove(999);
    vi.useRealTimers();
  });
  it('swims alone in a feast until friends come, then plays what was chosen', () => {
    const keeper = makeKeeper();
    const host = enter(keeper, 'Ana', 'device-host');
    keeper.start();
    expect(host.room()).toMatchObject({ phase: 'play', mode: 'feast' });
    const ben = enter(keeper, 'Ben', 'device-ben1');
    expect(ben.room()).toMatchObject({ phase: 'play', mode: 'feast' });
    keeper.hurry(0);
    keeper.tick(0);
    keeper.tick(100);
    expect(host.room()!.phase).toBe('end');
    keeper.start();
    expect(host.room()).toMatchObject({ phase: 'play', mode: 'hunger' });
  });
});
