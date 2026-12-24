import type { CatalogGame } from '../data/games';

export type TitleFont = 'hand' | 'pixel' | 'glow';

/** How a game's title is lettered on the site, in the game's own art style: hand-drawn ink, pixels, or plain bold letters for the 3D one. */
export function titleFont(game: Pick<CatalogGame, 'style'>): TitleFont {
  return game.style === 'pixel' || game.style === 'glow' ? game.style : 'hand';
}
