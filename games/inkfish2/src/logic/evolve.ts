/** Evolution: at every growth stage the player picks one of three random cards. Each fish has its own pool. */
export type AbilityId = 'speed' | 'life' | 'appetite' | 'jaws' | 'fins' | 'glow' | 'shock' | 'heal' | 'bubble' | 'ray' | 'leap' | 'skip' | 'dive' | 'cloak' | 'horn' | 'slide' | 'freeze' | 'regrow' | 'coat' | 'drive' | 'ram' | 'echo' | 'hush' | 'mirror' | 'gulp' | 'surge';
export type Owned = Readonly<Record<AbilityId, number>>;
export type FishId = 'ribbonfin' | 'skipper' | 'icebreaker' | 'gildfin';

export interface Ability {
  readonly name: string;
  readonly text: string;
  /** 'plain' is a simple boost, 'special' changes how you play. */
  readonly kind: 'plain' | 'special';
  /** How often it can be taken in one level. */
  readonly max: number;
}

export const ABILITIES: Readonly<Record<AbilityId, Ability>> = {
  speed: { name: 'Quick tail', text: 'Swim 12% faster.', kind: 'plain', max: 3 },
  life: { name: 'Thick scales', text: 'One more life, and all lives back now.', kind: 'plain', max: 2 },
  appetite: { name: 'Big appetite', text: 'Every meal grows you 25% more.', kind: 'plain', max: 2 },
  jaws: { name: 'Strong jaws', text: 'Bite further, eat fish a bit bigger than you and break crystal one size sooner.', kind: 'special', max: 2 },
  fins: { name: 'Long fins', text: 'Push through strong currents and dash more often.', kind: 'special', max: 2 },
  glow: { name: 'Lantern skin', text: 'Light up dark caves. Small fish come closer to look.', kind: 'special', max: 2 },
  shock: { name: 'Shock skin', text: 'When something bites you, it is stunned for 4 seconds.', kind: 'special', max: 1 },
  heal: { name: 'Quick healer', text: 'Every 8 fish you eat give a life back.', kind: 'special', max: 1 },
  bubble: { name: 'Bubble tail', text: 'Your dash comes back much sooner.', kind: 'plain', max: 2 },
  ray: { name: 'Sky hunter', text: 'Gentle flying animals grow you more, and you catch them from further away.', kind: 'plain', max: 2 },
  leap: { name: 'High leap', text: 'Jump much higher out of the water.', kind: 'special', max: 2 },
  skip: { name: 'Skipping stone', text: 'Dash in the air to jump once more.', kind: 'special', max: 1 },
  dive: { name: 'Splash dive', text: 'Land hard after a leap to stun the hunters nearby.', kind: 'special', max: 1 },
  cloak: { name: 'Leaf cloak', text: 'Hunters and small fish only notice you from close by.', kind: 'special', max: 2 },
  horn: { name: 'Ice horn', text: 'Break ice and crystal one size sooner.', kind: 'special', max: 2 },
  slide: { name: 'Slick belly', text: 'Slide faster on ice and hop higher off it.', kind: 'special', max: 2 },
  freeze: { name: 'Cold burst', text: 'Your dash freezes hunters close to you. You can eat frozen hunters.', kind: 'special', max: 1 },
  regrow: { name: 'Warm heart', text: 'A lost life grows back every 25 seconds, and cold water bites later.', kind: 'special', max: 1 },
  coat: { name: 'Winter coat', text: 'After a bite, nothing can hurt you for 1.5 seconds longer.', kind: 'plain', max: 2 },
  drive: { name: 'Long dash', text: 'Your dash carries you 25% further.', kind: 'plain', max: 2 },
  ram: { name: 'Stone breaker', text: 'Break crystal one size sooner.', kind: 'special', max: 2 },
  echo: { name: 'Echo sense', text: 'Cracked walls ring when you come near, and the map shows them.', kind: 'special', max: 1 },
  hush: { name: 'Quiet fins', text: 'Stone hunters keep sleeping until you almost touch them.', kind: 'special', max: 1 },
  mirror: { name: 'Mirror scales', text: 'A bite bounces off you, once every 20 seconds.', kind: 'special', max: 1 },
  gulp: { name: 'Big gulp', text: 'Catch small fish from further away.', kind: 'plain', max: 2 },
  surge: { name: 'Fast wake', text: 'After a dash you swim much faster for 2 seconds.', kind: 'plain', max: 2 },
};

export const POOLS: Readonly<Record<FishId, readonly AbilityId[]>> = {
  ribbonfin: ['speed', 'life', 'appetite', 'jaws', 'fins', 'glow', 'shock', 'heal'],
  skipper: ['life', 'bubble', 'ray', 'leap', 'skip', 'dive', 'cloak'],
  icebreaker: ['life', 'coat', 'drive', 'horn', 'slide', 'freeze', 'regrow'],
  gildfin: ['life', 'gulp', 'surge', 'ram', 'echo', 'hush', 'mirror'],
};

/** Every growth stage offers exactly this many cards, never fewer. */
export const CHOICES = 3;

export const fresh = (): Owned => Object.fromEntries(Object.keys(ABILITIES).map((k) => [k, 0])) as Record<AbilityId, number>;
export const take = (own: Owned, id: AbilityId): Owned => ({ ...own, [id]: own[id] + 1 });

function shuffle<T>(list: readonly T[], random: () => number): T[] {
  return list
    .map((v) => [random(), v] as const)
    .sort((a, b) => a[0] - b[0])
    .map(([, v]) => v);
}

/** Different cards, with at least one special and one plain, so a hand is never all numbers. A pool must be big enough to fill every hand. */
export function deal(fish: FishId, own: Owned, random: () => number = Math.random, pool: readonly AbilityId[] = POOLS[fish]): AbilityId[] {
  const left = shuffle(pool.filter((k) => own[k] < ABILITIES[k].max), random);
  if (left.length < CHOICES) throw new Error(`${fish} has only ${left.length} cards left, every hand needs ${CHOICES}`);
  const first = (['special', 'plain'] as const).flatMap((kind) => left.find((k) => ABILITIES[k].kind === kind) ?? []);
  return shuffle([...first, ...left.filter((k) => !first.includes(k))].slice(0, CHOICES), random);
}

/** There is no ice to slide on in the open sea. */
const NO_USE: readonly AbilityId[] = ['slide'];
/** The open sea: a region teaches its own fish's skills. When one fish has learned nearly all of them, those of the first fish fill the hand, and at last those of all. */
export function dealAtSea(fish: FishId, own: Owned, random: () => number = Math.random): AbilityId[] {
  const useful = POOLS[fish].filter((k) => !NO_USE.includes(k));
  const pools = [useful, [...new Set([...useful, ...POOLS.ribbonfin])], (Object.keys(ABILITIES) as AbilityId[]).filter((k) => !NO_USE.includes(k))];
  return deal(fish, own, random, pools.find((pool) => pool.filter((k) => own[k] < ABILITIES[k].max).length >= CHOICES));
}
