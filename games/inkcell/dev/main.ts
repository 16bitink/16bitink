import type { ProgressStore } from '@16bitink/game-sdk';
import { mount } from '../src/index';

/**
 * The game as the website mounts it. Query flags: ?owned (full game owned),
 * ?nobuy (canBuy false, the iOS app), ?all (every level open), ?account
 * (a fake signed-in account kept in sessionStorage), ?fresh (clears the save).
 */
/** True when the dev server was started with DEV_UNLOCK=true (vite.config.ts). */
declare const __DEV_UNLOCK__: boolean;

const q = new URLSearchParams(location.search);
if (q.has('fresh')) localStorage.removeItem('inkcell.save');
const KEY = 'inkcell.dev.account';
const progress: ProgressStore | undefined = q.has('account')
  ? {
      load: async () => JSON.parse(sessionStorage.getItem(KEY) ?? 'null') as unknown,
      save: async (data) => sessionStorage.setItem(KEY, JSON.stringify(data)),
    }
  : undefined;

const handle = mount(document.getElementById('game')!, {
  unlocked: __DEV_UNLOCK__ || q.has('owned'),
  devTools: __DEV_UNLOCK__ || q.has('perf'),
  canBuy: !q.has('nobuy'),
  storage: window.localStorage,
  progress,
  allLevelsOpen: q.has('all'),
  // Owners get the paid chapters, as the website serves them (dev only: content/paid.ts never ships to the client).
  loadContent: async () => (__DEV_UNLOCK__ || q.has('owned') ? (await import('../content/paid')).INKCELL_PAID_LEVELS : {}),
  onBuy: (where) => alert(`Checkout would open here (${where ?? 'unknown'})`),
  price: q.has('nobuy') ? undefined : '$4.99',
  onExit: () => alert('Exit to catalog'),
  track: (e) => console.info('[track]', e),
});
(window as unknown as { __game: unknown }).__game = handle;
