/** Evolution: at every growth stage the player picks one of three random cards. Each fish has its own pool. */
export type AbilityId = 'speed' | 'life' | 'appetite' | 'jaws' | 'fins' | 'glow' | 'shock' | 'heal';
export type Owned = Readonly<Record<AbilityId, number>>;
export type FishId = 'ribbonfin';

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
  jaws: { name: 'Strong jaws', text: 'Bite further, eat fish your own size and break crystal one size sooner.', kind: 'special', max: 2 },
  fins: { name: 'Long fins', text: 'Push through strong currents and dash more often.', kind: 'special', max: 2 },
  glow: { name: 'Lantern skin', text: 'Light up dark caves. Small fish come closer to look.', kind: 'special', max: 2 },
  shock: { name: 'Shock skin', text: 'When something bites you, it is stunned for 4 seconds.', kind: 'special', max: 1 },
  heal: { name: 'Quick healer', text: 'Every 8 fish you eat give a life back.', kind: 'special', max: 1 },
};

export const POOLS: Readonly<Record<FishId, readonly AbilityId[]>> = {
  ribbonfin: ['speed', 'life', 'appetite', 'jaws', 'fins', 'glow', 'shock', 'heal'],
};

/** Every growth stage offers exactly this many cards, never fewer. */
export const CHOICES = 3;

export const fresh = (): Owned => ({ speed: 0, life: 0, appetite: 0, jaws: 0, fins: 0, glow: 0, shock: 0, heal: 0 });
export const take = (own: Owned, id: AbilityId): Owned => ({ ...own, [id]: own[id] + 1 });

function shuffle<T>(list: readonly T[], random: () => number): T[] {
  return list
    .map((v) => [random(), v] as const)
    .sort((a, b) => a[0] - b[0])
    .map(([, v]) => v);
}

/** Different cards, with at least one special and one plain, so a hand is never all numbers. A pool must be big enough to fill every hand. */
export function deal(fish: FishId, own: Owned, random: () => number = Math.random): AbilityId[] {
  const left = shuffle(POOLS[fish].filter((k) => own[k] < ABILITIES[k].max), random);
  if (left.length < CHOICES) throw new Error(`${fish} has only ${left.length} cards left, every hand needs ${CHOICES}`);
  const first = (['special', 'plain'] as const).flatMap((kind) => left.find((k) => ABILITIES[k].kind === kind) ?? []);
  return shuffle([...first, ...left.filter((k) => !first.includes(k))].slice(0, CHOICES), random);
}
