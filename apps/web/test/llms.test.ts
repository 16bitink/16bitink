import { readdirSync, readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { listedGames } from '../src/data/games';
import { listedGamesLike } from '../src/data/gamesLike';
import { llmsTxt } from '../src/lib/llms';

const SITE = new URL('https://16bit.ink');
const NOW = new Date('2026-12-06T00:00:00Z');

describe('llms.txt', () => {
  const text = llmsTxt(SITE, NOW);

  it('opens with the site name and a one-line summary, as llmstxt.org asks', () => {
    const [title, blank, summary] = text.split('\n');
    expect(title).toBe('# 16bit.ink');
    expect(blank).toBe('');
    expect(summary).toMatch(/^> .*no ads/i);
  });

  it('lists every listed game by its game page, never the bare play screen', () => {
    for (const g of listedGames(NOW)) expect(text).toContain(`[${g.title}](https://16bit.ink/games/${g.slug})`);
    expect(text).not.toContain('/play/');
  });

  it('lists every published "games like" page and the guides', () => {
    for (const p of listedGamesLike(NOW)) expect(text).toContain(`(https://16bit.ink/games-like/${p.slug})`);
    for (const path of ['/flash-games', '/games-without-ads', '/games-to-play-with-friends', '/how-its-drawn']) expect(text).toContain(`(https://16bit.ink${path})`);
  });

  it('never promises a weekly game', () => {
    expect(text).not.toMatch(/sunday|every week|weekly/i);
  });
});

describe('IndexNow key', () => {
  it('is served as one file named after the key, holding only the key', () => {
    const keys = readdirSync('public').filter((f) => /^[0-9a-f]{32}\.txt$/.test(f));
    expect(keys).toHaveLength(1);
    expect(readFileSync(`public/${keys[0]}`, 'utf-8').trim()).toBe(keys[0]!.replace('.txt', ''));
  });
});
