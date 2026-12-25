import { describe, expect, it } from 'vitest';
import { INKCRAB_PAID_BEACHES } from '@16bitink/inkcrab/content';
import { INKFISH_FULL_CHAPTERS } from '@16bitink/inkfish/content';
import { INKGECKO_PAID_CHAPTERS } from '@16bitink/inkgecko/content';
import { parseBeaches } from '../../../games/inkcrab/src/level/validate';
import { parseChapters as parseGeckoChapters } from '../../../games/inkgecko/src/level/validate';
import { parseChapters } from '../../../games/inkfish/src/levels/validate';
import { findGame, GAMES, homeGames, homeListings, isNew, isOut, isPurchasable, listedGames, MOST_PLAYED, newestFirst, playableGames, type CatalogGame } from '../src/data/games';
import { PAID_CONTENT } from '../src/games/content.server';
import { GAME_LOADERS } from '../src/games/loaders';
import { GAME_VERSIONS } from '../src/games/versions';

/**
 * Games with a release day. An undated playable game (InkCell until its day is set) is listed at
 * every date, after the dated ones, so the replays of past home pages below look at dated games only.
 */
const dated = (games: readonly CatalogGame[]): readonly string[] => games.filter((g) => g.released).map((g) => g.slug);

describe('catalog', () => {
  it('has unique, URL-safe slugs', () => {
    expect(new Set(GAMES.map((g) => g.slug)).size).toBe(GAMES.length);
    for (const g of GAMES) expect(g.slug).toMatch(/^[a-z0-9-]{1,40}$/);
  });

  it('lists every game for sale, so the admin panel can unlock it and make keys for it', () => {
    expect(playableGames().map((g) => g.slug)).toEqual(['inkfish', 'inkcrab', 'inkmine', 'inkgecko', 'inksnake', 'inkpin', 'inkheroes', 'inktanks', 'inkbrick', 'inkcell', 'inkfish2']);
  });

  it('is out from the start of its release day (UTC), or always when undated', () => {
    const game = { released: '2026-10-24' } as CatalogGame;
    expect(isOut(game, new Date('2026-10-23T23:59:59Z'))).toBe(false);
    expect(isOut(game, new Date('2026-10-24T00:00:00Z'))).toBe(true);
    expect(isOut({} as CatalogGame, new Date('2026-01-01T00:00:00Z'))).toBe(true);
    expect(isOut({ released: 'soon' } as CatalogGame, new Date('2026-10-24T00:00:00Z'))).toBe(false);
  });

  it('lists InkGecko on the home page from its release day, Oct 22 (UTC), and every other playable game before', () => {
    expect(dated(listedGames(new Date('2026-10-21T23:59:59Z')))).toEqual(['inkfish', 'inkcrab', 'inkmine']);
    expect(dated(listedGames(new Date('2026-10-22T00:00:00Z')))).toEqual(['inkfish', 'inkcrab', 'inkmine', 'inkgecko']);
    expect(dated(listedGames(new Date('2026-11-01T00:00:00Z')))).toEqual(['inkfish', 'inkcrab', 'inkmine', 'inkgecko', 'inksnake', 'inkpin']);
  });

  it('lists InkHeroes from Sunday, Nov 8 (UTC), not the day before', () => {
    expect(listedGames(new Date('2026-11-07T23:59:59Z')).map((g) => g.slug)).not.toContain('inkheroes');
    expect(listedGames(new Date('2026-11-08T00:00:00Z')).map((g) => g.slug)).toContain('inkheroes');
  });

  it('puts the newest game first on the home page, so this week\'s game is the featured one', () => {
    expect(dated(homeGames(new Date('2026-10-21T23:59:59Z')))).toEqual(['inkmine', 'inkcrab', 'inkfish']);
    expect(dated(homeGames(new Date('2026-10-22T00:00:00Z')))).toEqual(['inkgecko', 'inkmine', 'inkcrab', 'inkfish']);
    expect(dated(homeGames(new Date('2026-11-01T00:00:00Z')))).toEqual(['inkpin', 'inksnake', 'inkgecko', 'inkmine', 'inkcrab', 'inkfish']);
    expect(dated(homeGames(new Date('2026-11-08T00:00:00Z')))).toEqual(['inkheroes', 'inkpin', 'inksnake', 'inkgecko', 'inkmine', 'inkcrab', 'inkfish']);
  });

  it('heads the home page with a new game and the most played one, then the other most played and the rest newest first', () => {
    const home = homeListings(new Date('2026-11-02T12:00:00Z'));
    expect(home.top.map((t) => [t.game.slug, t.label])).toEqual([['inkpin', 'new'], ['inkfish', 'popular']]);
    expect(dated(home.rest)).toEqual(['inksnake', 'inkgecko', 'inkmine', 'inkcrab']);
  });

  it('leads with a new game until the first Sunday six days on, then puts the most played on top', () => {
    // InkTanks came out Nov 15: new through Nov 21, and InkBrick (Nov 22) takes the top the day its new week ends.
    const before = homeListings(new Date('2026-11-21T00:00:00Z'));
    expect(before.top[0]).toMatchObject({ label: 'new' });
    expect(before.top[0]!.game.slug).toBe('inktanks');
    // InkBrick came out Nov 22 and is new through Nov 29.
    expect(homeListings(new Date('2026-11-23T00:00:00Z')).top[0]).toMatchObject({ label: 'new' });
    // InkCell came out Monday Nov 30: new through Saturday Dec 5, with InkFish beside it and InkSnake first in the rest.
    const inkcellWeek = homeListings(new Date('2026-12-05T23:59:59Z'));
    expect(inkcellWeek.top.map((t) => [t.game.slug, t.label])).toEqual([['inkcell', 'new'], ['inkfish', 'popular']]);
    expect(inkcellWeek.rest[0]!.slug).toBe('inksnake');
    // From Sunday Dec 6 the two most played hold the top, and InkCell leads the rest.
    const after = homeListings(new Date('2026-12-06T00:00:00Z'));
    expect(after.top.map((t) => [t.game.slug, t.label])).toEqual([['inkfish', 'popular'], ['inksnake', 'popular']]);
    expect(after.rest[0]!.slug).toBe('inkcell');
    expect(after.rest.map((g) => g.slug)).not.toContain('inkfish');
    expect(after.rest.map((g) => g.slug)).not.toContain('inksnake');
  });

  it('lists InkTanks from Sunday, Nov 15 (UTC), first on the home page', () => {
    expect(listedGames(new Date('2026-11-14T23:59:59Z')).map((g) => g.slug)).not.toContain('inktanks');
    expect(homeGames(new Date('2026-11-15T00:00:00Z'))[0]!.slug).toBe('inktanks');
  });

  it('shows one top card when the newest game is also the most played', () => {
    // InkFish alone was out on its release week.
    const home = homeListings(new Date('2026-10-05T00:00:00Z'));
    expect(home.top.map((t) => [t.game.slug, t.label])).toEqual([['inkfish', 'new']]);
    expect(dated(home.rest)).toEqual([]);
  });

  it('names most played games that are in the catalog', () => {
    for (const slug of MOST_PLAYED) expect(playableGames().map((g) => g.slug)).toContain(slug);
  });

  it('orders newest first, keeping catalog order for a shared day and undated games last', () => {
    const g = (slug: string, released?: string): CatalogGame => ({ slug, released } as CatalogGame);
    const order = newestFirst([g('a', '2026-10-03'), g('b'), g('c', '2026-10-11'), g('d', '2026-10-11'), g('e', 'soon')]);
    expect(order.map((x) => x.slug)).toEqual(['c', 'd', 'a', 'b', 'e']);
  });

  it('says in a few words what every playable game gives for free', () => {
    for (const g of playableGames()) {
      expect(g.demo, g.slug).toBeTruthy();
      expect(g.demo!.length, g.slug).toBeLessThanOrEqual(24);
    }
  });

  it('dates every released playable game, so the newest can be marked', () => {
    for (const g of playableGames().filter((x) => x.released)) expect(g.released, g.slug).toMatch(/^\d{4}-\d{2}-\d{2}$/);
  });

  it('lists a playable game with no release day yet after the dated ones, never marked new', () => {
    const now = new Date('2026-12-01T00:00:00Z');
    const undated = playableGames().filter((g) => !g.released);
    for (const g of undated) {
      expect(listedGames(now), g.slug).toContain(g);
      expect(isNew(g, now), g.slug).toBe(false);
    }
    const order = homeGames(now);
    const firstUndated = order.findIndex((g) => !g.released);
    if (firstUndated >= 0) expect(order.slice(firstUndated).every((g) => !g.released)).toBe(true);
  });

  it('marks a game new from its release day until the first Sunday at least six days on (UTC)', () => {
    const game = { released: '2026-10-17' } as CatalogGame;
    expect(isNew(game, new Date('2026-10-17T00:00:00Z'))).toBe(true);
    expect(isNew(game, new Date('2026-10-24T23:59:59Z'))).toBe(true);
    expect(isNew(game, new Date('2026-10-25T00:00:00Z'))).toBe(false);
    // A Sunday release gets its whole week; a Monday one six days.
    expect(isNew({ released: '2026-11-22' } as CatalogGame, new Date('2026-11-28T23:59:59Z'))).toBe(true);
    expect(isNew({ released: '2026-11-22' } as CatalogGame, new Date('2026-11-29T00:00:00Z'))).toBe(false);
    expect(isNew({ released: '2026-11-30' } as CatalogGame, new Date('2026-12-06T00:00:00Z'))).toBe(false);
    // Dated ahead (announced, not out yet) or undated: not new.
    expect(isNew(game, new Date('2026-10-16T12:00:00Z'))).toBe(false);
    expect(isNew({} as CatalogGame, new Date('2026-10-17T12:00:00Z'))).toBe(false);
  });

  it('only sells playable games with a Stripe lookup key', () => {
    expect(isPurchasable(findGame('inkfish'))).toBe(true);
    expect(isPurchasable(findGame('inkcrab'))).toBe(true);
    expect(isPurchasable(findGame('inkmine'))).toBe(true);
    expect(isPurchasable(findGame('inkgecko'))).toBe(true);
    expect(isPurchasable(findGame('blot'))).toBe(false);
    expect(isPurchasable(undefined)).toBe(false);
  });
});

