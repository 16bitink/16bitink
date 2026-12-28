/**
 * The contract between the 16bit.ink website and every game.
 *
 * A game package's default export is a `GameModule`. The website's play
 * page loads it on demand, builds a `GameHost`, and calls `mount`.
 * Games never talk to the network, cookies or Stripe directly; they ask
 * the host. That keeps games portable (web, Capacitor, a dev harness).
 */

import type { InviteWay, JoinWay } from './invite';

/** Minimal storage API (a subset of `window.localStorage`). */
export interface KeyValueStore {
  getItem(key: string): string | null;
  setItem(key: string, value: string): void;
}

/**
 * Progress saved to the signed-in player's account, so it follows them
 * between devices. The website stores each game's progress as an opaque
 * JSON value; only the game knows its shape, so the game validates what it
 * loads and says how two copies combine.
 */
export interface ProgressStore {
  /**
   * The progress saved to the account, or null when there is none yet.
   * Untrusted `unknown`: games must validate it. Rejects when offline.
   */
  load(): Promise<unknown>;
  /**
   * Saves `data` to the account. If another device saved since this one
   * last loaded or saved, `merge` is called with that newer copy (untrusted)
   * and its result is saved instead, so neither device's progress is lost.
   * Rejects when offline; the game's local copy still holds the progress.
   */
  save(data: unknown, merge: (theirs: unknown) => unknown): Promise<void>;
}

/** What the website provides to a running game. */
export interface GameHost {
  /** True when the server confirmed the player owns the full game. */
  readonly unlocked: boolean;
  /**
   * Fetches the game's paid content from the server. Rejects when the
   * player is not entitled or the network fails. The payload is
   * untrusted `unknown`: games must validate it.
   */
  loadContent(): Promise<unknown>;
  /**
   * Starts the purchase flow for this game. The flow is the same for every
   * game: a signed-out player signs in (Google or email) first, then pays. Call it
   * when the player finishes the last free level (and from any unlock button).
   * `where` says which offer the player took, for the site's stats.
   */
  onBuy(where?: OfferPlace): void;
  /** True when a player is signed in, so the game can say whether buying needs a sign-in first. */
  readonly signedIn?: boolean;
  /**
   * Signs in (Google or email) so progress is saved to an account, then comes back
   * to the game; saves made signed out move to that account. Leaves the page,
   * so save first. Only offer it when `signedIn` is false, and never require it.
   */
  onSignIn?(): void;
  /** The full game's one-time price as shown to players, e.g. "$4.99". */
  readonly price?: string;
  /**
   * False where the full game can't be bought (inside the iOS app, until it
   * sells through the App Store): show no unlock offer, price or buy button
   * at all. Store review rejects a buy button that doesn't work. Undefined
   * means true. `price` is left out there too.
   */
  readonly canBuy?: boolean;
  /** Leaves the game (back to its catalog page). */
  onExit(): void;
  /** Per-browser persistence; undefined when storage is blocked. */
  readonly storage?: KeyValueStore;
  /**
   * The player's account progress; undefined when nobody is signed in.
   * Games keep their local `storage` copy too, for offline and signed-out
   * play, and merge the two when both exist.
   */
  readonly progress?: ProgressStore;
  /**
   * Local development only (DEV_ALL_LEVELS): every level the player can
   * access is playable without finishing the ones before it. Never opens
   * paid content; that still needs `unlocked`.
   */
  readonly allLevelsOpen?: boolean;
  /**
   * Local development only (DEV_ALL_LEVELS, for a signed-in admin on the
   * site): the game may show its testing cheats, such as winning a battle.
   */
  readonly cheats?: boolean;
  /**
   * Local development only (DEV_UNLOCK on localhost): the game may show its
   * developer overlays, such as an FPS meter. Never true on the live site.
   */
  readonly devTools?: boolean;
  /**
   * Records a gameplay moment for the site's own analytics. Fire and
   * forget: it never throws and never blocks the game. Absent in dev
   * harnesses and tests.
   */
  readonly track?: (event: GameEvent) => void;
  /**
   * The site's loading screen, which covers the game until it calls `ready`.
   * Absent in dev harnesses and tests: games then show their own boot screen.
   */
  readonly loading?: LoadingReporter;
  /**
   * A new chapter or level couldn't load its files. A deploy may have
   * replaced the game since the page opened: the site checks and shows a
   * Refresh button onto the new version. Call it only as a chapter or level
   * loads, never in the middle of play (a missing voice line or sound just
   * stays silent). Fire and forget, never throws; calling it again does no
   * harm. Absent in dev harnesses and tests.
   */
  readonly filesMissing?: () => void;
  /**
   * The site-wide daily level, for games that have one (InkBrick). Absent for games without a
   * daily, and in dev harnesses that don't provide it. The game never talks to the network: it
   * asks this host, which keeps plays in the browser and syncs them to the account.
   */
  readonly daily?: DailyHost;
}

