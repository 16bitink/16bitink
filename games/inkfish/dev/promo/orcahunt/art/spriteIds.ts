import type { Build, Look, RawWhale } from '../../whalesize/art/contract';

/** The animals painted new for this video (art/cut/<id>.png), their names, and the silhouettes that stand in until they land. */

export type SpriteId =
  | 'herring' | 'chinook' | 'otter' | 'otterBack' | 'harbourSeal' | 'dallsPorpoise' | 'stellerBull' | 'sealionPup'
  | 'elephantSeal' | 'weddell' | 'minke' | 'sunfish' | 'sailboat' | 'stellerFemale' | 'elephantSealFemale' | 'bronzeWhaler';

export const SPRITE_IDS: readonly SpriteId[] = [
  'herring', 'chinook', 'otter', 'otterBack', 'harbourSeal', 'dallsPorpoise', 'stellerBull', 'sealionPup',
  'elephantSeal', 'weddell', 'minke', 'sunfish', 'sailboat', 'stellerFemale', 'elephantSealFemale', 'bronzeWhaler',
];

export const SPRITE_NAMES: Readonly<Record<SpriteId, string>> = {
  herring: 'ATLANTIC HERRING', chinook: 'CHINOOK SALMON', otter: 'SEA OTTER', otterBack: 'SEA OTTER', harbourSeal: 'HARBOUR SEAL',
  dallsPorpoise: "DALL'S PORPOISE", stellerBull: 'STELLER SEA LION', sealionPup: 'SEA LION PUP', elephantSeal: 'NORTHERN ELEPHANT SEAL',
  weddell: 'WEDDELL SEAL', minke: 'MINKE WHALE', sunfish: 'OCEAN SUNFISH', sailboat: 'SAILBOAT',
  stellerFemale: 'STELLER SEA LION (FEMALE)', elephantSealFemale: 'NORTHERN ELEPHANT SEAL (FEMALE)', bronzeWhaler: 'BRONZE WHALER',
};

interface PlaceholderLook {
  readonly build: Build;
  readonly look: Look;
  readonly mouth: RawWhale['mouth'];
}

const fish = (back: string, belly: string, depth: number): PlaceholderLook => ({
  build: { depth, head: 'beak', dorsal: 'low', flipper: 0.06 }, look: { back, belly }, mouth: { along: 0.04, below: 0.03 },
});
const seal = (back: string, belly: string, depth: number): PlaceholderLook => ({
  build: { depth, head: 'round', dorsal: 'none', flipper: 0.16 }, look: { back, belly }, mouth: { along: 0.04, below: 0.04 },
});

export const PLACEHOLDER_LOOKS: Readonly<Record<SpriteId, PlaceholderLook>> = {
  herring: fish('#4d7f9e', '#e3edf2', 0.2),
  chinook: fish('#5b7484', '#e6e0d4', 0.24),
  otter: seal('#6a4a32', '#a98a6a', 0.22),
  otterBack: seal('#6a4a32', '#c9b294', 0.2),
  harbourSeal: seal('#7d7b74', '#c8c2b4', 0.24),
  dallsPorpoise: { build: { depth: 0.26, head: 'round', dorsal: 'low', flipper: 0.1 }, look: { back: '#15181c', belly: '#f2f2ee' }, mouth: { along: 0.03, below: 0.04 } },
  stellerBull: seal('#9a7448', '#c9a77c', 0.3),
  sealionPup: seal('#4b3a2c', '#6d5743', 0.28),
  elephantSeal: seal('#6f6253', '#9c8f7c', 0.3),
  weddell: seal('#5c6670', '#aab4bc', 0.26),
  minke: { build: { depth: 0.16, head: 'rorqual', dorsal: 'small', flipper: 0.12 }, look: { back: '#3b4652', belly: '#e9ecee' }, mouth: { along: 0.05, below: 0.04 } },
  sunfish: { build: { depth: 0.9, head: 'round', dorsal: 'tall', flipper: 0.05 }, look: { back: '#8c9aa6', belly: '#d6dde2' }, mouth: { along: 0.02, below: 0.02 } },
  stellerFemale: seal('#a8845a', '#d2b48c', 0.26),
  elephantSealFemale: seal('#7a6d5e', '#a89b88', 0.26),
  bronzeWhaler: fish('#7a6a4a', '#e8e2d4', 0.22),
  sailboat: { build: { depth: 0.35, head: 'bow', dorsal: 'none', flipper: 0.2 }, look: { back: '#f4f1ea', belly: '#c94a3a' }, mouth: { along: 0.5, below: 0.1 } },
};
