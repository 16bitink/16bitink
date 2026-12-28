import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import type { StoredEvent } from '../src/lib/analytics';
import { connectDb, disconnectDb } from '../src/lib/db/connection';
import { AnalyticsEvent } from '../src/lib/db/eventModel';
import { recordEvents } from '../src/lib/db/eventRepo';
import { viralStats } from '../src/lib/db/inviteRepo';

// Integration test: needs a throwaway MongoDB, e.g.
// MONGODB_TEST_URI=mongodb://localhost:27017/16bitink_test pnpm test
const uri = process.env.MONGODB_TEST_URI;
// Only this file's records: other DB test files run alongside it.
const OWN = { visitor: /^iv-/ };
const GAME = 'inkfish2';
const RANGE = { from: new Date('2027-01-20T00:00:00Z'), to: new Date('2027-01-30T00:00:00Z') };

function ev(visitor: string, event: StoredEvent['meta']['event'], at: string, fields: Partial<StoredEvent> = {}, game = GAME): StoredEvent {
  return {
    ts: new Date(`2027-01-${at}:00Z`), meta: { event, game }, visitor, session: `${visitor}-${at.slice(0, 2)}`,
    os: 'iOS', browser: 'Safari', device: 'mobile', country: 'DE', ...fields,
  };
}

describe.skipIf(!uri)('invitations (MongoDB)', () => {
  beforeAll(async () => {
    await connectDb(uri!);
    await AnalyticsEvent.init();
  });
  beforeEach(async () => void (await AnalyticsEvent.deleteMany(OWN)));
  afterAll(async () => {
    await AnalyticsEvent.deleteMany(OWN);
    await disconnectDb();
  });

  it('follows a link from its sender to a new player, and tells new players from old ones', async () => {
    await recordEvents([
      // Ana sends a link: Ben is new and joins, Old played long ago.
      ev('iv-ana', 'game_start', '21T10:00'), ev('iv-ana', 'invite_send', '21T10:05', { invite: 'invite-0001', by: 'share' }),
      ev('iv-ben', 'invite_open', '21T11:00', { invite: 'invite-0001' }), ev('iv-ben', 'game_start', '21T11:01'),
      ev('iv-ben', 'invite_join', '21T11:02', { invite: 'invite-0001', by: 'link' }), ev('iv-ben', 'game_start', '25T09:00'),
      ev('iv-old', 'game_start', '02T09:00'), ev('iv-old', 'invite_open', '22T09:00', { invite: 'invite-0001' }), ev('iv-old', 'game_start', '22T09:01'),
      // Another game without invitations stays out.
      ev('iv-ana', 'game_start', '21T12:00', {}, 'inkcrab'),
    ]);
    const rows = await viralStats(RANGE);
    expect(rows.map((r) => r.game)).not.toContain('inkcrab');
    expect(rows.find((r) => r.game === GAME)).toMatchObject({
      kFactor: 0.5, cohort: { players: 2, brought: 1 }, players: 3, newPlayers: 2,
      senders: 1, sent: 1, opened: 2, joined: 1, invitedNew: 1, unknownInviter: 0,
    });
  });
});
