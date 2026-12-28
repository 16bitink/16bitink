import { INVITE_WAYS, JOIN_WAYS, OFFER_PLACES, type InviteWay, type JoinWay } from '@16bitink/game-sdk';
import { z } from 'zod';
import { MAX_STACK } from './stackText';

/**
 * First-party analytics: what the browser may send to POST /api/events, and
 * how one batch becomes stored events. Everything here is untrusted input:
 * fields are bounded, games must be known, and timestamps come from the
 * server's clock (a client's clock only says how long ago each event was).
 */

/** A random id the browser made up: never derived from anything about the visitor. */
const Id = z.string().regex(/^[A-Za-z0-9_-]{8,64}$/);
const Game = z.string().regex(/^[a-z0-9-]{1,40}$/);
/** The browser reports play time at least every minute, so one report is never anywhere near this. */
export const MAX_PLAY_TIME_SECONDS = 600;
/** A level run longer than this is not a real one. */
const Seconds = z.number().finite().min(0).max(4 * 3600);
const Level = { level: z.string().min(1).max(40), n: z.number().int().min(1).max(500), name: z.string().max(80).optional() };
const At = z.number().finite();
/** The game's own version (its package.json), so stats can be told apart by release. */
/** The buy was for the All Games Pass (sold until November 2, 2026); `game` is the game it was offered on. Kept so old events still read. */
const Pass = { pass: z.literal(true).optional() };
const Version = { version: z.string().regex(/^[0-9A-Za-z.+-]{1,40}$/).optional() };
const Path = z.string().regex(/^\/[^\s]{0,199}$/);
/** Milliseconds, e.g. on a page or waiting for a game; a day is far longer than any real one. */
const Ms = z.number().finite().min(0).max(24 * 3600 * 1000);
/** How long the page was hidden while the game loaded; `ms` already leaves it out. Absent on older events. */
const HiddenMs = Ms.optional();
const Percent = z.number().int().min(0).max(100);
/** Longest level progress note a game may send ("size 3/4 full, finds 1/3"). */
export const PROGRESS_MAX = 60;
/** An error message as the browser gave it, trimmed by the page. */
const ErrorText = z.string().min(1).max(200);
/** The first frames of an error's stack, cleaned by the page. */
const Stack = { stack: z.string().min(1).max(MAX_STACK).optional() };
/** Where a game's load went wrong: fetching its code, starting it, or its own boot (drawing the art). */
export const LOAD_STAGES = ['download', 'mount', 'boot'] as const;
/** How the loading screen lifted: the game said it was ready, or it went quiet and the stall timer lifted it. */
export const READY_STAGES = ['ready', 'stall'] as const;
/** Which part of a home page game card was clicked: the cover, the game's name, the play button or the "About the game" link. */
export const HOME_CLICK_TARGETS = ['cover', 'title', 'play', 'about'] as const;
/** Where a buy was tapped: one of a game's own offers, the game's page on the site, the home page (the pass), or a game too old to say. */
export const BUY_PLACES = [...OFFER_PLACES, 'page', 'home', 'unknown'] as const;
/** Where a sign-in was tapped: a game's "save your progress", the site header, or "Bought it already?" on a game page; then, on the sign-in page, the way chosen. */
export const SIGN_IN_PLACES = ['save', 'header', 'restore', 'google', 'apple', 'email'] as const;
/** What the player first pressed in a level run: a finger, a mouse, a pen or a key. */
export const INPUT_KINDS = ['touch', 'mouse', 'pen', 'key'] as const;

