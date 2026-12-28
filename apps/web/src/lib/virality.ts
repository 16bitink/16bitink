/**
 * How far games spread by invitation. The K factor: how many new players each player brings.
 * Above 1 a game grows by itself.
 *
 * K is measured on a cohort: players who were new at least FRIEND_DAYS ago, each given the same
 * FRIEND_DAYS after their first game to bring friends. "Invited players / all players" of one
 * period can't stand in for it: that share never gets past 1, however fast a game grows.
 */

const DAY_MS = 86_400_000;
/** How long a player has to bring new ones, and an opened link to turn into a first game. */
export const FRIEND_DAYS = 7;
const FRIEND_MS = FRIEND_DAYS * DAY_MS;

export interface Range {
  readonly from: Date;
  readonly to: Date;
}

/** A visitor's first start ever of the game, and the visit it happened in. */
export interface FirstStart {
  readonly visitor: string;
  readonly session: string;
  readonly at: Date;
}

export interface InviteEvent {
  readonly event: 'invite_send' | 'invite_open' | 'invite_join';
  readonly visitor: string;
  readonly session: string;
  readonly at: Date;
  /** The id in the link; null when a room's code was typed, or the link had none. */
  readonly invite: string | null;
}

export interface ViralInput {
  /** The period reported on. Starts and events must reach back FRIEND_DAYS before it. */
  readonly range: Range;
  /** The game's first recorded invitation: earlier players could not have been counted bringing anybody. */
  readonly since: Date;
  /** Visitors who started the game in the period, new or not. */
  readonly players: number;
  readonly starts: readonly FirstStart[];
  readonly events: readonly InviteEvent[];
}

export interface ViralReport {
  /** New players brought per player of the cohort; null while the cohort is empty. */
  readonly kFactor: number | null;
  /** The new players K is measured on, and how many new players their links brought. */
  readonly cohort: { readonly from: Date; readonly to: Date; readonly players: number; readonly brought: number };
  /** The period itself, up to now. */
  readonly players: number;
  readonly newPlayers: number;
  /** Players who sent a link, and links sent. */
  readonly senders: number;
  readonly sent: number;
  /** Visitors who opened somebody else's link, and who got into a friend's room (by link or by code). */
  readonly opened: number;
  readonly joined: number;
  /** New players who came by invitation. */
  readonly invitedNew: number;
  /** Those of them whose inviter isn't known (a typed code, or an inviter without statistics): K leaves them out. */
  readonly unknownInviter: number;
}

interface Arrival {
  readonly start: FirstStart;
  /** Who brought them, when that is known. */
  readonly by: string | null;
}

const within = (at: Date, r: Range): boolean => at >= r.from && at < r.to;
const visitors = (events: readonly InviteEvent[]): number => new Set(events.map((e) => e.visitor)).size;
const startOfDay = (d: Date): Date => new Date(Math.floor(d.getTime() / DAY_MS) * DAY_MS);

/** The link or code came before the first game, or in the same visit (a code is typed inside the game). */
const ledTo = (e: InviteEvent, s: FirstStart): boolean =>
  e.session === s.session || (e.at <= s.at && s.at.getTime() - e.at.getTime() <= FRIEND_MS);

/** The new players who came by invitation. The first link with a known sender gets the credit. */
function arrivals(starts: readonly FirstStart[], came: readonly InviteEvent[], senderOf: ReadonlyMap<string, string>): Arrival[] {
  const byVisitor = Map.groupBy(came, (e) => e.visitor);
  return starts.flatMap((start) => {
    const led = (byVisitor.get(start.visitor) ?? []).filter((e) => ledTo(e, start));
    if (led.length === 0) return [];
    const known = led.filter((e) => e.invite !== null && senderOf.has(e.invite)).sort((a, b) => a.at.getTime() - b.at.getTime())[0];
    return [{ start, by: known ? senderOf.get(known.invite!)! : null }];
  });
}

export function viralReport({ range, since, players, starts, events }: ViralInput): ViralReport {
  const sends = events.filter((e) => e.event === 'invite_send' && e.invite !== null);
  const senderOf = new Map(sends.map((e) => [e.invite!, e.visitor]));
  // Opening your own link is not an invitation.
  const came = events.filter((e) => e.event !== 'invite_send' && (e.invite === null || senderOf.get(e.invite) !== e.visitor));
  const invited = arrivals(starts, came, senderOf);

  const to = new Date(range.to.getTime() - FRIEND_MS);
  const from = new Date(Math.min(to.getTime(), Math.max(range.from.getTime() - FRIEND_MS, startOfDay(since).getTime())));
  const members = new Map(starts.filter((s) => within(s.at, { from, to })).map((s) => [s.visitor, s.at.getTime()]));
  const brought = invited.filter(({ start, by }) => {
    const joined = by === null ? undefined : members.get(by);
    const after = joined === undefined ? -1 : start.at.getTime() - joined;
    return after >= 0 && after <= FRIEND_MS;
  }).length;

  const now = events.filter((e) => within(e.at, range));
  const cameNow = came.filter((e) => within(e.at, range));
  const sentNow = now.filter((e) => e.event === 'invite_send');
  const invitedNow = invited.filter((a) => within(a.start.at, range));
  return {
    kFactor: members.size > 0 ? Math.round((brought / members.size) * 100) / 100 : null,
    cohort: { from, to, players: members.size, brought },
    players,
    newPlayers: starts.filter((s) => within(s.at, range)).length,
    senders: visitors(sentNow),
    sent: new Set(sentNow.map((e) => e.invite)).size,
    opened: visitors(cameNow.filter((e) => e.event === 'invite_open')),
    joined: visitors(cameNow.filter((e) => e.event === 'invite_join')),
    invitedNew: invitedNow.length,
    unknownInviter: invitedNow.filter((a) => a.by === null).length,
  };
}

/** The earliest moment a report on `range` needs starts and events from. */
export const lookBack = (range: Range): Date => new Date(range.from.getTime() - FRIEND_MS);
