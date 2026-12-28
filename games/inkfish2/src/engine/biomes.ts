/** What makes one chapter's sea look and live differently from another's. Plain data, no graphics. */
import type { FishId } from '../logic/evolve';
import type { RaiderKind } from '../logic/raider';
import type { FlierName } from '../play/flierBodies';
import type { PreySkin, Shape } from './fish';

type Rgb = readonly [number, number, number];
export type BiomeName = 'reef' | 'forest' | 'ice' | 'city' | 'heart';
export type Plant = 'finger' | 'fan' | 'trumpet' | 'dome' | 'fern' | 'kelp' | 'pitcher' | 'lily' | 'plume' | 'lace' | 'bell' | 'star' | 'tubes' | 'goldfan' | 'lamps' | 'lotus' | 'bulbs' | 'rosefan' | 'curls' | 'pearlcup';

export interface Biome {
  readonly name: BiomeName;
  /** Picture far behind everything. */
  readonly backdrop: string;
  /** What walls and floors are made of: the sides, the tops, and the colour of the light side and of the wall behind. */
  readonly rock: { readonly side: string; readonly top: string; readonly tint: string; readonly behind: string };
  /** Four plants: tall, wide, tall, low. The coral home is built from them in this order. */
  readonly plants: readonly [Plant, Plant, Plant, Plant];
  /** The sleeping flowers of a level about light. */
  readonly flower: { readonly plant: Plant; /** What the player calls several of them. */ readonly name: string; readonly count: string; readonly one: string; readonly all: string; /** Glow when awake. */ readonly shine: number };
  readonly light: {
    readonly fog: string;
    readonly sun: Rgb;
    /** Fill light from below and from above. */
    readonly low: Rgb;
    readonly high: Rgb;
    /** The surface from below: dark, bright and glint. Then from above, close by. */
    readonly under: readonly [Rgb, Rgb, Rgb];
    readonly over: Rgb;
    /** What distance takes out of a colour, per unit. */
    readonly fade: Rgb;
    readonly shafts: readonly string[];
    readonly jellies: readonly string[];
    readonly plankton: readonly string[];
  };
  /** Who lives here. */
  readonly fish: FishId;
  readonly player: Shape;
  /** Light around you, and the two colours of your wake. */
  readonly aura: string;
  readonly wake: readonly [string, string];
  readonly hunter: Shape;
  /** The great beast of the chapter, and what it is called. */
  readonly giant: { readonly shape: Shape; readonly name: string; /** How far before a golden crystal it must stop. */ readonly stops: number; /** It eats its way through roots, slowly. */ readonly bores?: boolean; /** Ice over its head breaks. */ readonly rams?: boolean };
  readonly prey: { readonly shape: Shape; readonly skins: readonly [PreySkin, PreySkin, PreySkin] };
  /** The gentle animal over the water, and the one that hunts from there. `wide` is the width of the picture for an animal of size 1, `bank` how far its back leans away from us. */
  readonly flyer: { readonly picture: FlierName; readonly name: string; readonly many: string; readonly color: string; readonly wide: number; readonly bank: number };
  readonly raider: { readonly picture: FlierName; readonly name: string; readonly kind: RaiderKind; /** Said when it first shows itself. */ readonly hint: string; readonly wide: number; readonly bank: number };
  /** Its own fish to play with, giant and flying animals are not made yet: these are those of another biome, and do not load with it. */
  readonly borrows?: true;
  /** The small map. */
  readonly chart: { readonly rock: Rgb; readonly water: Rgb };
}

