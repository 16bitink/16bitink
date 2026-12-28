import { describe, expect, it } from 'vitest';
import { findGame, listedGames, playableGames } from '../src/data/games';
import { canonicalUrl, fansOfLine, gameFaq, gameJsonLd, gameTitle, jsonLdScript, robotsTxt, siteJsonLd, sitemapXml } from '../src/lib/seo';

const SITE = new URL('https://16bit.ink');
const inkfish = findGame('inkfish')!;

describe('canonical URL', () => {
  it('drops the .html that pages built as files get, so it matches the sitemap', () => {
    expect(canonicalUrl('/about.html', SITE).href).toBe('https://16bit.ink/about');
    expect(canonicalUrl('/terms.html', SITE).href).toBe('https://16bit.ink/terms');
    expect(canonicalUrl('/index.html', SITE).href).toBe('https://16bit.ink/');
  });

  it('leaves clean paths alone', () => {
    expect(canonicalUrl('/', SITE).href).toBe('https://16bit.ink/');
    expect(canonicalUrl('/games-like/zuma', SITE).href).toBe('https://16bit.ink/games-like/zuma');
  });
});

describe('robots.txt', () => {
  const robots = robotsTxt(SITE);

  it('keeps crawlers out of private and machine-only pages', () => {
    for (const path of ['/admin', '/api/', '/account', '/redeem', '/purchase/', '/auth/', '/unsubscribe']) {
      expect(robots).toContain(`Disallow: ${path}`);
    }
  });

  it('leaves the catalog and the games open and points at the sitemap', () => {
    expect(robots).not.toMatch(/Disallow: \/games/);
    expect(robots).not.toMatch(/Disallow: \/play/);
    expect(robots).toContain('Sitemap: https://16bit.ink/sitemap.xml');
  });
});

describe('sitemap.xml', () => {
  /** After every catalog game's release day. */
  const LATER = new Date('2030-01-01T00:00:00Z');
  const xml = sitemapXml(SITE, listedGames(LATER));

  it('lists the home page, the info pages and every playable game', () => {
    expect(xml).toContain('<loc>https://16bit.ink/</loc>');
    for (const path of ['/about', '/terms', '/privacy']) expect(xml).toContain(`<loc>https://16bit.ink${path}</loc>`);
    for (const g of playableGames()) expect(xml).toContain(`<loc>https://16bit.ink/games/${g.slug}</loc>`);
  });

  it('dates each game page by its last update', () => {
    expect(xml).toContain(`<loc>https://16bit.ink/games/inkfish</loc><lastmod>${inkfish.updated}</lastmod>`);
  });

  it('dates the home page by the newest game change', () => {
    const newest = playableGames().map((g) => g.updated ?? g.released ?? '').sort().at(-1);
    expect(xml).toContain(`<loc>https://16bit.ink/</loc><lastmod>${newest}</lastmod>`);
  });

  it('leaves a game out until its release day (UTC)', () => {
    const gecko = '<loc>https://16bit.ink/games/inkgecko</loc>';
    expect(sitemapXml(SITE, listedGames(new Date('2026-10-21T23:59:59Z')))).not.toContain(gecko);
    expect(sitemapXml(SITE, listedGames(new Date('2026-10-22T00:00:00Z')))).toContain(gecko);
  });

  it('leaves out games still in the sketchbook and private pages', () => {
    expect(xml).not.toContain('pixel-quill');
    expect(xml).not.toContain('/admin');
    expect(xml).not.toContain('/redeem');
  });

  it('is a well-formed urlset', () => {
    expect(xml.startsWith('<?xml version="1.0" encoding="UTF-8"?>')).toBe(true);
    expect(xml).toContain('<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">');
    expect(xml.trimEnd().endsWith('</urlset>')).toBe(true);
  });
});

describe('game titles', () => {
  it('lead with what people search for and stay short enough for a results page', () => {
    for (const g of playableGames()) {
      const title = gameTitle(g);
      expect(title, g.slug).toContain(g.title);
      expect(title.toLowerCase(), g.slug).toContain(g.kind!.toLowerCase());
      expect(title.length, g.slug).toBeLessThanOrEqual(65);
    }
  });
});

