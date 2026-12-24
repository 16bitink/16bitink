import { BELL_GAP, BELL_MOST, LINK_KEPT, LINK_LIFE, memoryLinks, type LinkDoc, type LinkStore } from '@16bitink/inkfish2/links';
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { connectDb, disconnectDb } from '../src/lib/db/connection';
import { RoomLink } from '../src/lib/db/roomLinkModel';
import { roomLinks } from '../src/lib/db/roomLinkRepo';

// Needs a throwaway MongoDB, e.g. MONGODB_TEST_URI=mongodb://localhost:27017/16bitink_test pnpm test
const uri = process.env.MONGODB_TEST_URI;
const NOW = Date.UTC(2026, 11, 24, 12);
const push = { endpoint: 'https://fcm.googleapis.com/fcm/send/a', keys: { p256dh: 'p', auth: 'a' } };
const link = (over: Partial<LinkDoc> = {}): LinkDoc => ({ code: 'ABCDE', owner: 'me', until: NOW + LINK_LIFE, keep: NOW + LINK_KEPT, bells: 0, belled: 0, ...over });

/** The dev server's store and the site's must behave alike, so both run the same tests. */
function behaves(make: () => LinkStore): void {
  it('takes a code once', async () => {
    const s = make();
    expect(await s.create(link())).toBe(true);
    expect(await s.create(link({ owner: 'other' }))).toBe(false);
    expect(await s.find('ABCDE', NOW)).toMatchObject({ code: 'ABCDE', owner: 'me', until: NOW + LINK_LIFE, bells: 0, belled: 0 });
    expect(await s.find('XXXXX', NOW)).toBeUndefined();
  });

  it('forgets a link after its time, also before the database clears it', async () => {
    const s = make();
    await s.create(link());
    expect(await s.find('ABCDE', NOW + LINK_KEPT + 1)).toBeUndefined();
  });

  it('starts the time anew for its owner only', async () => {
    const s = make();
    await s.create(link({ bells: 4 }));
    const later = NOW + 1000;
    await s.renew('ABCDE', 'other', later);
    expect(await s.find('ABCDE', later)).toMatchObject({ until: NOW + LINK_LIFE, bells: 4 });
    await s.renew('ABCDE', 'me', later);
    expect(await s.find('ABCDE', later)).toMatchObject({ until: later + LINK_LIFE, keep: later + LINK_KEPT, bells: 0 });
  });

  it('keeps a link longer once somebody came', async () => {
    const s = make();
    await s.create(link({ keep: NOW + LINK_LIFE }));
    await s.use('ABCDE', NOW);
    expect((await s.find('ABCDE', NOW + LINK_LIFE + 1))?.keep).toBe(NOW + LINK_KEPT);
  });

  it('sets and removes the address for messages, for its owner only', async () => {
    const s = make();
    await s.create(link());
    expect(await s.bell('ABCDE', 'other', push)).toBe(false);
    expect(await s.ring('ABCDE', NOW)).toBeUndefined();
    expect(await s.bell('ABCDE', 'me', push)).toBe(true);
    expect((await s.find('ABCDE', NOW))?.push).toEqual(push);
    expect(await s.bell('ABCDE', 'me', null)).toBe(true);
    expect((await s.find('ABCDE', NOW))?.push).toBeUndefined();
  });

  it('sends one message for visitors at once, then waits', async () => {
    const s = make();
    await s.create(link({ push }));
    const got = await Promise.all([s.ring('ABCDE', NOW), s.ring('ABCDE', NOW), s.ring('ABCDE', NOW)]);
    expect(got.filter(Boolean)).toEqual([push]);
    expect(await s.ring('ABCDE', NOW + BELL_GAP - 1)).toBeUndefined();
    expect(await s.ring('ABCDE', NOW + BELL_GAP)).toEqual(push);
  });

  it('stops after enough messages and after the link’s time', async () => {
    const s = make();
    await s.create(link({ push, bells: BELL_MOST }));
    expect(await s.ring('ABCDE', NOW)).toBeUndefined();
    await s.renew('ABCDE', 'me', NOW);
    expect(await s.ring('ABCDE', NOW + LINK_LIFE + 1)).toBeUndefined();
    expect(await s.ring('ABCDE', NOW + LINK_LIFE)).toEqual(push);
  });

  it('forgets an address that is gone, not a newer one', async () => {
    const s = make();
    await s.create(link({ push }));
    await s.mute('ABCDE', 'https://fcm.googleapis.com/fcm/send/old');
    expect((await s.find('ABCDE', NOW))?.push).toEqual(push);
    await s.mute('ABCDE', push.endpoint);
    expect((await s.find('ABCDE', NOW))?.push).toBeUndefined();
  });

  it('ends a link for its owner only', async () => {
    const s = make();
    await s.create(link());
    expect(await s.end('ABCDE', 'other')).toBe(false);
    expect(await s.end('ABCDE', 'me')).toBe(true);
    expect(await s.find('ABCDE', NOW)).toBeUndefined();
  });
}

describe('room links (memory)', () => behaves(memoryLinks));

describe.skipIf(!uri)('room links (MongoDB)', () => {
  beforeAll(async () => {
    await connectDb(uri!);
    await RoomLink.syncIndexes();
  });
  beforeEach(async () => {
    await RoomLink.deleteMany({});
  });
  afterAll(async () => {
    await RoomLink.deleteMany({});
    await disconnectDb();
  });
  behaves(() => roomLinks(async () => undefined));
});
