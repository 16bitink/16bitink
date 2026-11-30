import type { CellDesign, PlacedPart } from './types';

/**
 * Cells as designs (chapter 1, then the paid chapters' species), drawn by the same renderer as the player.
 * Green Beads are plant food (src/art food drawings), and Whirly is a
 * generated boss image, so neither is a CellDesign. `size` is the radius
 * relative to Speck at the level's first size step.
 */

export type SpeciesId =
  | 'speck' | 'bacterium' | 'grazer' | 'nipper' | 'puffball' | 'blob'
  // chapter 2, Tide Pool
  | 'foram' | 'dinoflagellate' | 'stalker' | 'comb'
  // chapter 3, Hot Spring
  | 'sparker' | 'bell' | 'sulfur' | 'darter'
  // chapter 4, Winter Pond
  | 'heliozoa' | 'euglena' | 'frost'
  // chapter 5, The Old Lake ('sister' = your colony's sisters, never placed by levels)
  | 'volvox' | 'copepod' | 'flea' | 'sister';

export interface Species {
  readonly id: SpeciesId;
  /** Shown to players. */
  readonly name: string;
  /** The real organism it is drawn after (for plate labels). */
  readonly latin: string;
  readonly design: CellDesign;
  readonly size: number;
  /** One-word temper, for behaviours and blurbs. */
  readonly temper: string;
}

const pair = (kind: PlacedPart['kind'], tier: PlacedPart['tier'], angle: number): PlacedPart => ({ kind, tier, angle, mirror: true });
const one = (kind: PlacedPart['kind'], tier: PlacedPart['tier'], angle: number): PlacedPart => ({ kind, tier, angle });

/** The player's starting cell: a filter mouth, cilia all round, two eyespots (matches the menu painting). */
export const SPECK: CellDesign = {
  body: { aspect: 1, bulge: 0.1 },
  ink: 'teal',
  pattern: 'plain',
  eyes: 'bright',
  parts: [one('filter', 1, 0), pair('cilia', 1, 0.85), pair('cilia', 1, 2.2), pair('eyespot', 1, 0.42)],
};

