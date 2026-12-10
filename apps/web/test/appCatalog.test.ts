import { describe, expect, it } from 'vitest';
import { appGameDetails, appHome, type AppContext } from '../src/lib/appCatalog';
import { homeListings } from '../src/data/games';

const ctx = (now: string, owned: string[] = []): AppContext => ({ origin: 'https://16bit.ink', owned: new Set(owned), now: new Date(now) });

describe('the app home screen', () => {
  it('lists the games in the home page order: the two labelled top games, then the rest', () => {
    const now = '2026-11-25T12:00:00Z';
    const site = homeListings(new Date(now));
    const home = appHome(ctx(now));
    expect(home.top.map((g) => g.slug)).toEqual(site.top.map((c) => c.game.slug));
    expect(home.rest.map((g) => g.slug)).toEqual(site.rest.map((g) => g.slug));
    expect(home.top.map((g) => g.sticker)).toEqual(['New', 'Most played']);
    expect(home.rest.every((g) => g.sticker === null)).toBe(true);
  });

  it('shows the two most played on top once no game is new', () => {
    const home = appHome(ctx('2026-12-06T12:00:00Z'));
    expect(home.top.map((g) => [g.slug, g.sticker])).toEqual([['inkfish', 'Most played'], ['inksnake', 'Most played']]);
  });

  it('lists a game from its release day, as the home page does', () => {
    const slugs = (now: string) => [...appHome(ctx(now)).top, ...appHome(ctx(now)).rest].map((g) => g.slug);
    expect(slugs('2026-11-21T23:59:59Z')).not.toContain('inkbrick');
    expect(slugs('2026-11-22T00:00:00Z')).toContain('inkbrick');
  });

  it('gives absolute cover URLs, each game’s orientation, and what the player owns', () => {
    const home = appHome(ctx('2026-11-25T12:00:00Z', ['inkfish']));
    const all = [...home.top, ...home.rest];
    for (const g of all) {
      // Hashed under /_astro/ in a build; the source path under test.
      expect(g.cover?.small).toMatch(/^https:\/\/16bit\.ink\/.+-640(\.[\w-]+)?\.webp$/);
      expect(g.cover?.large).toMatch(/^https:\/\/16bit\.ink\/.+-1200(\.[\w-]+)?\.webp$/);
    }
    expect(all.find((g) => g.slug === 'inkbrick')?.orientation).toBe('portrait');
    expect(all.find((g) => g.slug === 'inktanks')?.orientation).toBe('landscape');
    expect(all.filter((g) => g.owned).map((g) => g.slug)).toEqual(['inkfish']);
  });

  it('sends the dailies open somewhere, for the app to pick one open on the phone’s date', () => {
    const { dailies } = appHome(ctx('2026-11-25T12:00:00Z'));
    expect(dailies.map((d) => d.slug).sort()).toEqual(['inkbrick', 'inksnake']);
    expect(dailies.find((d) => d.slug === 'inkbrick')).toMatchObject({ title: 'InkBrick', opens: '2026-11-22' });
  });
});

describe('a game page in the app', () => {
  it('carries what the website’s game page shows', () => {
    const page = appGameDetails('inkbrick', ctx('2026-11-25T12:00:00Z'));
    expect(page).toMatchObject({
      slug: 'inkbrick',
      title: 'InkBrick',
      forSale: true,
      price: '$4.99',
      fansOf: 'For fans of Arkanoid and Breakout.',
      size: { chapters: 5, ready: 5, levels: 50 },
      demo: '10 levels + daily, free',
      orientation: 'portrait',
    });
    expect(page?.description.length).toBeGreaterThan(0);
    expect(page?.features.length).toBeGreaterThan(0);
    expect(page?.controls.length).toBeGreaterThan(0);
    expect(page?.more.map((g) => g.slug)).not.toContain('inkbrick');
    expect(page?.latest?.changes.length).toBeLessThanOrEqual(3);
  });

  it('has no page for a game that is still being made, or for no game at all', () => {
    expect(appGameDetails('blot', ctx('2026-11-25T12:00:00Z'))).toBeNull();
    expect(appGameDetails('nope', ctx('2026-11-25T12:00:00Z'))).toBeNull();
  });
});
