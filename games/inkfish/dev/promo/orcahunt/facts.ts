import type { TextInk } from '../captions';
import type { Build } from '../whalesize/art/contract';
import type { AnimalId } from './art/animal';
import { ORCA_M, type Verdict } from './ladder';
import { T } from './timeline';
import type { Place } from './ui';

/**
 * Every number on the ladder's stage that isn't the counter, each with its
 * stamp and its place on the frame (script.md's screen plans, after the
 * fact-check): one-line tags, ghosts (a dashed outline from the same snout
 * tip, labelled), extra animals beside the step's prey, and the orca's
 * gulps. Cut-ins (scenes/) carry their own numbers.
 */

export interface Tag {
  readonly at: number;
  readonly until: number;
  readonly text: string;
  readonly place: Place;
  readonly stamp?: Verdict;
  readonly ink?: 'yellow' | 'green';
}

const tag = (at: number, until: number, place: Place, text: string, stamp?: Verdict): Tag => ({ at, until, place, text, stamp });
const aside = (at: number, until: number, place: Place, text: string): Tag => ({ at, until, place, text, ink: 'yellow' });

export const TAGS: readonly Tag[] = [
  // 2 · herring, Chinook
  aside(T.fifth, T.norway - 0.2, 'R1', '= 0.2 YOU · ABOUT A FIFTH OF YOU'),
  aside(T.fifth + 0.4, T.norway - 0.2, 'R2', 'ORCA = 21 HERRING'),
  aside(T.half2, T.salish, 'R1', 'HALF OF YOU'),
  tag(T.salish, T.caseOpen - 0.3, 'L1', 'SALISH SEA · SOUTHERN RESIDENTS'),
  tag(T.picky, T.caseOpen - 0.3, 'L2', 'MENU: CHINOOK'),
  // 3 · sea otter, harbour seal
  aside(T.ninety3 + 0.8, T.aleutian, 'R1', 'STILL SMALLER THAN YOU'),
  tag(T.aleutian, T.blamed - 0.3, 'L1', "ALASKA'S ALEUTIAN ISLANDS"),
  aside(T.exactly4, T.step5 - 1.2, 'R1', 'SAME SIZE AS YOU'),
  aside(T.bigger4, T.step5 - 0.4, 'R1', 'EVERYTHING FROM HERE > YOU'),
  // 4 · Dall's porpoise
  tag(T.dolphins5, T.shark5, 'L1', 'BIGGEST DOLPHIN · NOAA', 'REPORTED'),
  // 5 · great white
  tag(T.africa, T.describe, 'L1', 'MOSSEL BAY · SOUTH AFRICA'),
  // 6 · Steller sea lion
  tag(T.step7 + 2.2, T.punta - 0.3, 'R1', 'FEMALE 7.5–9.5 FT (2.3–2.9 M) · UP TO 800 LB (363 KG)', 'REPORTED'),
  aside(T.twoOfYou, T.punta - 0.3, 'R2', 'ALMOST 2 OF YOU'),
  tag(T.punta, T.wild - 1.8, 'L1', 'PUNTA NORTE · ARGENTINA'),
  tag(T.punta + 1.6, T.wild - 1.8, 'R1', 'LADDER SIZE = STELLER SEA LION (STAND-IN)'),
  tag(T.punta + 2.2, T.wild - 1.8, 'R2', "PATAGONIA'S SOUTH AMERICAN SEA LION: NO SIZE IN OUR SOURCES"),
  // 7 · elephant seal
  aside(T.halfOrca, T.females - 0.2, 'R1', '= 0.52 ORCA · OVER HALF'),
  tag(T.females, T.recorded8 - 0.3, 'R1', 'FEMALE ~10 FT (3 M) · UP TO 1,300 LB (590 KG)', 'REPORTED'),
  tag(T.recorded8, T.notBeach, 'L1', 'MENU: + ELEPHANT SEALS', 'REPORTED'),
  // 10 · gray whale calf
  tag(T.mothers, T.help, 'R1', 'MOTHER DEFENDS → ATTACK ABANDONED', 'REPORTED'),
  // 12 · whale shark
  aside(T.twice + 0.6, T.step10 - 0.2, 'R2', '~2X LONGER'),
  aside(T.three10, T.gulf, 'R1', 'ABOUT 3 OF YOU'),
  tag(T.gulf, T.moctezuma - 0.3, 'L1', 'GULF OF CALIFORNIA · MEXICO'),
  tag(T.moctezuma, T.pelvic - 0.3, 'R1', 'MOCTEZUMA · ADULT MALE · 3 OF 4 EVENTS (2018, 2021, 2023)', 'MEASURED'),
  tag(T.groups, T.pelvic - 0.3, 'R2', 'LATER: GROUPS OF 5–6', 'MEASURED'),
  tag(T.pelvic, T.youngster - 0.2, 'R1', 'AIMED AT THE PELVIC AREA', 'MEASURED'),
  tag(T.youngster, T.armor - 0.2, 'R1', 'ALL FOUR JUVENILES · EST. 16–20 FT (5–6 M)', 'ESTIMATED'),
  aside(T.armor, T.longer10 - 0.2, 'R1', 'SIZE IS ARMOR'),
  // 13 · minke
  aside(T.sixYou, T.firstPrey - 0.2, 'R1', 'OVER 6 OF YOU · ~1.4 ORCAS'),
  tag(T.record11, T.remember - 0.2, 'L1', 'MENU: + MINKE WHALE · DOCUMENTED ORCA PREY', 'REPORTED'),
  aside(T.tenTons, T.remember - 0.2, 'R1', '10 TONS… STILL ON THE MENU'),
  // 14 · blue whale
  aside(T.threeOrcas, T.bremer, 'R1', 'ALMOST 3 ORCAS'),
  tag(T.bremer, T.howDo - 0.3, 'L1', 'BREMER CANYON · WESTERN AUSTRALIA'),
  tag(T.march, T.howDo - 0.3, 'R1', '21 MARCH 2019 · FIRST RECORDED KILL', 'REPORTED'),
  tag(T.march + 0.8, T.howDo - 0.3, 'R2', 'TOTTERDELL ET AL. 2022'),
  tag(T.biggestDolphin, T.lookAgain - 0.3, 'L1', 'BIGGEST DOLPHIN vs BLUE WHALE', 'REPORTED'),
];

