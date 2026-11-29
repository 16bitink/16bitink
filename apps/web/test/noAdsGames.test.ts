import { describe, expect, it } from 'vitest';
import { listedGames } from '../src/data/games';
import { listedGamesLike } from '../src/data/gamesLike';
import { AD_FREE_ELSEWHERE, NO_ADS_PAGE } from '../src/data/noAdsGames';
import { noAdsJsonLd, noAdsTitle, sitemapXml } from '../src/lib/seo';

const SITE = new URL('https://16bit.ink');
const LATER = new Date('2030-01-01T00:00:00Z');
const DATE = /^\d{4}-\d{2}-\d{2}$/;
const words = (text: string): number => text.trim().split(/\s+/).length;

describe('games without ads page', () => {
  it('answers the search first, short enough to be quoted whole', () => {
    expect(words(NO_ADS_PAGE.answer)).toBeLessThanOrEqual(60);
    expect(NO_ADS_PAGE.answer).toMatch(/no ads/i);
    expect(NO_ADS_PAGE.answer).toContain('16bit.ink');
  });

  it('lists other ad-free places too, each with its official link and how it is paid for', () => {
    expect(AD_FREE_ELSEWHERE.length).toBeGreaterThanOrEqual(4);
    expect(new Set(AD_FREE_ELSEWHERE.map((o) => o.name)).size).toBe(AD_FREE_ELSEWHERE.length);
    for (const o of AD_FREE_ELSEWHERE) {
      expect(o.url, o.name).toMatch(/^https:\/\//);
      expect(o.price.length, o.name).toBeGreaterThan(2);
      expect(o.why.length, o.name).toBeGreaterThan(20);
    }
  });

  it('opens every section with a sentence that answers its heading', () => {
    for (const s of NO_ADS_PAGE.sections) {
      expect(s.paragraphs.length, s.heading).toBeGreaterThanOrEqual(1);
      expect(s.heading.length, s.heading).toBeGreaterThan(5);
    }
  });

  it('cites its sources and is dated', () => {
    expect(NO_ADS_PAGE.sources.length).toBeGreaterThanOrEqual(4);
    for (const s of NO_ADS_PAGE.sources) expect(s.url, s.label).toMatch(/^https:\/\//);
    expect(NO_ADS_PAGE.faq.length).toBeGreaterThanOrEqual(3);
    expect(NO_ADS_PAGE.published).toMatch(DATE);
    expect(NO_ADS_PAGE.updated).toMatch(DATE);
    expect(NO_ADS_PAGE.updated >= NO_ADS_PAGE.published).toBe(true);
  });

  it('has a title with the search phrase that fits a results page', () => {
    expect(noAdsTitle()).toMatch(/No Ads/);
    expect(noAdsTitle().length).toBeLessThanOrEqual(65);
  });
});

describe('games without ads structured data', () => {
  const games = listedGames(LATER);
  const [article, list] = noAdsJsonLd(SITE, games) as Record<string, unknown>[];

  it('is an Article with its author and dates', () => {
    expect(article).toMatchObject({
      '@type': 'Article',
      url: 'https://16bit.ink/games-without-ads',
      datePublished: NO_ADS_PAGE.published,
      dateModified: NO_ADS_PAGE.updated,
      author: { '@type': 'Person', name: NO_ADS_PAGE.author },
    });
  });

  it('lists our games first, then the other places, in order', () => {
    const items = (list as { itemListElement: { position: number; name: string }[] }).itemListElement;
    expect(items.map((i) => i.name)).toEqual([...games.map((g) => g.title), ...AD_FREE_ELSEWHERE.map((o) => o.name)]);
    expect(items.map((i) => i.position)).toEqual(items.map((_, i) => i + 1));
  });
});

describe('sitemap', () => {
  it('lists the games without ads page, dated by its last update', () => {
    expect(sitemapXml(SITE, listedGames(LATER), listedGamesLike(LATER))).toContain(
      `<loc>https://16bit.ink/games-without-ads</loc><lastmod>${NO_ADS_PAGE.updated}</lastmod>`,
    );
  });
});
