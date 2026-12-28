import type { EventName } from '../analytics';
import { lookBack, viralReport, type FirstStart, type InviteEvent, type ViralReport } from '../virality';
import { AnalyticsEvent } from './eventModel';
import type { Range } from './eventRepo';

const INVITES = ['invite_send', 'invite_open', 'invite_join'] as const satisfies readonly EventName[];

/** Each game with an invitation on record, and when its first one was. */
const invitingGames = (): Promise<{ game: string; since: Date }[]> => AnalyticsEvent.aggregate<{ game: string; since: Date }>([
  { $match: { 'meta.event': { $in: INVITES }, 'meta.game': { $ne: null } } },
  { $group: { _id: '$meta.game', since: { $min: '$ts' } } },
  { $project: { _id: 0, game: '$_id', since: 1 } },
  { $sort: { game: 1 } },
]).exec();

/** Visitors whose first start ever of `game` was in `range`. */
const firstStarts = (game: string, range: Range): Promise<FirstStart[]> => AnalyticsEvent.aggregate<FirstStart>([
  { $match: { 'meta.event': 'game_start', 'meta.game': game, ts: { $lt: range.to } } },
  // Compared field by field, so the earliest start wins and brings its visit along.
  { $group: { _id: '$visitor', first: { $min: { at: '$ts', session: '$session' } } } },
  { $match: { 'first.at': { $gte: range.from } } },
  { $project: { _id: 0, visitor: '$_id', session: '$first.session', at: '$first.at' } },
]).exec();

const inviteEvents = (game: string, range: Range): Promise<InviteEvent[]> => AnalyticsEvent.aggregate<InviteEvent>([
  { $match: { 'meta.event': { $in: INVITES }, 'meta.game': game, ts: { $gte: range.from, $lt: range.to } } },
  { $project: { _id: 0, event: '$meta.event', visitor: 1, session: 1, at: '$ts', invite: { $ifNull: ['$invite', null] } } },
]).exec();

async function playersIn(game: string, range: Range): Promise<number> {
  const [row] = await AnalyticsEvent.aggregate<{ n: number }>([
    { $match: { 'meta.event': 'game_start', 'meta.game': game, ts: { $gte: range.from, $lt: range.to } } },
    { $group: { _id: '$visitor' } },
    { $count: 'n' },
  ]).exec();
  return row?.n ?? 0;
}

export interface GameVirality extends ViralReport {
  readonly game: string;
}

/** Invitations and the K factor of every game that has them. A new game shows up with its first invitation. */
export async function viralStats(range: Range): Promise<GameVirality[]> {
  const wide = { from: lookBack(range), to: range.to };
  return Promise.all((await invitingGames()).map(async ({ game, since }) => {
    const [players, starts, events] = await Promise.all([playersIn(game, range), firstStarts(game, wide), inviteEvents(game, wide)]);
    return { game, ...viralReport({ range, since, players, starts, events }) };
  }));
}
