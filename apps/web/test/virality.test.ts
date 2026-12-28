import { describe, expect, it } from 'vitest';
import { viralReport, type FirstStart, type InviteEvent, type ViralInput } from '../src/lib/virality';

const day = (n: number): Date => new Date(Date.UTC(2027, 0, 1) + n * 86_400_000);
/** Days 20 to 30, so the cohort is who was new from day 13 to day 23. */
const RANGE = { from: day(20), to: day(30) };
const start = (visitor: string, at: number): FirstStart => ({ visitor, session: `${visitor}-1`, at: day(at) });
const ev = (event: InviteEvent['event'], visitor: string, at: number, invite: string | null, session = `${visitor}-1`): InviteEvent => ({ event, visitor, session, at: day(at), invite });
const report = (input: Partial<ViralInput>) => viralReport({ range: RANGE, since: day(0), players: 0, starts: [], events: [], ...input });

describe('viralReport', () => {
  it('counts the new players each player of the cohort brought, and can pass 1', () => {
    const r = report({
      starts: [start('ana', 22), start('ben', 24), start('cy', 25)],
      events: [ev('invite_send', 'ana', 22.1, 'i-1'), ev('invite_open', 'ben', 23.99, 'i-1'), ev('invite_open', 'cy', 24.99, 'i-1')],
    });
    expect(r).toMatchObject({ kFactor: 2, cohort: { players: 1, brought: 2 }, newPlayers: 3, senders: 1, sent: 1, opened: 2, invitedNew: 2, unknownInviter: 0 });
  });

  it('gives every player the same time: friends who come later do not count toward K', () => {
    const r = report({
      starts: [start('ana', 14), start('ben', 22)],
      events: [ev('invite_send', 'ana', 14, 'i-1'), ev('invite_open', 'ben', 21.9, 'i-1')],
    });
    expect(r).toMatchObject({ kFactor: 0, cohort: { players: 2, brought: 0 }, invitedNew: 1 });
  });

  it('has no K while nobody has had the full time since invitations are counted', () => {
    const r = report({ since: day(28.5), starts: [start('ana', 22), start('ben', 29)] });
    expect(r.kFactor).toBeNull();
    expect(r.cohort.players).toBe(0);
  });

  it('leaves out players from before invitations were counted, but keeps the first sender', () => {
    const r = report({ since: day(21.5), starts: [start('old', 20), start('ana', 21.4)] });
    expect(r.cohort).toMatchObject({ from: day(21), to: day(23), players: 1 });
  });

  it('does not count your own link, or a friend who already played', () => {
    const r = report({
      starts: [start('ana', 22)],
      events: [ev('invite_send', 'ana', 22, 'i-1'), ev('invite_open', 'ana', 22.1, 'i-1'), ev('invite_open', 'old', 22.2, 'i-1'), ev('invite_join', 'old', 22.2, 'i-1')],
    });
    expect(r).toMatchObject({ kFactor: 0, opened: 1, joined: 1, invitedNew: 0 });
  });

  it('counts a typed code in the first visit as invited by somebody unknown', () => {
    const r = report({ starts: [start('ben', 25)], events: [ev('invite_join', 'ben', 25.01, null)] });
    expect(r).toMatchObject({ invitedNew: 1, unknownInviter: 1, joined: 1, opened: 0 });
  });

  it('does not credit an invitation taken in a later visit, or opened long before the first game', () => {
    const r = report({
      starts: [start('ben', 21), start('cy', 29)],
      events: [ev('invite_join', 'ben', 24, null, 'ben-2'), ev('invite_open', 'cy', 20, 'i-1', 'cy-0')],
    });
    expect(r.invitedNew).toBe(0);
  });

  it('credits a new player once, to the first link', () => {
    const r = report({
      starts: [start('ana', 21), start('bea', 21), start('cy', 23)],
      events: [ev('invite_send', 'ana', 21, 'i-a'), ev('invite_send', 'bea', 21, 'i-b'), ev('invite_open', 'cy', 22.9, 'i-b'), ev('invite_open', 'cy', 22.8, 'i-a')],
    });
    expect(r).toMatchObject({ kFactor: 0.5, cohort: { players: 2, brought: 1 }, sent: 2, senders: 2 });
  });
});
