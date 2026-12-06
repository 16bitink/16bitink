import type { ProgressStore } from '@16bitink/game-sdk';
import { mount } from '../src/index';

/**
 * The game as the website mounts it. Query flags: ?fresh (clears the save),
 * ?demo=new|mid|all (a Year 3 player "Sam" with that much progress),
 * ?job=<id>[&phase=watch|try|play] (straight into a job), ?screen=map|settings|profiles,
 * ?gift (a bottle on the beach), ?all (every job open), ?account (a fake signed-in account).
 */
const q = new URLSearchParams(location.search);
if (q.has('fresh') || q.has('demo')) localStorage.removeItem('inkmath.save');
const KEY = 'inkmath.dev.account';
const progress: ProgressStore | undefined = q.has('account')
  ? {
      load: async () => JSON.parse(sessionStorage.getItem(KEY) ?? 'null') as unknown,
      save: async (data) => sessionStorage.setItem(KEY, JSON.stringify(data)),
    }
  : undefined;

const handle = mount(document.getElementById('game')!, {
  unlocked: true,
  canBuy: false,
  storage: window.localStorage,
  progress,
  allLevelsOpen: q.has('all'),
  loadContent: async () => ({}),
  onBuy: () => undefined,
  onExit: () => history.back(),
  track: (e) => console.info('[track]', e),
});
const demo = q.get('demo');
if (demo === 'new' || demo === 'mid' || demo === 'all') {
  handle.debug.demo(demo);
  const job = q.get('job');
  const screen = q.get('screen');
  if (job) handle.debug.job(job, (q.get('phase') as 'watch' | 'try' | 'play' | null) ?? 'play');
  else if (screen === 'map' || screen === 'settings' || screen === 'profiles') handle.debug.go(screen);
  else if (q.has('gift')) handle.debug.gift();
  else handle.debug.go('town');
}
(window as unknown as { __game: unknown }).__game = handle;