export const SPECIES: Readonly<Record<SpeciesId, Species>> = {
  speck: { id: 'speck', name: 'Speck', latin: 'Tetrahymena', design: SPECK, size: 1, temper: 'curious' },
  bacterium: {
    id: 'bacterium', name: 'Specks', latin: 'Bacillus', size: 0.35, temper: 'drifting',
    design: { body: { aspect: 2.2, bulge: 0 }, ink: 'ochre', pattern: 'stipple', parts: [one('whip', 1, Math.PI)] },
  },
  grazer: {
    id: 'grazer', name: 'Grazer', latin: 'Stentor', size: 1, temper: 'sleepy',
    design: {
      body: { aspect: 1.45, bulge: 0.35 }, ink: 'moss', pattern: 'stripes', eyes: 'sleepy',
      parts: [one('filter', 2, 0), pair('cilia', 1, 1.45), pair('eyespot', 1, 0.45)],
    },
  },
  nipper: {
    id: 'nipper', name: 'Nipper', latin: 'Didinium', size: 1.1, temper: 'grumpy',
    design: {
      body: { aspect: 1.3, bulge: 0.5 }, ink: 'madder', pattern: 'rings', eyes: 'grumpy',
      parts: [one('jaws', 1, 0), one('whip', 1, Math.PI), pair('cilia', 1, 1.5), pair('eyespot', 1, 0.48)],
    },
  },
  puffball: {
    id: 'puffball', name: 'Puffball', latin: 'Actinophrys', size: 1.5, temper: 'nervous',
    design: {
      body: { aspect: 1, bulge: 0 }, ink: 'violet', pattern: 'stipple', eyes: 'worried',
      parts: [one('filter', 1, 0), pair('spike', 1, 0.75), pair('spike', 1, 1.6), pair('spike', 1, 2.5), pair('eyespot', 1, 0.36)],
    },
  },
  blob: {
    id: 'blob', name: 'Blob', latin: 'Amoeba', size: 3, temper: 'hungry',
    design: {
      body: { aspect: 1.2, bulge: -0.3 }, ink: 'sepia', pattern: 'plain', eyes: 'sleepy',
      parts: [one('jaws', 2, 0), pair('cilia', 1, 1.9), pair('eyespot', 2, 0.42)],
    },
  },
  // Chapter 2, Tide Pool. Diatoms are food (glass boxes), not cells.
  foram: {
    id: 'foram', name: 'Foram', latin: 'Ammonia', size: 1.4, temper: 'stubborn',
    // an armoured shell at the front only (plates III: 60% off hits from the front), thread arms (feelers), two filter mouths
    design: {
      body: { aspect: 1.15, bulge: 0.4 }, ink: 'ochre', pattern: 'scales', eyes: 'grumpy',
      parts: [one('plates', 3, 0), one('feelers', 2, 0), pair('filter', 1, 0.62), pair('cilia', 1, 1.9), pair('eyespot', 1, 0.4)],
    },
  },
  dinoflagellate: {
    id: 'dinoflagellate', name: 'Glowbug', latin: 'Noctiluca', size: 0.8, temper: 'jumpy',
    design: {
      body: { aspect: 1.1, bulge: 0.1 }, ink: 'sky', pattern: 'spots', eyes: 'worried',
      parts: [one('filter', 1, 0), pair('whip', 1, 2.6), pair('eyespot', 1, 0.45)],
    },
  },
  stalker: {
    id: 'stalker', name: 'Stalker', latin: 'Litonotus', size: 1.2, temper: 'sneaky',
    design: {
      body: { aspect: 1.9, bulge: 0.55 }, ink: 'rose', pattern: 'stripes', eyes: 'grumpy',
      parts: [one('jaws', 2, 0), one('whip', 1, Math.PI), pair('cilia', 1, 1.75), pair('eyespot', 1, 0.36)],
    },
  },
  comb: {
    id: 'comb', name: 'Comb larva', latin: 'Pleurobrachia (larva)', size: 1.9, temper: 'dreamy',
    design: {
      body: { aspect: 1.25, bulge: 0 }, ink: 'sky', pattern: 'stripes', eyes: 'sleepy',
      parts: [one('filter', 1, 0), pair('cilia', 2, 1.0), pair('cilia', 2, 2.3), pair('eyespot', 1, 0.42)],
    },
  },
  // Chapter 3, Hot Spring. Mat cells are food carpets on crusts, not cells.
  sparker: {
    id: 'sparker', name: 'Sparker', latin: 'Desulfobulbus (cable bacteria)', size: 1.2, temper: 'jittery',
    design: {
      body: { aspect: 1.5, bulge: 0 }, ink: 'ochre', pattern: 'spots', eyes: 'worried',
      parts: [one('filter', 1, 0), one('shock', 1, Math.PI), pair('cilia', 1, 1.6), pair('eyespot', 1, 0.42)],
    },
  },
  bell: {
    id: 'bell', name: 'Bell cell', latin: 'Vorticella', size: 1.1, temper: 'twitchy',
    design: {
      body: { aspect: 1.2, bulge: 0.6 }, ink: 'teal', pattern: 'rings', eyes: 'bright',
      parts: [one('filter', 2, 0), pair('cilia', 2, 1.1), pair('eyespot', 1, 0.5)],
    },
  },
  sulfur: {
    id: 'sulfur', name: 'Sulfur blob', latin: 'Thiomargarita', size: 2.6, temper: 'lazy',
    design: {
      body: { aspect: 1.1, bulge: -0.2 }, ink: 'ochre', pattern: 'stipple', eyes: 'sleepy',
      parts: [one('filter', 2, 0), pair('cilia', 1, 1.8), pair('eyespot', 1, 0.4)],
    },
  },
  darter: {
    id: 'darter', name: 'Darter', latin: 'Euplotes', size: 0.95, temper: 'cowardly',
    design: {
      body: { aspect: 1.35, bulge: 0.3 }, ink: 'violet', pattern: 'stripes', eyes: 'worried',
      parts: [one('jaws', 1, 0), one('whip', 2, Math.PI), pair('cilia', 1, 1.6), pair('eyespot', 1, 0.45)],
    },
  },
  // Chapter 4, Winter Pond. Snow algae are food (plant beads that grow in the light), ice bubbles are rocks.
  heliozoa: {
    id: 'heliozoa', name: 'Sun-animalcule', latin: 'Actinosphaerium', size: 1.6, temper: 'patient',
    // its long thin arms are drawn from CellView.reach (the sim's catch range), not parts
    design: {
      body: { aspect: 1, bulge: 0 }, ink: 'ochre', pattern: 'rings', eyes: 'sleepy',
      parts: [one('filter', 1, 0), pair('eyespot', 1, 0.4)],
    },
  },
  euglena: {
    id: 'euglena', name: 'Euglena', latin: 'Euglena gracilis', size: 0.9, temper: 'eager',
    design: {
      body: { aspect: 2, bulge: 0.3 }, ink: 'moss', pattern: 'stipple', eyes: 'bright',
      parts: [one('filter', 1, 0), one('whip', 2, Math.PI), pair('eyespot', 1, 0.36)],
    },
  },
  frost: {
    id: 'frost', name: 'Frost Nipper', latin: 'Coleps', size: 1.15, temper: 'stubborn',
    design: {
      body: { aspect: 1.3, bulge: 0.2 }, ink: 'sky', pattern: 'frost', eyes: 'grumpy',
      parts: [one('jaws', 2, 0), pair('plates', 2, 1.6), pair('cilia', 1, 2.5), pair('eyespot', 1, 0.45)],
    },
  },
  // Chapter 5, The Old Lake.
  volvox: {
    id: 'volvox', name: 'Volvox', latin: 'Volvox aureus', size: 2.2, temper: 'dreamy',
    design: {
      body: { aspect: 1, bulge: 0 }, ink: 'moss', pattern: 'spots', eyes: 'sleepy',
      parts: [pair('cilia', 1, 1.2), pair('cilia', 1, 2.4), pair('eyespot', 1, 0.4)],
    },
  },
  copepod: {
    id: 'copepod', name: 'Copepod', latin: 'Cyclops', size: 1.2, temper: 'jumpy',
    design: {
      body: { aspect: 1.6, bulge: 0.5 }, ink: 'rose', pattern: 'scales', eyes: 'grumpy',
      parts: [one('jaws', 2, 0), pair('spike', 1, 2.6), pair('cilia', 1, 1.7), pair('eyespot', 1, 0.4)],
    },
  },
  flea: {
    id: 'flea', name: 'Water flea baby', latin: 'Daphnia (juvenile)', size: 1.3, temper: 'bouncy',
    design: {
      body: { aspect: 1.2, bulge: 0.2 }, ink: 'sky', pattern: 'plain', eyes: 'bright',
      parts: [one('filter', 1, 0), pair('cilia', 2, 1.5), pair('eyespot', 1, 0.42)],
    },
  },
  sister: { id: 'sister', name: 'Sister', latin: 'Tetrahymena', design: SPECK, size: 1, temper: 'loyal' },
};

export const SPECIES_IDS = Object.keys(SPECIES) as SpeciesId[];
