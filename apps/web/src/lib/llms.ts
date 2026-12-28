/**
 * /llms.txt (llmstxt.org): the site in plain Markdown for AI assistants and answer engines,
 * built from the catalog like the sitemap, so a new game or page joins it without an edit here.
 */
import { listedGames, type CatalogGame } from '../data/games';
import { listedGamesLike, ourTitle } from '../data/gamesLike';
import { FLASH_PAGE } from '../data/flashGames';
import { NO_ADS_PAGE } from '../data/noAdsGames';
import { FRIENDS_PAGE } from '../data/friendsGames';
import { HOW_ITS_DRAWN } from '../data/howItsDrawn';

const SUMMARY =
  'Small browser games, most of them drawn in a pen-and-ink style. Every game starts with a free first chapter: no download, no sign-up and no ads. The full game is a one-time purchase, never a subscription.';

const link = (title: string, path: string, site: URL, note: string): string => `- [${title}](${new URL(path, site).href}): ${note}`;

/** "Snake game. 10 levels free; full game $4.99, one-time." */
function gameNote(game: CatalogGame): string {
  const kind = game.kind ? `${game.kind[0]!.toUpperCase()}${game.kind.slice(1)}. ` : '';
  const offer = [game.demo, game.price ? `full game ${game.price}, one-time` : undefined].filter(Boolean).join('; ');
  return `${kind}${game.tagline}${offer ? ` ${offer[0]!.toUpperCase()}${offer.slice(1)}.` : ''}`;
}

export function llmsTxt(site: URL, now: Date = new Date()): string {
  const games = listedGames(now);
  const gamesLike = listedGamesLike(now);
  return [
    '# 16bit.ink',
    '',
    `> ${SUMMARY}`,
    '',
    'Each game runs full-screen in a web browser on a computer, phone or tablet. Progress saves in the browser, and signing in carries it to another device.',
    '',
    '## Games',
    '',
    ...games.map((g) => link(g.title, `/games/${g.slug}`, site, gameNote(g))),
    '',
    '## Games like older games',
    '',
    ...gamesLike.map((p) => link(`Games like ${p.classic}`, `/games-like/${p.slug}`, site, `${ourTitle(p)} and other games like ${p.classic}. ${p.description}`)),
    '',
    '## Guides',
    '',
    link(NO_ADS_PAGE.heading, '/games-without-ads', site, NO_ADS_PAGE.description),
    link(FRIENDS_PAGE.heading, '/games-to-play-with-friends', site, FRIENDS_PAGE.description),
    link(FLASH_PAGE.heading, '/flash-games', site, FLASH_PAGE.description),
    link(HOW_ITS_DRAWN.heading, '/how-its-drawn', site, HOW_ITS_DRAWN.description),
    '',
    '## Optional',
    '',
    link('About 16bit.ink', '/about', site, 'Who makes the games.'),
    link('Changelog', '/changelog', site, 'Every update to every game, newest first.'),
    '',
  ].join('\n');
}
