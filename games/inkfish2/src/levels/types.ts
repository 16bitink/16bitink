/** A level as plain numbers: no graphics, so it can be checked without a browser. Units are the game's own; the smallest fish is about 1.6 long. */
import type { BiomeName } from '../engine/biomes';
import type { SkyName } from '../engine/skies';
import type { IceSheet } from '../logic/ice';

export type Point = readonly [x: number, y: number];

/** Water cut out of the rock along a line, `r` to each side. */
export interface Tunnel {
  readonly path: readonly Point[];
  readonly r: number;
}

/** A thick root: rock drawn along a line, `r` to each side at its foot and `tip` at its end. */
export interface Root extends Tunnel {
  readonly tip?: number;
}

/** Rock that stands out of the water between two pools. You get over it by leaping. */
export interface Wall {
  readonly x: number;
  /** The growth size that clears it with a dash. */
  readonly need: number;
  /** Half the width of a frozen shelf: you leap onto its ice and slide across. */
  readonly wide?: number;
  /** Too high for a plain leap: it takes the bubble spring on either side. */
  readonly spring?: true;
}

/** A column of bubbles that carries you up and throws you out of the water. */
export interface Spring {
  readonly x: number;
  readonly y: number;
  readonly half: number;
}

/** A hole in the rock with an eel in it. Give a spot in the water in front; the hole is cut where the rock behind it begins. */
export interface EelHole {
  readonly x: number;
  readonly y: number;
  /** Which way it strikes, in degrees: 0 right, 90 up. */
  readonly toward: number;
  /** How far out its mouth comes. */
  readonly reach?: number;
  /** One of the holes of the Old Eel, for the level about it. */
  readonly old?: true;
}

/** A crystal that blocks the way until a fish of growth size `need` rams it, or one size sooner per Strong jaws. */
export interface Crystal {
  readonly x: number;
  readonly y: number;
  readonly r: number;
  readonly need: number;
  /** Seals the cave that leads out of the level. Golden, so it is easy to tell apart. */
  readonly exit?: true;
}

/** Water that pushes sideways, too strong to swim against below size `need` without Long fins. */
export interface Current {
  readonly x0: number;
  readonly x1: number;
  readonly y: number;
  readonly half: number;
  /** Speed in units a second. Below 0 pushes to the left. */
  readonly push: number;
  readonly need: number;
}

export interface Predator {
  readonly x: number;
  readonly y: number;
  readonly size: number;
  /** Marked prey of a hunt level. */
  readonly marked?: boolean;
}

/** A lantern crab. Give a spot in the water: it walks the seabed below. */
export interface CrabHome {
  readonly x: number;
  readonly y: number;
  readonly size: number;
}

/** What wins the level, together with full size. */
export type Goal =
  | { readonly kind: 'grow' }
  | { readonly kind: 'crystals' }
  | { readonly kind: 'hunt' }
  | { readonly kind: 'fry'; readonly at: readonly Point[]; /** Each one sits in a block of ice that a dash breaks. */ readonly frozen?: true }
  | { readonly kind: 'lanterns'; readonly at: readonly Point[] }
  | { readonly kind: 'rays'; readonly count: number }
  | { readonly kind: 'cave'; readonly at: Point }
  | { readonly kind: 'escape'; readonly at: Point }
  | { readonly kind: 'giant'; readonly hits: number };

/** The shape of the sea. The level map uses it too. */
export interface Terrain {
  /** Look, plants and animals. The reef when not set. */
  readonly biome?: BiomeName;
  readonly world: { readonly left: number; readonly right: number; readonly bottom: number; readonly top: number };
  readonly surface: number;
  /** How far the water rises with every flower you wake. */
  readonly rise?: number;
  /** Seabed line, left to right. */
  readonly ground: readonly Point[];
  /** Rock ceiling line, left to right, for places with no open sky. */
  readonly roof?: readonly Point[];
  /** Rock masses: x, y, half width, half height. */
  readonly masses: readonly (readonly [number, number, number, number])[];
  readonly roots?: readonly Root[];
  readonly caves: readonly Tunnel[];
  /** Narrow ways only a small fish fits. */
  readonly cracks?: readonly Tunnel[];
  readonly eels?: readonly EelHole[];
  readonly vents?: readonly Point[];
  /** Below this the water freezes you, except beside a vent. */
  readonly cold?: number;
  readonly springs?: readonly Spring[];
  /** Ice lying on the water. */
  readonly ice?: readonly IceSheet[];
  /** How high the rock goes above the water. Set it and the level has a sky, and you can jump out of the water. */
  readonly sky?: number;
  /** Which sky. Sunset when not set. */
  readonly weather?: SkyName;
  /** Daylight, 0 to 1. */
  readonly day?: number;
}

export interface LevelDef extends Terrain {
  /** Permanent: saves are keyed by it. */
  readonly id: string;
  readonly number: number;
  readonly name: string;
  readonly goal: Goal;
  /** What to do, one line. */
  readonly brief: string;
  /** What is new here, one line. */
  readonly tip: string;
  /** Growth sizes in this level: full size is 3 to 5. */
  readonly full: 3 | 4 | 5;
  readonly start: Point;
  /** You begin inside the cave you left the last level through. */
  readonly fromCave?: true;
  readonly crystals: readonly Crystal[];
  readonly currents: readonly Current[];
  readonly walls?: readonly Wall[];
  /** Icicles. Give a spot in the water: each hangs from the first rock above it. */
  readonly icicles?: readonly Point[];
  readonly crabs?: readonly CrabHome[];
  /** Hunters of the air: around which spot along the water each one circles. Needs `sky`. */
  readonly raiders?: readonly number[];
  /** Jellyfish that sting. They hang in your way, not behind it. */
  readonly stingers?: readonly Point[];
  /** Hidden extras. Found ones stay found. */
  readonly pearls: readonly Point[];
  readonly predators: readonly Predator[];
}
