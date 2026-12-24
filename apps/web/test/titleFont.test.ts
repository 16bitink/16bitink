import { describe, expect, it } from 'vitest';
import { findGame, GAMES } from '../src/data/games';
import { titleFont } from '../src/lib/titleFont';

describe('titleFont', () => {
  it('hand-letters an ink game\'s title', () => {
    expect(titleFont(findGame('inkfish')!)).toBe('hand');
  });

  it('letters a pixel game\'s whole title in pixels', () => {
    expect(titleFont(findGame('inkheroes')!)).toBe('pixel');
  });

  it('marks InkHeroes and InkTanks as the pixel games and InkFish 2 as the glowing one', () => {
    expect(GAMES.filter((g) => titleFont(g) === 'glow').map((g) => g.slug)).toEqual(['inkfish2']);
    expect(GAMES.filter((g) => g.style === 'pixel').map((g) => g.slug)).toEqual(['inkheroes', 'inktanks']);
  });
});
