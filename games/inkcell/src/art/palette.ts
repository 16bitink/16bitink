import type { InkName } from '../design/types';

export { INK, PAPER } from './pen';

/** Pixels per body unit in every cell and part texture (a cell of radius 1 is 200 px wide). */
export const UNIT_PX = 100;
/** Number of redrawn frames cycled for the hand-drawn "line boil" (as InkFish). */
export const BOIL_FRAMES = 3;
export const BOIL_FPS = 8;

/** The inside of a cell: paper a touch lighter than the page. */
export const CYTO = '#fbf6e8';
/** Highlights painted with body colour (gouache white on the paper). */
export const SHINE = '#fffdf6';
/** Nuclei are violet in every species (the menu painting's Speck). */
export const NUCLEUS = { wash: '#9a80bd', deep: '#5d4887' } as const;

export interface Wash {
  /** The watercolour wash. */
  readonly wash: string;
  /** The same pigment pooled at edges, patterns and shading. */
  readonly deep: string;
}

/** The 8 named body washes. */
export const WASHES: Readonly<Record<InkName, Wash>> = {
  moss: { wash: '#8fb35e', deep: '#4f6e2b' },
  teal: { wash: '#86c0b4', deep: '#3d7d74' },
  sky: { wash: '#8eb0da', deep: '#456793' },
  violet: { wash: '#a891cc', deep: '#5f4b8c' },
  rose: { wash: '#e5a4b4', deep: '#a65a70' },
  madder: { wash: '#dc8a70', deep: '#9a4430' },
  ochre: { wash: '#ddb862', deep: '#987226' },
  sepia: { wash: '#bda283', deep: '#6d5540' },
  gold: { wash: '#f2d75e', deep: '#9a7714' }, // lemon-bright and cooler than ochre; bodyArt adds a metallic glint
};

/** Part colours: neutral pigments that sit with any body wash. */
export const PART_WASH = {
  horn: { wash: '#d9c08e', deep: '#8a6a34' },
  ivory: { wash: '#efe4c6', deep: '#9b8459' },
  water: { wash: '#b9d8de', deep: '#4f8390' },
  flesh: { wash: '#e8b3a6', deep: '#a65d4c' },
  poison: { wash: '#ab84c6', deep: '#5c3f80' },
  venomDrop: { wash: '#9cc256', deep: '#4f7426' },
  spark: { wash: '#f3d66e', deep: '#a57d12' },
  pigment: { wash: '#d0603f', deep: '#8c2f1c' },
  plant: { wash: '#8fc05a', deep: '#45701f' },
  amber: { wash: '#e7a943', deep: '#a5621a' },
  gold: { wash: '#efcd62', deep: '#9a7417' },
} as const;
