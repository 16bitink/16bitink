import { mount, type DevOptions } from '../src/index';

/**
 * The game as the website mounts it. Query flags: ?seed=N (loop seed), ?loop=N (start at loop N;
 * 1 = the scripted first loop), ?profile=fresh|ch1done, ?shadow (start with a bound shadow),
 * ?play (skip title and door), ?owned, ?nobuy, ?fresh (clears the save). F1 toggles the debug overlay.
 */
declare const __DEV_UNLOCK__: boolean;

const q = new URLSearchParams(location.search);
if (q.has('fresh')) localStorage.removeItem('inkshadow.save');
const num = (k: string): number | undefined => (q.has(k) && Number.isFinite(Number(q.get(k))) ? Number(q.get(k)) : undefined);
const prof = q.get('profile');
const dev: DevOptions = {
  seed: num('seed'),
  loop: num('loop'),
  profile: prof === 'fresh' || prof === 'ch1done' ? prof : undefined,
  shadow: q.has('shadow'),
  autoplay: q.has('play'),
};

const handle = mount(document.getElementById('game')!, {
  unlocked: __DEV_UNLOCK__ || q.has('owned'),
  devTools: true,
  canBuy: !q.has('nobuy'),
  storage: window.localStorage,
  loadContent: async () => ({}),
  onBuy: (where) => alert(`Checkout would open here (${where ?? 'unknown'})`),
  price: q.has('nobuy') ? undefined : '$4.99',
  onExit: () => alert('Exit to catalog'),
  track: (e) => console.info('[track]', e),
}, dev);
(window as unknown as { __game: unknown }).__game = handle;
