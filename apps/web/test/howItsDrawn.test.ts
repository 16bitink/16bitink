import { existsSync, readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';
import { findGame, listedGames } from '../src/data/games';
import { listedGamesLike } from '../src/data/gamesLike';
import { DRAWN_GAMES, HOW_ITS_DRAWN } from '../src/data/howItsDrawn';
import { howItsDrawnJsonLd, howItsDrawnTitle, sitemapXml } from '../src/lib/seo';

const HERE = dirname(fileURLToPath(import.meta.url));
const REPO = join(HERE, '../../..');
const PUBLIC = join(HERE, '../public');
const SITE = new URL('https://16bit.ink');
const LATER = new Date('2030-01-01T00:00:00Z');
const DATE = /^\d{4}-\d{2}-\d{2}$/;
const words = (text: string): number => text.trim().split(/\s+/).length;
const lines = (text: string): string[] => text.split('\n').map((l) => l.trim()).filter((l) => l && l !== '…');

describe('how it’s drawn page', () => {
  it('answers the question first, short enough to be quoted whole', () => {
    expect(words(HOW_ITS_DRAWN.answer)).toBeLessThanOrEqual(60);
    expect(HOW_ITS_DRAWN.answer).toMatch(/InkFish/);
    expect(HOW_ITS_DRAWN.answer).toMatch(/InkSnake/);
  });

  it('quotes code that is still in the files it names, line for line', () => {
    const excerpts = HOW_ITS_DRAWN.sections.flatMap((s) => (s.code ? [s.code] : []));
    expect(excerpts.length).toBeGreaterThanOrEqual(3);
    for (const { file, code } of excerpts) {
      const source = readFileSync(join(REPO, file), 'utf8').split('\n').map((l) => l.trim());
      for (const line of lines(code)) expect(source, `${file}: ${line}`).toContain(line);
    }
  });

  it('shows figures that exist, each with alt text and a caption', () => {
    const figures = HOW_ITS_DRAWN.sections.flatMap((s) => s.figures ?? []);
    expect(figures.length).toBeGreaterThanOrEqual(4);
    for (const f of figures) {
      expect(existsSync(join(PUBLIC, f.src)), f.src).toBe(true);
      expect(f.alt.length, f.src).toBeGreaterThan(20);
      expect(f.caption.length, f.src).toBeGreaterThan(20);
      expect(f.width > 0 && f.height > 0, f.src).toBe(true);
    }
  });

  it('gives every section an id and an opening paragraph', () => {
    const ids = HOW_ITS_DRAWN.sections.map((s) => s.id);
    expect(new Set(ids).size).toBe(ids.length);
    for (const s of HOW_ITS_DRAWN.sections) {
      expect(s.id, s.heading).toMatch(/^[a-z-]+$/);
      expect(s.paragraphs.length, s.heading).toBeGreaterThanOrEqual(1);
    }
  });

  it('never calls the art hand-drawn, except to say it isn’t', () => {
    const text = JSON.stringify({ ...HOW_ITS_DRAWN, faq: HOW_ITS_DRAWN.faq.slice(1) });
    expect(text).not.toMatch(/hand-drawn|drawn by hand/i);
    expect(HOW_ITS_DRAWN.faq[0]?.a).toMatch(/^No\./);
  });

  it('links games that are in the catalog', () => {
    for (const slug of DRAWN_GAMES) expect(findGame(slug), slug).toBeDefined();
  });

  it('cites further reading, has questions and is dated', () => {
    expect(HOW_ITS_DRAWN.sources.length).toBeGreaterThanOrEqual(3);
    for (const s of HOW_ITS_DRAWN.sources) expect(s.url, s.label).toMatch(/^https:\/\//);
    expect(HOW_ITS_DRAWN.faq.length).toBeGreaterThanOrEqual(3);
    expect(HOW_ITS_DRAWN.published).toMatch(DATE);
    expect(HOW_ITS_DRAWN.updated).toMatch(DATE);
    expect(HOW_ITS_DRAWN.updated >= HOW_ITS_DRAWN.published).toBe(true);
  });

  it('has a title that fits a results page', () => {
    expect(howItsDrawnTitle().length).toBeLessThanOrEqual(65);
  });
});

describe('how it’s drawn structured data and sitemap', () => {
  it('is a TechArticle with its author and dates', () => {
    expect(howItsDrawnJsonLd(SITE)).toMatchObject({
      '@type': 'TechArticle',
      url: 'https://16bit.ink/how-its-drawn',
      datePublished: HOW_ITS_DRAWN.published,
      dateModified: HOW_ITS_DRAWN.updated,
      author: { '@type': 'Person', name: HOW_ITS_DRAWN.author },
    });
  });

  it('is in the sitemap, dated by its last update', () => {
    expect(sitemapXml(SITE, listedGames(LATER), listedGamesLike(LATER))).toContain(
      `<loc>https://16bit.ink/how-its-drawn</loc><lastmod>${HOW_ITS_DRAWN.updated}</lastmod>`,
    );
  });
});