export const BIOMES: Readonly<Record<BiomeName, Biome>> = {
  reef: {
    name: 'reef',
    backdrop: 'reef',
    rock: { side: 'rock', top: 'sand', tint: '#8a83d2', behind: '#5d58a6' },
    plants: ['finger', 'fan', 'trumpet', 'dome'],
    flower: { plant: 'dome', name: 'lanterns', count: 'Lanterns lit', one: 'A lantern wakes!', all: 'Every lantern is lit!', shine: 2.5 },
    light: {
      fog: '#1a36b4', sun: [0.62, 0.95, 1.2], low: [0.2, 0.1, 0.42], high: [0.22, 0.42, 0.95],
      under: [[0.07, 0.2, 0.75], [0.25, 0.75, 1], [0.8, 0.5, 1]], over: [0.05, 0.16, 0.55], fade: [0.055, 0.046, 0.026],
      shafts: ['#58c8ff', '#a06bff', '#4fe3ff', '#d25cff'], jellies: ['#ff5fd2', '#46d9ff', '#b07bff', '#46ffd0'], plankton: ['#35f2ff', '#ff4fd8', '#8d6bff', '#7dffb0', '#ffd56b'],
    },
    fish: 'ribbonfin', player: 'player', aura: '#5fd8ff', wake: ['#ff3fd0', '#35e8ff'], hunter: 'hunter', giant: { shape: 'reefback', name: 'giant', stops: 5 }, prey: { shape: 'prey', skins: ['prey', 'ember', 'rose'] },
    flyer: { picture: 'ray', name: 'sky ray', many: 'sky rays', color: '#ffd05a', wide: 2.7, bank: 1.05 },
    raider: { picture: 'skyspear', name: 'Skyspear', kind: 'plunge', hint: 'A Skyspear! It dives straight down on the glowing spot. Swim aside, or go deep.', wide: 4, bank: 1.05 },
    chart: { rock: [92, 82, 170], water: [38, 120, 235] },
  },
  forest: {
    name: 'forest',
    backdrop: 'forest',
    rock: { side: 'bark', top: 'moss', tint: '#d8c8a8', behind: '#6f8a72' },
    plants: ['fern', 'kelp', 'pitcher', 'lily'],
    flower: { plant: 'lily', name: 'flowers', count: 'Flowers woken', one: 'A flower wakes!', all: 'Every flower is awake!', shine: 1.1 },
    light: {
      fog: '#0a6a5c', sun: [1.1, 1.02, 0.66], low: [0.05, 0.2, 0.17], high: [0.24, 0.62, 0.46],
      under: [[0.03, 0.34, 0.3], [0.16, 0.74, 0.5], [0.62, 0.55, 0.2]], over: [0.03, 0.24, 0.22], fade: [0.06, 0.026, 0.034],
      shafts: ['#ffe08a', '#a8ffb0', '#fff0b0', '#7dffd0'], jellies: ['#ffd05a', '#6dffc0', '#ff8ad0', '#9ffcff'], plankton: ['#ffe27a', '#8dffb0', '#5fffe0', '#ff9ad8', '#fff6d0'],
    },
    fish: 'skipper', player: 'skipper', aura: '#ffe6a0', wake: ['#ffd05a', '#35e8ff'], hunter: 'barkjaw', giant: { shape: 'eel', name: 'Old Eel', stops: 16, bores: true }, prey: { shape: 'leaflet', skins: ['leaflet', 'iris', 'aqua'] },
    flyer: { picture: 'frillwing', name: 'frillwing', many: 'frillwings', color: '#ffb46a', wide: 2.6, bank: 1.05 },
    raider: { picture: 'cloakjaw', name: 'Cloakjaw', kind: 'swoop', hint: 'A Cloakjaw! It swoops on fish that leap or swim near the surface. Go deeper until it has passed.', wide: 4, bank: 1.05 },
    chart: { rock: [120, 92, 58], water: [22, 150, 124] },
  },
  ice: {
    name: 'ice',
    backdrop: 'frozen',
    rock: { side: 'ice', top: 'frost', tint: '#c4dcff', behind: '#6d8fd0' },
    plants: ['plume', 'lace', 'bell', 'star'],
    flower: { plant: 'star', name: 'ice stars', count: 'Ice stars woken', one: 'An ice star wakes!', all: 'Every ice star is awake!', shine: 1.1 },
    light: {
      fog: '#0f5fb0', sun: [0.8, 0.98, 1.12], low: [0.1, 0.16, 0.42], high: [0.34, 0.6, 0.86],
      under: [[0.05, 0.3, 0.62], [0.35, 0.85, 1], [0.35, 0.9, 0.75]], over: [0.04, 0.2, 0.42], fade: [0.06, 0.034, 0.024],
      shafts: ['#a8f0ff', '#7dffd8', '#d8b8ff', '#8fd0ff'], jellies: ['#7dffd8', '#ff9fd8', '#a8c8ff', '#d0a0ff'], plankton: ['#e8fbff', '#8ff0ff', '#7dffd0', '#ffb0e0', '#fff2b0'],
    },
    fish: 'icebreaker', player: 'icebreaker', aura: '#ffc0b0', wake: ['#ff5a7a', '#dff6ff'], hunter: 'frostjaw', giant: { shape: 'hailback', name: 'Hailback', stops: 17, bores: true, rams: true }, prey: { shape: 'flurry', skins: ['flurry', 'mint', 'lilac'] },
    flyer: { picture: 'frostwing', name: 'frostwing', many: 'frostwings', color: '#e6b8ff', wide: 3.7, bank: 1.05 },
    raider: { picture: 'skimmer', name: 'Skimmer', kind: 'skim', hint: 'A Skimmer! It drags its jaw along the water. Dive under it, or leap over.', wide: 4.2, bank: 1.05 },
    chart: { rock: [150, 190, 230], water: [24, 96, 190] },
  },
  city: {
    name: 'city',
    backdrop: 'city',
    rock: { side: 'masonry', top: 'mosaic', tint: '#e6dcc4', behind: '#a4c4d4' },
    plants: ['tubes', 'goldfan', 'lamps', 'lotus'],
    flower: { plant: 'lotus', name: 'lotus lamps', count: 'Lotus lamps lit', one: 'A lotus lamp opens!', all: 'Every lotus lamp is lit!', shine: 1.2 },
    light: {
      fog: '#0c4f86', sun: [1.1, 0.94, 0.66], low: [0.12, 0.12, 0.36], high: [0.26, 0.56, 0.72],
      under: [[0.05, 0.28, 0.5], [0.3, 0.8, 0.85], [0.75, 0.6, 0.35]], over: [0.04, 0.2, 0.36], fade: [0.052, 0.034, 0.026],
      shafts: ['#ffe0a0', '#8ff0ff', '#ffd07a', '#b8a0ff'], jellies: ['#ffc85a', '#46ffe0', '#c08bff', '#7ad0ff'], plankton: ['#ffd98a', '#5ffff0', '#c0a0ff', '#8ff0ff', '#fff2c0'],
    },
    fish: 'gildfin', player: 'gildfin', aura: '#8dffd0', wake: ['#ffd05a', '#46ffd0'], hunter: 'wardjaw', giant: { shape: 'warden', name: 'Warden', stops: 17, bores: true }, prey: { shape: 'amber', skins: ['amber', 'jade', 'azure'] },
    flyer: { picture: 'kitefin', name: 'kitefin', many: 'kitefins', color: '#5fffe0', wide: 3, bank: 1.05 },
    raider: { picture: 'stonewing', name: 'Stonewing', kind: 'slash', hint: 'A Stonewing! It cuts down through the water at a slant. Swim deep, or get out of its line.', wide: 4.4, bank: 1.05 },
    chart: { rock: [176, 158, 120], water: [20, 120, 150] },
  },
  heart: {
    name: 'heart',
    backdrop: 'warmhall',
    rock: { side: 'quartz', top: 'polyps', tint: '#e8c8d4', behind: '#b08aa8' },
    plants: ['bulbs', 'rosefan', 'curls', 'pearlcup'],
    flower: { plant: 'pearlcup', name: 'pearl flowers', count: 'Pearl flowers open', one: 'A pearl flower opens!', all: 'Every pearl flower is open!', shine: 1.2 },
    light: {
      fog: '#6a2a5c', sun: [1.15, 0.86, 0.78], low: [0.34, 0.12, 0.26], high: [0.72, 0.42, 0.5],
      under: [[0.4, 0.12, 0.3], [0.95, 0.5, 0.5], [0.8, 0.5, 0.3]], over: [0.3, 0.1, 0.24], fade: [0.024, 0.05, 0.034],
      shafts: ['#ffd0a0', '#ff9fc0', '#ffe0b0', '#ff8fa8'], jellies: ['#ffb46a', '#ff8fc0', '#ffd98a', '#ff9f8a'], plankton: ['#ffd98a', '#ffb0a0', '#ff9fd0', '#fff2c0', '#ffc070'],
    },
    fish: 'gildfin', player: 'gildfin', aura: '#ffd0a0', wake: ['#ffd05a', '#ff8fb0'], hunter: 'emberjaw', giant: { shape: 'warden', name: 'Warden', stops: 17, bores: true }, prey: { shape: 'blush', skins: ['blush', 'honey', 'plum'] },
    flyer: { picture: 'kitefin', name: 'kitefin', many: 'kitefins', color: '#ffb46a', wide: 3, bank: 1.05 },
    raider: { picture: 'stonewing', name: 'Stonewing', kind: 'slash', hint: 'A Stonewing! It cuts down through the water at a slant. Swim deep, or get out of its line.', wide: 4.4, bank: 1.05 },
    borrows: true,
    chart: { rock: [190, 120, 140], water: [150, 50, 100] },
  },
};
export const biomeOf = (name: BiomeName = 'reef'): Biome => BIOMES[name];
/** Pictures only this biome needs. They load after the game has started. */
export const picturesOf = (name: BiomeName): readonly string[] => {
  const b = BIOMES[name];
  const both = [...b.plants, b.hunter, b.prey.shape, ...(b.borrows ? [] : [b.player, b.giant.shape])];
  return [...new Set([b.backdrop, b.rock.side, b.rock.top, ...both, ...both.map((n) => `${n}_n`), ...b.prey.skins, ...(b.borrows ? [] : [b.flyer.picture, b.raider.picture])])];
};
