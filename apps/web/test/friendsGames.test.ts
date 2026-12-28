import { describe, expect, it } from 'vitest';
import { MAX_PLAYERS } from '../../../games/inkfish2/src/party/rules';
import { findGame, friendsGames, listedGames } from '../src/data/games';
import { FRIENDS_PAGE, FRIENDS_PICKS } from '../src/data/friendsGames';
import { GAMES_LIKE, listedGamesLike } from '../src/data/gamesLike';
import { friendsJsonLd, friendsTitle, gameJsonLd, sitemapXml } from '../src/lib/seo';

const SITE = new URL('https://16bit.ink');
const LATER = new Date('2030-01-01T00:00:00Z');
const words = (text: string): number => text.trim().split(/\s+/).length;

describe('games to play with friends page', () => {
  it('answers the search first, short enough to be quoted whole, and names our game', () => {
    expect(words(FRIENDS_PAGE.answer)).toBeLessThanOrEqual(60);
    expect(FRIENDS_PAGE.answer).toMatch(/games to play with friends/);
    expect(FRIENDS_PAGE.answer).toContain('InkFish 2');
  });

  it('has a title and description that fit a results page', () => {
    expect(friendsTitle()).toMatch(/^Browser Games to Play With Friends/);
    expect(friendsTitle().length).toBeLessThanOrEqual(65);
  });

  it('lists other makers’ games, each with players, price and its official link', () => {
    expect(FRIENDS_PICKS.length).toBeGreaterThanOrEqual(5);
    expect(new Set(FRIENDS_PICKS.map((p) => p.name)).size).toBe(FRIENDS_PICKS.length);
    for (const p of FRIENDS_PICKS) {
      expect(p.url, p.name).toMatch(/^https:\/\//);
      expect(p.players && p.price && p.goodFor, p.name).toBeTruthy();
    }
  });

  it('names every pick in the no-download answer', () => {
    for (const p of FRIENDS_PICKS) expect(FRIENDS_PAGE.faq[0]!.a).toContain(p.name);
  });

  it('lists our games with rooms first in its structured data', () => {
    const [article, list] = friendsJsonLd(SITE, friendsGames(LATER)) as Record<string, unknown>[];
    expect(article).toMatchObject({ '@type': 'Article', url: 'https://16bit.ink/games-to-play-with-friends', dateModified: FRIENDS_PAGE.updated });
    const items = (list as { itemListElement: { name: string }[] }).itemListElement;
    expect(items.map((i) => i.name)).toEqual([...friendsGames(LATER).map((g) => g.title), ...FRIENDS_PICKS.map((p) => p.name)]);
  });

  it('is in the sitemap', () => {
    expect(sitemapXml(SITE, listedGames(LATER), listedGamesLike(LATER))).toContain(`<loc>https://16bit.ink/games-to-play-with-friends</loc><lastmod>${FRIENDS_PAGE.updated}</lastmod>`);
  });
});

describe('games with rooms', () => {
  it('promise as many players as InkFish 2 lets into a room', () => {
    expect(findGame('inkfish2')?.friends?.upTo).toBe(MAX_PLAYERS);
  });

  it('are multiplayer in structured data, and the others are not', () => {
    expect(gameJsonLd(findGame('inkfish2')!, SITE)).toMatchObject({ playMode: ['SinglePlayer', 'MultiPlayer', 'CoOp'], numberOfPlayers: { maxValue: MAX_PLAYERS } });
    expect(gameJsonLd(findGame('inkfish')!, SITE)).toMatchObject({ playMode: 'SinglePlayer' });
  });

  it('say so in a description that fits a results page', () => {
    for (const g of friendsGames(LATER)) {
      expect(g.searchDescription, g.slug).toMatch(/friends/);
      expect(g.searchDescription!.length, g.slug).toBeLessThanOrEqual(200);
    }
  });
});

describe('a second game of ours on a "games like" page', () => {
  it('is a playable one, and not the page’s own', () => {
    for (const p of GAMES_LIKE.filter((x) => x.alsoOurs)) {
      expect(findGame(p.alsoOurs!.game)?.status, p.slug).toBe('playable');
      expect(p.alsoOurs!.game, p.slug).not.toBe(p.game);
    }
  });
});
