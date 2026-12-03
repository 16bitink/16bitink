import { latestUpdate } from '../data/changelog';
import { DAILY_GAMES } from '../data/dailies';
import { findGame, homeGames, homeListings, isOut, isPurchasable, type CatalogGame, type HomeLabel } from '../data/games';
import { coverVariant } from './covers';
import { dailiesOpenSomewhere } from './dailyOpen';
import { fansOfLine } from './seo';
import { formatDay, freeLine, gameDates, gameSize } from './gameFacts';

/**
 * The 16bit.ink app's home and game screens, as data (pages/api/app/games).
 * The app draws them natively from these, so they show what the website's home
 * page and game pages show, in the same order, from the same catalog
 * (data/games.ts): a new game appears in the app on its release day, with no
 * app update.
 */

/** How a game is held on a phone: the app locks it so (tablets stay free). */
export type AppOrientation = 'any' | 'landscape' | 'portrait';

/** The home page's sticker on a top game. */
const STICKERS: Record<HomeLabel, string> = { new: 'New', popular: 'Most played' };

/** A game as a card: the home page's, and the "More games" list on a game's page. */
export interface AppGame {
  readonly slug: string;
  readonly title: string;
  readonly tagline: string;
  /** The first paragraph of its description: shown under the top games' covers. */
  readonly blurb: string;
  /** Cover art, 16:9: 640 wide for phones, 1200 for tablets. Absolute URLs. */
  readonly cover: { readonly small: string; readonly large: string } | null;
  /** "New" or "Most played" on a top game; null elsewhere. */
  readonly sticker: string | null;
  /** What plays free, as the home card says it: "10 of 100 levels free". */
  readonly free: string;
  readonly forSale: boolean;
  /** The website's price, e.g. "$4.99": the app shows the store's own price instead where it sells. */
  readonly price: string | null;
  readonly orientation: AppOrientation;
  /** The signed-in player owns the full game (the app's own cookies are the web view's). */
  readonly owned: boolean;
}

/** Today's daily on the home page: the app shows one open on the player's own date. */
export interface AppDaily {
  readonly slug: string;
  readonly title: string;
  readonly blurb: string;
  /** The first local date (YYYY-MM-DD) it is open. */
  readonly opens: string;
  readonly cover: string | null;
}

export interface AppHome {
  /** Every daily open somewhere on Earth now: the app picks one open on the phone's date. */
  readonly dailies: readonly AppDaily[];
  /** A game still new, then the most played: two at most. */
  readonly top: readonly AppGame[];
  /** "More games": a most played game that didn't fit on top, then every other listed game, newest first. */
  readonly rest: readonly AppGame[];
}

/** A game's own page. */
export interface AppGameDetails extends AppGame {
  /** "For fans of Arkanoid and Breakout." */
  readonly fansOf: string | null;
  readonly description: readonly string[];
  readonly features: readonly string[];
  readonly controls: readonly string[];
  /** Chapters (`ready` of them out) and levels, when counted. */
  readonly size: { readonly chapters: number; readonly ready: number; readonly levels: number | null } | null;
  /** "Nov 22": out on, and last changed on (null when the same day). */
  readonly released: string | null;
  readonly updated: string | null;
  /** What the free demo gives: "10 levels + daily, free". */
  readonly demo: string | null;
  /** The newest changelog entry: its day, title and first three changes. */
  readonly latest: { readonly day: string; readonly title: string; readonly changes: readonly string[] } | null;
  /** The other games, newest first. */
  readonly more: readonly AppGame[];
}

/** The site's origin and what the player owns, for one request. */
export interface AppContext {
  readonly origin: string;
  readonly owned: ReadonlySet<string>;
  readonly now: Date;
}

function coverUrl(cover: string | undefined, width: 640 | 1200, origin: string): string | null {
  if (!cover) return null;
  try {
    return new URL(coverVariant(cover, width, 'webp'), origin).toString();
  } catch {
    // A cover whose sizes aren't rendered yet: the app draws a placeholder.
    return null;
  }
}

const orientationOf = (game: CatalogGame): AppOrientation => game.orientation ?? 'any';

export function appGame(game: CatalogGame, ctx: AppContext, label?: HomeLabel): AppGame {
  const small = coverUrl(game.cover, 640, ctx.origin);
  const large = coverUrl(game.cover, 1200, ctx.origin);
  const forSale = isPurchasable(game);
  return {
    slug: game.slug,
    title: game.title,
    tagline: game.tagline,
    blurb: game.description[0] ?? '',
    cover: small && large ? { small, large } : null,
    sticker: label ? STICKERS[label] : null,
    free: forSale ? freeLine(game) : 'Free demo, full game coming soon',
    forSale,
    price: forSale ? (game.price ?? null) : null,
    orientation: orientationOf(game),
    owned: ctx.owned.has(game.slug),
  };
}

/** The home page, as the app shows it. */
export function appHome(ctx: AppContext): AppHome {
  const { top, rest } = homeListings(ctx.now);
  const dailies = dailiesOpenSomewhere(DAILY_GAMES, ctx.now, (slug) => {
    const game = findGame(slug);
    return game !== undefined && isOut(game, ctx.now);
  });
  return {
    dailies: dailies.flatMap((d) => {
      const game = findGame(d.slug);
      return game ? [{ slug: d.slug, title: game.title, blurb: d.blurb, opens: d.opens, cover: coverUrl(game.cover, 640, ctx.origin) }] : [];
    }),
    top: top.map(({ game, label }) => appGame(game, ctx, label)),
    rest: rest.map((game) => appGame(game, ctx)),
  };
}

/** A game's page, as the app shows it; null for a game that isn't out (as the website's 404). */
export function appGameDetails(slug: string, ctx: AppContext): AppGameDetails | null {
  const game = findGame(slug);
  if (!game || game.status !== 'playable') return null;
  const size = gameSize(game);
  const dates = gameDates(game, ctx.now);
  const latest = latestUpdate(game.slug);
  return {
    ...appGame(game, ctx),
    fansOf: fansOfLine(game) ?? null,
    description: game.description,
    features: game.features ?? [],
    controls: game.controls ?? [],
    size,
    released: dates.released,
    updated: dates.updated,
    demo: game.demo ?? null,
    latest: latest ? { day: formatDay(latest.date, ctx.now), title: latest.title, changes: latest.changes.slice(0, 3) } : null,
    more: homeGames(ctx.now)
      .filter((g) => g.slug !== game.slug)
      .map((g) => appGame(g, ctx)),
  };
}