describe('structured data', () => {
  it('describes a game as a free-to-start VideoGame playable in a browser', () => {
    const ld = gameJsonLd(inkfish, SITE);
    expect(ld).toMatchObject({
      '@context': 'https://schema.org',
      '@type': 'VideoGame',
      name: 'InkFish',
      url: 'https://16bit.ink/games/inkfish',
      image: 'https://16bit.ink/covers/inkfish.png',
      gamePlatform: 'Web browser',
      isAccessibleForFree: true,
      datePublished: inkfish.released,
    });
  });

  it('gives a subtitled game its full name and its pages elsewhere', () => {
    const ld = gameJsonLd({ ...inkfish, subtitle: 'Eat & Grow', sameAs: ['https://16bitink.itch.io/inkfish'] }, SITE);
    expect(ld).toMatchObject({ name: 'InkFish', alternateName: 'InkFish: Eat & Grow', sameAs: ['https://16bitink.itch.io/inkfish'] });
  });

  it('leaves the full name and other pages out when a game has none', () => {
    const ld = gameJsonLd({ ...inkfish, subtitle: undefined, sameAs: undefined }, SITE);
    expect(ld).not.toHaveProperty('alternateName');
    expect(ld).not.toHaveProperty('sameAs');
  });

  it('offers the free demo and the one-time full game at the catalog price', () => {
    const offers = gameJsonLd(inkfish, SITE).offers as readonly Record<string, unknown>[];
    expect(offers.map((o) => [o.price, o.priceCurrency])).toEqual([
      ['0', 'USD'],
      ['4.99', 'USD'],
    ]);
  });

  it('offers only the demo for a game with nothing to buy', () => {
    const free = { ...inkfish, price: undefined, stripeLookupKey: undefined };
    const offers = gameJsonLd(free, SITE).offers as readonly Record<string, unknown>[];
    expect(offers).toHaveLength(1);
    expect(offers[0]).toMatchObject({ price: '0' });
  });

  it('names the site and who runs it', () => {
    expect(siteJsonLd(SITE)).toMatchObject({ '@type': 'WebSite', name: '16bit.ink', url: 'https://16bit.ink/' });
  });

  it('cannot close its script tag early', () => {
    const script = jsonLdScript({ name: '</script><script>alert(1)</script>' });
    expect(script).not.toContain('</script>');
    expect(JSON.parse(script)).toEqual({ name: '</script><script>alert(1)</script>' });
  });
});

describe('game FAQ', () => {
  it('answers the questions people search before playing, for every game', () => {
    for (const g of playableGames()) {
      const faq = gameFaq(g);
      expect(faq.map((f) => f.q), g.slug).toEqual([
        `Is ${g.title} free to play?`,
        ...(g.friends ? [`Can I play ${g.title} with friends?`, `Do my friends need to buy ${g.title}?`] : []),
        ...(g.fansOf ? [`Is ${g.title} like ${g.fansOf.games[0]}?`] : []),
        `Do I need to download ${g.title}?`,
        'Does my progress save?',
        'Are there more games like this?',
      ]);
      for (const f of faq) expect(f.a.length, `${g.slug}: ${f.q}`).toBeGreaterThan(20);
    }
  });

  it('compares with the games it plays like, and says it is not one of them', () => {
    const like = gameFaq(inkfish)[1]!;
    expect(like.q).toBe('Is InkFish like Feeding Frenzy?');
    expect(like.a).toContain(inkfish.fansOf!.how);
    expect(like.a).toContain('isn’t made by or connected to the makers of Feeding Frenzy or Hungry Shark');
  });

  it('has a comparison for every playable game', () => {
    for (const g of playableGames()) expect(g.fansOf?.games.length, g.slug).toBeGreaterThan(0);
  });

  it('leaves the comparison out for a game without one', () => {
    const plain = { ...inkfish, fansOf: undefined };
    expect(gameFaq(plain).map((f) => f.q)).not.toContain('Is InkFish like Feeding Frenzy?');
    expect(fansOfLine(plain)).toBeUndefined();
  });

  it('states the one-time price only when the full game is for sale', () => {
    expect(gameFaq(inkfish)[0]!.a).toContain('one-time purchase of $4.99');
    const free = { ...inkfish, price: undefined, stripeLookupKey: undefined };
    expect(gameFaq(free)[0]!.a).not.toContain('$');
  });
});

describe('fansOfLine', () => {
  it('lists the games a game plays like', () => {
    expect(fansOfLine(inkfish)).toBe('For fans of Feeding Frenzy and Hungry Shark.');
    expect(fansOfLine({ ...inkfish, fansOf: { games: ['A', 'B', 'C'], how: '' } })).toBe('For fans of A, B and C.');
  });
});
