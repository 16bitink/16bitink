/** The page of `pnpm dev`: plays the game without the site. `?free` plays it without the paid levels, `?all` opens every level, `?sea` goes to the open sea, `?noshop` sells nothing. */
import type { GameHost } from '@16bitink/game-sdk';
import { sound } from '../src/audio/sound';
import { loadBiome, loadPictures } from '../src/engine/assets';
import { startGame } from '../src/game';
import { CHAPTERS, LEVELS } from '../src/levels/chapters';
import { makeFigure } from '../src/sea/figures/figure';
import { put } from '../src/sea/wide';

const asked = new URLSearchParams(location.search);
const events: unknown[] = [];
const host: GameHost = {
  unlocked: !asked.has('free'),
  loadContent: async () => JSON.parse(JSON.stringify((await import('../content/paid')).INKFISH2_PAID_LEVELS)),
  onBuy: (where) => void events.push({ type: 'buy', where }),
  onExit: () => void events.push({ type: 'exit' }),
  onSignIn: () => void events.push({ type: 'sign-in' }),
  signedIn: false,
  price: '$4.99',
  canBuy: !asked.has('noshop'),
  allLevelsOpen: asked.has('all'),
  storage: localStorage,
  track: (e) => void events.push(e),
  loading: { progress: () => undefined, ready: () => document.getElementById('loading')?.remove() },
};
const running = startGame(document.getElementById('app')!, host);
running.ready.then((game) => {
  if (!game) return;
  // For the bots in dev/bots. The getters stay right when the paid levels arrive.
  Object.assign(window, {
    inkfish2: { ...game, sound, events, makeFigure, loadPictures, put: (x: number, y: number) => put([x, y]), destroy: running.destroy, get levels() { return LEVELS; }, ready: () => Promise.all(CHAPTERS.map((c) => loadBiome(c.biome))) },
  });
  if (asked.has('sea')) game.toSea();
}).catch((err: unknown) => console.error('[inkfish2] dev page', err));