describe('game registries stay in sync with the catalog', () => {
  it('every playable game has a release version (semver, from its package.json)', () => {
    for (const g of playableGames()) expect(GAME_VERSIONS[g.slug], g.slug).toMatch(/^\d+\.\d+\.\d+(?:-[0-9A-Za-z.]+)?$/);
  });

  it('every playable game has a client loader', () => {
    for (const g of playableGames()) expect(GAME_LOADERS[g.slug], g.slug).toBeTypeOf('function');
  });

  it('every loader and paid-content entry belongs to a playable game', () => {
    const playable = new Set(playableGames().map((g) => g.slug));
    for (const slug of Object.keys(GAME_LOADERS)) expect(playable.has(slug), slug).toBe(true);
    for (const slug of Object.keys(PAID_CONTENT)) expect(playable.has(slug), slug).toBe(true);
  });

  it('every purchasable game has paid content to deliver', () => {
    for (const g of playableGames().filter(isPurchasable)) expect(PAID_CONTENT[g.slug], g.slug).toBeDefined();
  });
});

describe('paid inkfish chapters', () => {
  it('pass the game client validator', () => {
    expect(parseChapters(JSON.parse(JSON.stringify(INKFISH_FULL_CHAPTERS)))).toHaveLength(9);
    expect(INKFISH_FULL_CHAPTERS.flatMap((c) => c.levels)).toHaveLength(90);
  });

  it('have unique level ids that do not clash with the demo', () => {
    const ids = INKFISH_FULL_CHAPTERS.flatMap((c) => c.levels.map((l) => l.id));
    expect(new Set(ids).size).toBe(ids.length);
    expect(ids.some((id) => id.startsWith('c1-'))).toBe(false);
  });
});

describe('paid inkcrab beaches', () => {
  it('pass the game client validator', () => {
    const beaches = parseBeaches(JSON.parse(JSON.stringify(INKCRAB_PAID_BEACHES)));
    expect(beaches).toHaveLength(9);
    expect(beaches.flat()).toHaveLength(90);
  });
});

describe('paid inkgecko chapters', () => {
  it('pass the game client validator: 9 gardens of 10 levels', () => {
    const chapters = parseGeckoChapters(JSON.parse(JSON.stringify(INKGECKO_PAID_CHAPTERS)));
    expect(chapters).toHaveLength(9);
    expect(chapters.flat()).toHaveLength(90);
  });
});