const Event = z.discriminatedUnion('type', [
  /** `app`: opened from the home screen, as the installed app. */
  z.object({ type: z.literal('pageview'), at: At, path: Path, ref: z.string().max(100).optional(), app: z.literal(true).optional() }),
  /** A page went out of sight: how long it was on screen in all, how far down it was read, and when it finished loading (absent: it never did). */
  z.object({ type: z.literal('page_leave'), at: At, path: Path, ms: Ms, scroll: Percent, loadMs: Ms.optional() }),
  z.object({ type: z.literal('js_error'), at: At, path: Path, error: ErrorText, source: z.string().max(200).optional(), ...Stack }),
  /** "Tap to play", `ms` after the play page opened. */
  z.object({ type: z.literal('play_tap'), at: At, game: Game, ms: Ms, ...Version }),
  /** The loading screen lifted, `ms` after the tap. */
  z.object({ type: z.literal('game_ready'), at: At, game: Game, ms: Ms, stage: z.enum(READY_STAGES), hiddenMs: HiddenMs, ...Version }),
  z.object({ type: z.literal('load_fail'), at: At, game: Game, ms: Ms, stage: z.enum(LOAD_STAGES), error: ErrorText, hiddenMs: HiddenMs, ...Stack, ...Version }),
  /** The page went away while the game was still loading, `pct` of the way. */
  z.object({ type: z.literal('load_abandon'), at: At, game: Game, ms: Ms, pct: Percent, ...Version }),
  z.object({ type: z.literal('game_start'), at: At, game: Game, ...Version }),
  /** A game card on the home page was clicked; `slot` is its place in the list, 1 at the top. */
  z.object({ type: z.literal('home_click'), at: At, game: Game, target: z.enum(HOME_CLICK_TARGETS), slot: z.number().int().min(1).max(20) }),
  z.object({ type: z.literal('play_time'), at: At, game: Game, seconds: z.number().finite().min(0).max(MAX_PLAY_TIME_SECONDS), ...Version }),
  /** The steps toward a purchase: a game showed its offer, a buy or sign-in was tapped, Stripe's checkout opened or couldn't. */
  z.object({ type: z.literal('offer_view'), at: At, game: Game, where: z.enum(OFFER_PLACES), ...Version }),
  z.object({ type: z.literal('buy_click'), at: At, game: Game, where: z.enum(BUY_PLACES), signedIn: z.boolean(), ...Pass, ...Version }),
  z.object({ type: z.literal('signin_click'), at: At, game: Game.optional(), where: z.enum(SIGN_IN_PLACES) }),
  z.object({ type: z.literal('checkout_open'), at: At, game: Game, ...Pass }),
  z.object({ type: z.literal('checkout_fail'), at: At, game: Game, error: ErrorText, ...Pass }),
  /** Playing together: a link was sent, its page opened (before the game loads), or a friend's room joined. `invite`: the id in the link. */
  z.object({ type: z.literal('invite_send'), at: At, game: Game, invite: Id, by: z.enum(INVITE_WAYS), ...Version }),
  z.object({ type: z.literal('invite_open'), at: At, game: Game, invite: Id }),
  z.object({ type: z.literal('invite_join'), at: At, game: Game, invite: Id.optional(), by: z.enum(JOIN_WAYS), ...Version }),
  /** The browser installed the site as an app. */
  z.object({ type: z.literal('app_install'), at: At }),
  /** `inputs`: the page watches this run for its first press (a `level_input`), so a run without one had none. */
  z.object({ type: z.literal('level_start'), at: At, game: Game, ...Level, ...Version, inputs: z.literal(true).optional() }),
  /** The player's first press in a level run, `ms` after it started: a run without one never got going (the controls?). */
  z.object({ type: z.literal('level_input'), at: At, game: Game, ...Level, ...Version, ms: Ms, input: z.enum(INPUT_KINDS) }),
  /** A checkpoint inside a long level: how far the run has got so far, for levels that are often left without ending. */
  z.object({ type: z.literal('level_progress'), at: At, game: Game, ...Level, ...Version, seconds: Seconds, progress: z.string().min(1).max(PROGRESS_MAX) }),
  z.object({
    type: z.literal('level_end'), at: At, game: Game, ...Level, ...Version,
    result: z.enum(['win', 'lose', 'quit']), seconds: Seconds,
    score: z.number().int().min(0).max(1e9).optional(), cause: z.string().max(40).optional(),
    progress: z.string().max(PROGRESS_MAX).optional(),
  }),
]);

export const MAX_BATCH_EVENTS = 50;
export const MAX_BATCH_BYTES = 32 * 1024;

const Batch = z.object({
  visitor: Id,
  session: Id,
  /** The client's clock when it sent the batch: each event's age is `sentAt - at`. */
  sentAt: z.number().finite(),
  /** A touch screen: tells an iPad (which claims to be a Mac) from a Mac. */
  touch: z.boolean().optional(),
  /** Checked one by one below, so one bad event doesn't cost the rest of the batch. */
  events: z.array(z.unknown()).min(1).max(MAX_BATCH_EVENTS),
});

export type ClientEvent = z.infer<typeof Event>;
export type ClientBatch = Omit<z.infer<typeof Batch>, 'events'> & { readonly events: readonly ClientEvent[] };
export type EventName = ClientEvent['type'];

/**
 * Validates a raw request body. Null when the batch itself is malformed or
 * holds no valid event; invalid events inside a good batch are dropped.
 */