/** One day of a game's daily played: what the game tells the host to save. */
export interface DailyPlay {
  /** The daily's local date, YYYY-MM-DD. */
  readonly date: string;
  readonly result: 'win' | 'lose';
  /** Time spent on the level. */
  readonly seconds: number;
  /** Seconds until the first break-in (the moment the ball got through the shell), if it did. */
  readonly breakIn?: number;
  /** Shells collected on the level. */
  readonly shells: number;
}

/** How today's players did compared with this play; percentages are whole numbers 0-100. */
export interface DailyStanding {
  /** How many players have played this date's daily. */
  readonly players: number;
  /** The percent (0–100, whole) of the other players this play broke in faster than. */
  readonly breakInBetterThan?: number;
  /** The percent (0–100, whole) of the other winners this play cleared faster than (winning plays only). */
  readonly clearBetterThan?: number;
}

/** A day the player has played, for the calendar. */
export interface DailyDay {
  readonly date: string;
  readonly result: 'win' | 'lose';
  /** Played after its date (an owner filling a missed day): the calendar outlines it. */
  readonly late: boolean;
  readonly seconds: number;
}

/** The daily level, as the host provides it. */
export interface DailyHost {
  /** The player's local date, YYYY-MM-DD. */
  today(): string;
  /** The day's level (untrusted JSON). Rejects for future dates, and for past dates unless the player owns the game. */
  load(date: string): Promise<unknown>;
  /** Saves a play (kept in the browser, synced to the account when signed in) and returns the day's standing, or null offline. */
  record(play: DailyPlay): Promise<DailyStanding | null>;
  /** This game's days played, oldest first. */
  history(): Promise<readonly DailyDay[]>;
  /** Total days played across every game's dailies (for milestones). */
  totalDays(): Promise<number>;
  /** A link that opens this date's daily with `seconds` as the time to beat. */
  challengeLink(date: string, seconds: number): string;
  /** The challenge time from the link the player opened, if any. */
  readonly challenge?: { readonly date: string; readonly seconds: number };
}

/**
 * How far a game's boot has got. The site shows it as a progress bar over
 * the game, so a game must call `ready` once its first screen is drawn,
 * also when booting fails, so the player sees the game's error message.
 */
export interface LoadingReporter {
  /** `fraction` of the boot done (0..1); `label` names the step, in the game's voice. */
  progress(fraction: number, label?: string): void;
  /** The first screen is drawn: hide the loading screen. Calling it again does nothing. */
  ready(): void;
  /**
   * Booting failed (e.g. the browser couldn't draw the art): the site records
   * `reason` in its stats. Call `ready` after it, so the player sees the
   * game's own error message. Optional, for hosts that don't record it.
   */
  failed?(reason: string): void;
}

/** Which level an event is about. `n` is its 1-based place in the game's level order (free levels first). */
export interface LevelRef {
  readonly level: string;
  readonly n: number;
  readonly name?: string;
}