export const TAG_INK = (tg: Tag, paper: TextInk, yellow: TextInk, green: TextInk): TextInk => (tg.ink === 'yellow' ? yellow : tg.ink === 'green' ? green : paper);

export interface Ghost {
  /** Drawn from the prey's snout (a size on the ruler) or the orca's (the orca's own top size). */
  readonly on: 'prey' | 'orca';
  readonly build: Build;
  readonly from: number;
  readonly until: number;
  /** Metres. */
  readonly length: number;
  readonly label: string;
  readonly place: Place;
  readonly stamp?: Verdict;
  /** False: the camera doesn't widen for it (it passes behind, partly off-frame). */
  readonly widen?: boolean;
}

const ORCA_BUILD: Build = { depth: 0.22, head: 'round', dorsal: 'tall', flipper: 0.14 };
const SHARK_BUILD: Build = { depth: 0.2, head: 'beak', dorsal: 'falcate', flipper: 0.14 };
const WHALE_SHARK_BUILD: Build = { depth: 0.2, head: 'rorqual', dorsal: 'low', flipper: 0.12 };

export const GHOSTS: readonly Ghost[] = [
  { on: 'orca', build: ORCA_BUILD, from: T.thirtyTwo, until: T.marketing - 0.2, length: 9.8, label: 'UP TO 32 FT (9.8 M) · 11 TONS · 22,000 LB (~10 TONNES)', place: 'R1', stamp: 'REPORTED' },
  { on: 'prey', build: SHARK_BUILD, from: T.second, until: T.earlier - 0.2, length: 3.55, label: 'SECOND SHARK · 11.6 FT (3.55 M) · = 2.0 YOU · FOUND NEARBY', place: 'R1', stamp: 'MEASURED' },
  { on: 'prey', build: SHARK_BUILD, from: T.twice - 0.4, until: T.step10 + 0.6, length: 2.5, label: "STARBOARD'S GREAT WHITE · 8.2 FT (2.5 M)", place: 'R1', widen: false },
  { on: 'prey', build: WHALE_SHARK_BUILD, from: T.grown10, until: T.longer10 - 0.3, length: 12, label: 'A GROWN WHALE SHARK: NEVER SEEN TAKEN', place: 'R2', widen: false },
];

/** Where the stage's pieces sit at t, world metres (stage.ts fills it in). */
export interface Layout {
  readonly prey: { readonly x: number; readonly y: number };
  readonly preyLen: number;
  readonly orca: { readonly x: number; readonly y: number };
}

export interface Extra {
  readonly animal: AnimalId;
  readonly from: number;
  readonly until: number;
  readonly length: number;
  readonly alpha?: number;
  /** Its snout tip, world metres. */
  readonly at: (l: Layout) => { readonly x: number; readonly y: number };
  /** Drawn under the stage's prey and orca (a background shape). */
  readonly behind?: boolean;
}

const besidePrey = (len: number) => (l: Layout) => ({ x: l.prey.x + l.preyLen + 0.5, y: l.prey.y - (l.preyLen - len) * 0.12 });
const fins = (from: number, until: number, n: number, alpha: number): Extra[] =>
  Array.from({ length: n }, (_, k) => ({
    animal: 'orca' as const, from: from + k * 0.25, until, length: ORCA_M, alpha, behind: true,
    at: (l: Layout) => ({ x: l.orca.x + 1.2 + (k % 3) * 2.2, y: l.orca.y + 1.4 + Math.floor(k / 3) * 1.1 + (k % 2) * 0.5 }),
  }));

export const EXTRAS: readonly Extra[] = [
  { animal: 'stellerFemale', from: T.step7 + 1.6, until: T.punta, length: 2.9, at: besidePrey(2.9) },
  { animal: 'elephantSealFemale', from: T.females, until: T.recorded8 + 2, length: 3, at: besidePrey(3) },
  { animal: 'gray', from: T.step9 + 0.8, until: T.help + 0.5, length: 13.7, alpha: 0.42, behind: true, at: (l) => ({ x: l.prey.x + 0.6, y: l.prey.y + 1.9 }) },
  ...fins(T.friends, T.dolphins5, 3, 0.55),
  ...fins(T.groups, T.pelvic, 5, 0.5),
  ...[1, 2].map((k): Extra => ({ animal: 'orca', from: T.threeOrcas + k * 0.35, until: T.bremer + 2, length: ORCA_M, at: (l) => ({ x: l.orca.x + k * (ORCA_M + 0.15), y: l.orca.y }) })),
];

/** The orca gulps a whole small meal (fish only): it swims into the jaw. */
export interface Gulp {
  readonly at: number;
  readonly meal: AnimalId;
  readonly length: number;
}

export const GULPS: readonly Gulp[] = [
  { at: T.norway - 0.6, meal: 'herring', length: 0.36 },
  { at: T.picky + 0.4, meal: 'chinook', length: 0.9 },
];
