import { describe, expect, it } from 'vitest';
import { LINK_LIFE, memoryLinks } from '../server/links';
import { CALLS_EACH, LIMITS, makeRooms, network, ROOMS_EACH } from '../server/rooms';

function setup() {
  const rooms = makeRooms({ ice: async () => [], random: Math.random, links: memoryLinks(), page: (c) => `/#room=${c}` });
  const ask = async (path: string, body: unknown = {}, now = 1000, from = '1.1.1.1') => rooms.handle({ path, body, now, from });
  const open = async (now = 1000, from = '1.1.1.1') => (await ask('', {}, now, from)).body as { code: string; key: string; owner: string };
  return { rooms, ask, open };
}

describe('somebody who means harm', () => {
  it('is one address on a whole IPv6 network', () => {
    expect(network('2001:db8:1:2:aaaa::1')).toBe(network('2001:0DB8:1:2:ffff:1:2:3'));
    expect(network('2001:db8:1:2::1')).not.toBe(network('2001:db8:1:3::1'));
    expect(network('2001:db8::1')).toBe('2001:db8:0:0');
    expect(network('::1')).toBe('0:0:0:0');
    expect(network('::ffff:10.0.0.7')).toBe('10.0.0.7');
    expect(network('10.0.0.7')).toBe('10.0.0.7');
  });

  it('cannot open many rooms at once by asking at the same moment', async () => {
    const { rooms, ask } = setup();
    const all = await Promise.all(Array.from({ length: LIMITS.open }, () => ask('')));
    expect(all.filter((r) => r.status === 200)).toHaveLength(ROOMS_EACH);
    expect(rooms.size()).toBe(ROOMS_EACH);
  });

  it('cannot make links all day', async () => {
    const { ask } = setup();
    let made = 0;
    for (let i = 0; i < LIMITS.day + 20; i++) {
      const now = 1000 + i * 61_000;
      const r = await ask('', {}, now);
      if (r.status !== 200) continue;
      made++;
      await ask(`/${r.body['code'] as string}/close`, { key: r.body['key'] }, now);
    }
    expect(made).toBe(LIMITS.day);
  });

  it('cannot guess more codes by asking for many at the same moment', async () => {
    const { ask, open } = setup();
    const { code } = await open(1000, 'host');
    const all = await Promise.all(Array.from({ length: 100 }, (_, i) => ask(`/ZZZ${'ABCDEFGHJK'[i % 10]}${'ABCDEFGHJK'[Math.floor(i / 10)]}/look`)));
    expect(all.filter((r) => r.status === 404)).toHaveLength(LIMITS.miss);
    expect((await ask(`/${code}/look`)).status).toBe(429);
  });

  it('does not count a code that was right', async () => {
    const { ask, open } = setup();
    const { code, key } = await open(1000, 'host');
    await ask(`/${code}/close`, { key }, 1000, 'host');
    for (let i = 0; i < LIMITS.miss + 5; i++) expect((await ask(`/${code}/look`)).status).toBe(200);
  });

  it('cannot keep others out of a room', async () => {
    const { ask, open } = setup();
    const { code } = await open(1000, 'host');
    const calls = await Promise.all(Array.from({ length: 12 }, () => ask(`/${code}/join`, { offer: 'x' })));
    expect(calls.filter((r) => r.status === 200)).toHaveLength(CALLS_EACH);
    expect((await ask(`/${code}/join`, { offer: 'x' }, 1000, '2.2.2.2')).status).toBe(200);
  });

  it('loses a room taken over from its owner when the owner closes the link', async () => {
    const { ask, open } = setup();
    const { code, key, owner } = await open(1000, 'host');
    await ask(`/${code}/close`, { key }, 1000, 'host');
    const taken = (await ask(`/${code}/host`)).body as { key: string };
    expect((await ask(`/${code}/calls`, { key: taken.key })).status).toBe(200);
    expect((await ask(`/${code}/end`, { owner }, 1000, 'host')).status).toBe(200);
    expect((await ask(`/${code}/calls`, { key: taken.key })).status).toBe(404);
    expect((await ask(`/${code}/host`)).status).toBe(404);
  });
});

describe('how long a link is kept', () => {
  const later = 1000 + LINK_LIFE + 1;
  it('is forgotten after its three days when nobody came', async () => {
    const { ask, open } = setup();
    const { code } = await open();
    expect((await ask(`/${code}/look`, {}, later)).status).toBe(404);
  });
  it('stays much longer once somebody came', async () => {
    const { ask, open } = setup();
    const { code } = await open();
    await ask(`/${code}/join`, { offer: 'x' }, 1000, '2.2.2.2');
    expect((await ask(`/${code}/look`, {}, later)).status).toBe(200);
  });
});