export function parseBatch(raw: string): ClientBatch | null {
  if (raw.length === 0 || raw.length > MAX_BATCH_BYTES) return null;
  let body: unknown;
  try {
    body = JSON.parse(raw);
  } catch {
    return null;
  }
  const parsed = Batch.safeParse(body);
  if (!parsed.success) return null;
  const events = parsed.data.events.flatMap((e) => {
    const one = Event.safeParse(e);
    return one.success ? [one.data] : [];
  });
  return events.length > 0 ? { ...parsed.data, events } : null;
}

/**
 * Reads a request body as text, giving up (null) past `maxBytes` however
 * the body is sent: a missing or false content-length doesn't get around it.
 */
export async function readBody(request: Request, maxBytes: number): Promise<string | null> {
  if (!request.body) return '';
  const reader = request.body.getReader();
  const chunks: Uint8Array[] = [];
  let size = 0;
  try {
    for (;;) {
      const { done, value } = await reader.read();
      if (done) break;
      size += value.byteLength;
      if (size > maxBytes) {
        await reader.cancel();
        return null;
      }
      chunks.push(value);
    }
  } catch {
    return null;
  }
  const bytes = new Uint8Array(size);
  chunks.reduce((at, c) => (bytes.set(c, at), at + c.byteLength), 0);
  return new TextDecoder().decode(bytes);
}

/** Who sent a batch, worked out on the server (the IP itself is never kept). */
export interface Visit {
  readonly os: string;
  readonly browser: string;
  readonly device: string;
  /** ISO country code, or null when unknown. */
  readonly country: string | null;
}

/** One stored event. Shaped like other analytics tools' events, so the data can move later. */
export interface StoredEvent extends Visit {
  readonly ts: Date;
  readonly meta: { readonly event: EventName; readonly game: string | null };
  readonly visitor: string;
  readonly session: string;
  readonly path?: string;
  readonly ref?: string;
  readonly level?: string;
  readonly n?: number;
  readonly name?: string;
  readonly result?: 'win' | 'lose' | 'quit';
  readonly seconds?: number;
  readonly score?: number;
  readonly cause?: string;
  /** How far a level's run got, in the game's words (level_end), or has got so far (level_progress). */
  readonly progress?: string;
  /** The game's version, on game events. */
  readonly version?: string;
  readonly ms?: number;
  readonly scroll?: number;
  readonly loadMs?: number;
  readonly pct?: number;
  readonly stage?: string;
  readonly error?: string;
  readonly source?: string;
  /** The first frames of the error's stack (load_fail, js_error). */
  readonly stack?: string;
  /** game_ready, load_fail: time the page was hidden while loading, already taken out of `ms`. */
  readonly hiddenMs?: number;
  /** Home page clicks: which part of the card, and the card's place in the list. */
  readonly target?: (typeof HOME_CLICK_TARGETS)[number];
  readonly slot?: number;
  /** Where an offer was shown, or a buy or sign-in tapped. */
  readonly where?: string;
  /** Whether the player was signed in when they tapped buy. */
  readonly signedIn?: boolean;
  /** Buy and checkout steps for the All Games Pass. */
  readonly pass?: true;
  /** Invitations: the id in the link, and how it was sent or the friend's room joined. */
  readonly invite?: string;
  readonly by?: InviteWay | JoinWay;
  /** A page opened as the installed app. */
  readonly app?: true;
  /** level_start: its first press is watched for. */
  readonly inputs?: true;
  /** level_input: what the player pressed first. */
  readonly input?: (typeof INPUT_KINDS)[number];
}

/** Older events than this in one batch are clamped: a tab asleep for days shouldn't rewrite history. */
const MAX_AGE_MS = 60 * 60 * 1000;

/**
 * Turns a valid batch into events to store. Drops events for games that
 * aren't playable here (`isGame`), and dates each one by the server clock.
 */
export function toStoredEvents(batch: ClientBatch, visit: Visit, nowMs: number, isGame: (slug: string) => boolean): StoredEvent[] {
  return batch.events.flatMap((e): StoredEvent[] => {
    const { type, at, game, ...props } = e as ClientEvent & { readonly game?: string };
    if (game !== undefined && !isGame(game)) return [];
    const age = Math.min(MAX_AGE_MS, Math.max(0, batch.sentAt - at));
    return [{ ...visit, ...props, ts: new Date(nowMs - age), meta: { event: type, game: game ?? null }, visitor: batch.visitor, session: batch.session }];
  });
}
