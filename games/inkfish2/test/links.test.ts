import { describe, expect, it, vi } from 'vitest';
import { BELL_GAP, BELL_MOST, LINK_KEPT, LINK_LIFE, memoryLinks } from '../server/links';
import { makeBell, readPush, type Bell } from '../server/push';
import { LIMITS, makeRooms, QUIET } from '../server/rooms';

const HOUR = 3600_000;
const push = { endpoint: 'https://fcm.googleapis.com/fcm/send/abc', keys: { p256dh: 'B'.repeat(87), auth: 'a'.repeat(22) } };

const setup = async (result: Awaited<ReturnType<Bell['send']>> = 'sent') => {
  const send = vi.fn(async () => result);
  const rooms = makeRooms({ ice: async () => [], random: Math.random, links: memoryLinks(), bell: { key: 'public', send }, page: (c) => `/#room=${c}` });
  const ask = async (path: string, body: unknown = {}, now = 0, from = 'a') => rooms.handle({ path, body, now, from });
  const { code, key, owner } = (await ask('')).body as Record<string, string>;
  return { ask, send, code: code!, key: key!, owner: owner! };
};

describe('a link that outlives its room', () => {
  it('lets the first visitor open the room hours later, and tells the owner', async () => {
    const { ask, send, code, key, owner } = await setup();
    expect((await ask(`/${code}/bell`, { owner, push })).status).toBe(200);
    await ask(`/${code}/close`, { key });
    expect((await ask(`/${code}/look`, {}, HOUR, 'b')).body).toEqual({ live: false, ice: [] });
    const opened = await ask(`/${code}/host`, {}, HOUR, 'b');
    expect(opened.body).toMatchObject({ told: true });
    expect(opened.body['until']).toBeUndefined();
    expect(send).toHaveBeenCalledExactlyOnceWith(push, expect.objectContaining({ url: `/#room=${code}` }));
    // The next one finds an open room.
    expect((await ask(`/${code}/look`, {}, HOUR + 1000, 'c')).body['live']).toBe(true);
    expect((await ask(`/${code}/host`, {}, HOUR + 1000, 'c')).status).toBe(409);
    expect((await ask(`/${code}/calls`, { key }, HOUR + 1000)).status).toBe(403);
  });
  it('is opened by one of two who come at the same moment', async () => {
    const { ask, code, key } = await setup();
    await ask(`/${code}/close`, { key });
    const both = await Promise.all(['b', 'c'].map((from) => ask(`/${code}/host`, {}, HOUR, from)));
    expect(both.map((r) => r.status).sort()).toEqual([200, 409]);
  });
  it('knows its owner, who is not told about themselves and starts the 3 days anew', async () => {
    const { ask, send, code, owner } = await setup();
    await ask(`/${code}/bell`, { owner, push });
    const back = await ask(`/${code}/host`, { owner }, 50 * HOUR);
    expect(back.body).toMatchObject({ told: false, until: 50 * HOUR + LINK_LIFE, bell: 'public', rings: true });
    expect(send).not.toHaveBeenCalled();
    expect((await ask(`/${code}/host`, {}, 100 * HOUR, 'b')).body['told']).toBe(true);
  });
  it('goes on without messages after 3 days, and is forgotten in the end', async () => {
    const { ask, send, code, owner } = await setup();
    await ask(`/${code}/bell`, { owner, push });
    expect((await ask(`/${code}/host`, {}, LINK_LIFE + 1, 'b')).body['told']).toBe(false);
    expect(send).not.toHaveBeenCalled();
    expect((await ask(`/${code}/host`, {}, LINK_LIFE + LINK_KEPT + 2, 'b')).status).toBe(404);
  });
  it('lets another one in when the host went to sleep', async () => {
    const { ask, code } = await setup();
    expect((await ask(`/${code}/host`, {}, QUIET - 1, 'b')).status).toBe(409);
    expect((await ask(`/${code}/host`, {}, QUIET + 1, 'b')).status).toBe(200);
  });
  it('is only changed or ended by its owner', async () => {
    const { ask, code, key, owner } = await setup();
    for (const owner of [undefined, 'guess', '', null, 5, 'x'.repeat(5000)]) {
      expect((await ask(`/${code}/bell`, { owner, push })).status).toBe(403);
      expect((await ask(`/${code}/end`, { owner })).status).toBe(403);
      expect((await ask(`/${code}/look`, { owner })).body['until']).toBeUndefined();
    }
    expect((await ask(`/${code}/bell`, { owner, push: { ...push, endpoint: 'http://localhost/' } })).status).toBe(400);
    expect((await ask(`/${code}/end`, { owner })).status).toBe(200);
    await ask(`/${code}/close`, { key });
    expect((await ask(`/${code}/look`)).status).toBe(404);
  });
  it('does not help somebody who guesses codes', async () => {
    const { ask, code } = await setup();
    for (let i = 0; i < LIMITS.miss; i++) expect((await ask('/ABCDE/host', {}, 0, 'x')).status).toBeGreaterThanOrEqual(404);
    for (let i = 0; i < LIMITS.miss; i++) await ask('/ABCDE/look', {}, 0, 'x');
    for (const what of ['look', 'host', 'bell', 'end']) expect((await ask(`/${code}/${what}`, {}, 0, 'x')).status).toBe(429);
  });
});

