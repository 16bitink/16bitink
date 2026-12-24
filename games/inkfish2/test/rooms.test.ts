import { describe, expect, it, vi } from 'vitest';
import { makeIce } from '../server/ice';
import { LIMITS, makeRooms, ROOM_LIFE, ROOMS_EACH } from '../server/rooms';

const setup = () => {
  const rooms = makeRooms({ ice: async () => [{ urls: ['stun:x'] }], random: Math.random });
  const ask = (path: string, body: unknown = {}, now = 1000, from = 'a') => rooms.handle({ path, body, now, from });
  return { rooms, ask };
};
const opened = async (ask: ReturnType<typeof setup>['ask']): Promise<{ code: string; key: string }> => (await ask('')).body as { code: string; key: string };

describe('introducing two browsers', () => {
  it('passes the offer to the host once, and the answer back to that guest only', async () => {
    const { ask } = setup();
    const { code, key } = await opened(ask);
    expect((await ask(`/${code}/look`)).body['ice']).toBeTruthy();
    const call = (await ask(`/${code}/join`, { offer: 'hello' })).body;
    expect((await ask(`/${code}/wait`, call)).body).toEqual({});
    expect((await ask(`/${code}/calls`, { key })).body).toEqual({ calls: [{ id: call['id'], offer: 'hello' }] });
    expect((await ask(`/${code}/calls`, { key })).body).toEqual({ calls: [] });
    expect((await ask(`/${code}/answer`, { key, id: call['id'], answer: 'hi' })).status).toBe(200);
    expect((await ask(`/${code}/wait`, { id: call['id'], key: 'wrong' })).status).toBe(404);
    expect((await ask(`/${code}/wait`, call)).body).toEqual({ answer: 'hi' });
    expect((await ask(`/${code}/wait`, call)).status).toBe(404);
  });
  it('tells a guest when the room is full', async () => {
    const { ask } = setup();
    const { code, key } = await opened(ask);
    const call = (await ask(`/${code}/join`, { offer: 'x' })).body;
    await ask(`/${code}/answer`, { key, id: call['id'], refused: 'full' });
    expect((await ask(`/${code}/wait`, call)).body).toEqual({ refused: 'full' });
  });
  it('lets nobody but the host read calls, answer or close', async () => {
    const { ask, rooms } = setup();
    const { code, key } = await opened(ask);
    for (const what of ['calls', 'answer', 'close']) {
      expect((await ask(`/${code}/${what}`, { key: 'guess' })).status).toBe(403);
      expect((await ask(`/${code}/${what}`)).status).toBe(403);
    }
    expect((await ask(`/${code}/close`, { key })).status).toBe(200);
    expect(rooms.size()).toBe(0);
  });
  it('refuses nonsense', async () => {
    const { ask } = setup();
    const { code } = await opened(ask);
    expect((await ask(`/${code}/join`, { offer: 'x'.repeat(20_000) })).status).toBe(400);
    expect((await ask(`/${code}/join`, null)).status).toBe(400);
    expect((await ask(`/${code}/dance`)).status).toBe(404);
    expect((await ask('/__proto__/look')).status).toBe(404);
    expect((await ask(`/${code}/look/more`)).status).toBe(404);
  });
  it('stops an address that guesses codes or opens too many rooms, and nobody else', async () => {
    const { ask } = setup();
    const { code, key } = await opened(ask);
    for (let i = 0; i < LIMITS.miss; i++) expect((await ask('/ABCDE/calls', {}, 1000, 'b')).status).toBe(404);
    // From now on a hit looks like a miss, whatever it asks for.
    for (const what of ['look', 'join', 'calls', 'wait']) expect((await ask(`/${code}/${what}`, {}, 1000, 'b')).status).toBe(429);
    expect((await ask(`/${code}/calls`, { key }, 1000, 'b')).status).toBe(200);
    expect((await ask(`/${code}/look`)).status).toBe(200);
    expect((await ask(`/${code}/look`, {}, 70_000, 'b')).status).toBe(200);
    for (let i = 0; i < ROOMS_EACH; i++) expect((await ask('', {}, 70_000, 'c')).status).toBe(200);
    expect((await ask('', {}, 70_000, 'c')).status).toBe(503);
    for (let i = ROOMS_EACH + 1; i < LIMITS.open; i++) await ask('', {}, 70_000, 'c');
    expect((await ask('', {}, 70_000, 'c')).status).toBe(429);
    expect((await ask('', {}, 70_000, 'd')).status).toBe(200);
  });
  it('forgets a room its host left, but waits while a phone sleeps', async () => {
    const { ask } = setup();
    const { code } = await opened(ask);
    expect((await ask(`/${code}/look`, {}, ROOM_LIFE - 60_000)).status).toBe(200);
    expect((await ask(`/${code}/look`, {}, ROOM_LIFE + 20_000)).status).toBe(404);
  });
});

describe('relay servers', () => {
  const env = { TURN_KEY_ID: 'id', TURN_KEY_API_TOKEN: 'secret' };
  it('asks for none without a key', async () => {
    const ask = vi.fn();
    expect(JSON.stringify(await makeIce({}, ask)())).toContain('stun:');
    expect(ask).not.toHaveBeenCalled();
  });
  it('reuses the passwords for a while, and never hands out the key', async () => {
    const ask = vi.fn(async () => new Response(JSON.stringify({ iceServers: [{ urls: ['turn:x'], username: 'u', credential: 'c' }] }), { status: 201 }));
    let now = 0;
    const ice = makeIce(env, ask, () => now);
    expect(JSON.stringify(await ice())).not.toContain('secret');
    await ice();
    expect(ask).toHaveBeenCalledTimes(1);
    now = 40 * 60_000;
    await ice();
    expect(ask).toHaveBeenCalledTimes(2);
  });
  it('goes on without relays when the service fails', async () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => undefined);
    expect(JSON.stringify(await makeIce(env, async () => new Response('', { status: 500 }))())).toContain('stun:');
    expect(JSON.stringify(warn.mock.calls)).not.toContain('secret');
    warn.mockRestore();
  });
});