export type LevelResult = 'win' | 'lose' | 'quit';

/**
 * Where a game shows the full-game offer: the screen at the end of the free
 * part, the level map, a card opened by tapping locked content, a
 * locked page of the game's guide, or a daily's end card set in a paid
 * chapter's place ("The Kelp Forest is chapter 3 of the full game").
 */
export const OFFER_PLACES = ['free_end', 'map', 'locked', 'guide', 'daily_end'] as const;
export type OfferPlace = (typeof OFFER_PLACES)[number];

export const isOfferPlace = (value: unknown): value is OfferPlace => (OFFER_PLACES as readonly unknown[]).includes(value);

/**
 * What a game reports: each level it starts, checkpoints inside long ones, how that level ended, and each
 * time it puts the full-game offer in front of the player (`offer_view`:
 * once per showing, not per frame). Games to play together also report each
 * link sent and each friend's room joined.
 */
export type GameEvent =
  | { readonly type: 'offer_view'; readonly where: OfferPlace }
  /** The player sent a link to play together; `invite` is the id in that link (see invite.ts). */
  | { readonly type: 'invite_send'; readonly invite: string; readonly by: InviteWay }
  /** The player got into a friend's room; `invite` is the id in the link they came with, if it had one. */
  | { readonly type: 'invite_join'; readonly by: JoinWay; readonly invite?: string }
  | (LevelRef & { readonly type: 'level_start' })
  /**
   * A checkpoint inside a long level (an InkHeroes day): how far the run has got so far, so the
   * site can see where players stop even when the level never ends (the tab is just closed).
   * Send it at natural milestones, not per frame.
   */
  | (LevelRef & {
      readonly type: 'level_progress';
      /** Time spent in the level so far. */
      readonly seconds: number;
      /** In the game's own short words, as for `level_end`, e.g. "day 5, 2 towns". */
      readonly progress: string;
    })
  | (LevelRef & {
      readonly type: 'level_end';
      readonly result: LevelResult;
      /** Time spent in the level. */
      readonly seconds: number;
      readonly score?: number;
      /** Why the level was lost, e.g. "eaten". */
      readonly cause?: string;
      /** How far the player got, in the game's own short words, e.g. "size 3/4 full, finds 1/3": where runs that aren't won stop. */
      readonly progress?: string;
    });

/** Returned by `mount` so the host can tear a game down cleanly. */
export interface GameHandle {
  destroy(): void;
}

export interface GameModule {
  /** The game's release, e.g. "1.2.0" (its package.json version): shown to players and sent with its stats. */
  readonly version?: string;
  /** Mounts the game into `parent`, filling it and tracking its size. */
  mount(parent: HTMLElement, host: GameHost): GameHandle;
}

/** Narrowing guard for a dynamically imported module's default export. */
export function isGameModule(value: unknown): value is GameModule {
  return typeof value === 'object' && value !== null && typeof (value as GameModule).mount === 'function';
}

export { INVITE_PARAM, INVITE_WAYS, inviteIn, JOIN_WAYS, newInvite, type InviteWay, type JoinWay } from './invite';
export { NO_SAFE_AREA, safeAreaIn, type SafeArea } from './safeArea';
export { runInSlices, yieldToBrowser, type SliceJob, type SliceOptions } from './slices';
export {
  addDays, daysBetween, eventOn, EVENT_IDS, EVENTS, isDate, missingMovingDates, MOVING_DATES, MOVING_EVENTS, nextEvent, seasonOf, SEASONS,
  type EventId, type EventInfo, type MovingEvent, type Season,
} from './calendar';
export {
  isPhone, minTextPx, PHONE_MEDIA, PHONE_SIDE, PHONE_WORLD_CSS_MIN, PIXEL_TEXT_MIN, STICK_MIN, TEXT_MIN, TOUCH, type ScreenSize,
} from './phone';