describe('messages to the owner', () => {
  it('come for a guest in a room without the owner, or when the owner looks away, and not too often', async () => {
    const { ask, send, code, key, owner } = await setup();
    await ask(`/${code}/bell`, { owner, push });
    const join = (now: number) => ask(`/${code}/join`, { offer: 'x' }, now, 'b');
    await ask(`/${code}/calls`, { key, away: false }, BELL_GAP);
    await join(BELL_GAP);
    expect(send).not.toHaveBeenCalled();
    await ask(`/${code}/calls`, { key, away: true }, BELL_GAP + 1000);
    await join(BELL_GAP + 1000);
    await join(BELL_GAP + 2000);
    expect(send).toHaveBeenCalledOnce();
    for (const at of [1.5, 2, 2.5]) await ask(`/${code}/calls`, { key, away: true }, at * BELL_GAP);
    await join(2.5 * BELL_GAP);
    expect(send).toHaveBeenCalledTimes(2);
  });
  it('stop after many, until the owner is back', async () => {
    const links = memoryLinks();
    await links.create({ code: 'AAAAA', owner: 'o', until: LINK_LIFE, keep: LINK_KEPT, bells: 0, belled: 0, push });
    let rang = 0;
    for (let i = 1; i < 60; i++) if (await links.ring('AAAAA', i * BELL_GAP)) rang++;
    expect(rang).toBe(BELL_MOST);
    await links.renew('AAAAA', 'o', 61 * BELL_GAP);
    expect(await links.ring('AAAAA', 62 * BELL_GAP)).toEqual(push);
  });
  it('end when the address is gone', async () => {
    const { ask, send, code, key, owner } = await setup('gone');
    await ask(`/${code}/bell`, { owner, push });
    await ask(`/${code}/close`, { key });
    await ask(`/${code}/host`, {}, HOUR, 'b');
    await vi.waitFor(async () => expect((await ask(`/${code}/look`, { owner }, HOUR)).body['rings']).toBe(false));
    expect(send).toHaveBeenCalledOnce();
  });
  it('only go to the push services of browsers', () => {
    expect(readPush(push)).toEqual(push);
    for (const host of ['updates.push.services.mozilla.com', 'web.push.apple.com', 'wns2-par02p.notify.windows.com']) expect(readPush({ ...push, endpoint: `https://${host}/x` })).toBeTruthy();
    for (const endpoint of ['http://fcm.googleapis.com/x', 'https://169.254.169.254/', 'https://localhost/x', 'https://fcm.googleapis.com.evil.com/x', 'https://evilpush.apple.com.x/', 'https://notpush.apple.com/', 'https://fcm.googleapis.com:8080/x', 'https://a:b@fcm.googleapis.com/x', 'x', 5, null, `https://fcm.googleapis.com/${'x'.repeat(2000)}`]) expect(readPush({ ...push, endpoint }), String(endpoint)).toBeUndefined();
    for (const keys of [null, {}, { p256dh: 'x', auth: 'y' }, { ...push.keys, auth: 5 }]) expect(readPush({ ...push, keys })).toBeUndefined();
    expect(readPush(null)).toBeUndefined();
  });
  it('need keys, and tell a dead address from a hiccup without writing it down', async () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => undefined);
    expect(makeBell({})).toBeUndefined();
    const env = { VAPID_PUBLIC_KEY: 'p', VAPID_PRIVATE_KEY: 'secret' };
    const say = { title: 't', body: 'b', url: '/' };
    const failing = (statusCode?: number) => makeBell(env, (async () => { throw Object.assign(new Error(push.endpoint), { statusCode }); }) as never)!;
    expect(await makeBell(env, (async () => ({})) as never)!.send(push, say)).toBe('sent');
    expect(await failing(410).send(push, say)).toBe('gone');
    expect(await failing(500).send(push, say)).toBe('failed');
    expect(await failing().send(push, say)).toBe('failed');
    expect(JSON.stringify(warn.mock.calls)).not.toMatch(/secret|fcm/);
    warn.mockRestore();
  });
});

describe('when the store has trouble', () => {
  it('lets people into a room that is open', async () => {
    const links = memoryLinks();
    const rooms = makeRooms({ ice: async () => [], random: Math.random, links, page: (c) => `/#room=${c}` });
    const { code } = (await rooms.handle({ path: '', body: {}, now: 0, from: 'a' })).body as { code: string };
    const down = async (): Promise<never> => { throw new Error('no database'); };
    Object.assign(links, { find: down, use: down, ring: down, renew: down });
    expect((await rooms.handle({ path: `/${code}/join`, body: { offer: 'x', owner: 'y' }, now: 0, from: 'b' })).status).toBe(200);
  });
});
