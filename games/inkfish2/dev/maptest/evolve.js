// Evolution: at every growth stage the player picks one of a few random cards. Each fish has its own pool.
/** kind 'plain' is a simple boost, 'special' changes how you play. `max` is how often it can be taken. */
export const ABILITIES = {
  speed: { name: 'Quick tail', text: 'Swim 12% faster.', kind: 'plain', max: 3, color: '#46d9ff' },
  life: { name: 'Thick scales', text: 'One more life, and all lives back now.', kind: 'plain', max: 2, color: '#ff5f8a' },
  appetite: { name: 'Big appetite', text: 'Every meal grows you 25% more.', kind: 'plain', max: 2, color: '#a8ff3c' },
  jaws: { name: 'Strong jaws', text: 'Bite further, eat fish your own size and break crystal one size sooner.', kind: 'special', max: 2, color: '#ff8a2a' },
  fins: { name: 'Long fins', text: 'Push through strong currents and dash more often.', kind: 'special', max: 2, color: '#ff4be0' },
  glow: { name: 'Lantern skin', text: 'Light up dark caves. Small fish come closer to look.', kind: 'special', max: 2, color: '#5ff3ff' },
  shock: { name: 'Shock skin', text: 'When something bites you, it is stunned for 4 seconds.', kind: 'special', max: 1, color: '#ffe14b' },
  heal: { name: 'Quick healer', text: 'Every 8 fish you eat give a life back.', kind: 'special', max: 1, color: '#7dffb0' },
  spikes: { name: 'Back spikes', text: 'Predators your own size are afraid to bite you.', kind: 'special', max: 1, color: '#ffd06b' },
  gulp: { name: 'Vacuum gulp', text: 'Your open mouth pulls prey in from further away.', kind: 'special', max: 2, color: '#c48bff' },
};
/** Which cards each fish can be offered. The map test plays the first one. */
export const POOLS = {
  ribbonfin: ['speed', 'life', 'appetite', 'jaws', 'fins', 'glow', 'shock', 'heal'],
  lanternling: ['speed', 'life', 'appetite', 'glow', 'gulp', 'heal', 'fins'],
  emberjaw: ['speed', 'life', 'appetite', 'jaws', 'spikes', 'gulp', 'shock'],
};
export const fresh = () => Object.fromEntries(Object.keys(ABILITIES).map((k) => [k, 0]));

/** Every growth stage offers exactly this many cards, never fewer. */
export const CHOICES = 3;
/** Different cards, at least one special and one plain, so a hand is never all numbers. A pool must be big enough to fill every hand. */
export function deal(fish, owned, random = Math.random) {
  const open = POOLS[fish].filter((k) => owned[k] < ABILITIES[k].max), left = open.map((k) => [random(), k]).sort((a, b) => a[0] - b[0]).map((p) => p[1]);
  if (open.length < CHOICES) throw new Error(`${fish} has only ${open.length} cards left, every hand needs ${CHOICES}`);
  const first = ['special', 'plain'].map((kind) => left.find((k) => ABILITIES[k].kind === kind)).filter(Boolean), rest = left.filter((k) => !first.includes(k));
  return [...first, ...rest].slice(0, CHOICES).map((k) => [random(), k]).sort((a, b) => a[0] - b[0]).map((p) => p[1]);
}
export const take = (owned, id) => ({ ...owned, [id]: owned[id] + 1 });
