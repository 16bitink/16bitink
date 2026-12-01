import type { WhaleId } from './art/ids';
import type { Verdict } from './ladder';
import { T } from './timeline';

/**
 * Every number on screen that isn't the step counter, each with its stamp
 * (script.md's on-screen plans, after its fact-check): the tags in the top
 * band, the ghosts (a claimed or recorded size drawn as a dashed outline from
 * the same snout tip, stamped, crossed out or shrunk to the real one) and
 * the extra whales (the vaquita's calf, the sperm whale beside the bowhead,
 * three orcas along the fin whale). US first, metric in brackets; US tons
 * are TONS and metric are TONNES.
 */

export type TagInk = 'paper' | 'yellow' | 'green' | 'red';

export interface Tag {
  readonly at: number;
  readonly until: number;
  readonly text: string;
  readonly stamp?: Verdict;
  readonly sub?: string;
  /** When it's struck through in red. */
  readonly cross?: number;
  /** Yellow lines are the narrator's own asides, not facts. */
  readonly ink?: TagInk;
}

export interface Ghost {
  readonly whale: WhaleId;
  readonly from: number;
  readonly until: number;
  /** Metres. */
  readonly length: number;
  readonly label: string;
  readonly sub?: string;
  readonly stamp: Verdict | '?';
  readonly stampAt: number;
  readonly cross?: number;
  /** Shrinks to the real size at `at`, relabelled. */
  readonly shrink?: { readonly at: number; readonly length: number; readonly label: string; readonly sub?: string; readonly stamp: Verdict };
  /** Raised above the step's whale by this many of its own depths (stacked ghosts). */
  readonly lift?: number;
}

export interface Extra {
  readonly whale: WhaleId;
  readonly from: number;
  readonly until: number;
  /** Metres. */
  readonly length: number;
  /** Where its snout sits, world metres. */
  readonly x: number;
  readonly y: number;
  readonly alpha?: number;
}

const tag = (at: number, until: number, text: string, stamp?: Verdict, sub?: string, more: Partial<Tag> = {}): Tag => ({ at, until, text, stamp, sub, ...more });
const aside = (at: number, until: number, text: string): Tag => ({ at, until, text, ink: 'yellow' });

export const TAGS: readonly Tag[] = [
  // 0 · cold open
  aside(T.you0 + 0.3, T.thirteen0, 'YOU · 5 FT 9 IN (1.75 M)'),
  tag(T.under0, T.hundredTen0 - 0.2, '4.9 FT (1.5 M) → 98 FT (29.9 M)', 'MEASURED', '13 REAL WHALES'),
  // 1 · vaquita, harbour porpoise
  tag(T.pounds1, T.rare, '65–120 LB (29–54 KG)', 'REPORTED'),
  tag(T.smallFish, T.rare, 'SMALL FISH · SHRIMP · SQUID', 'REPORTED'),
  tag(T.mother, T.step2 - 0.3, 'MOTHER 4.9 FT (1.5 M) · CALF 3.6 FT (1.1 M)', 'MEASURED', 'PHOTOGRAPHED 2025'),
  aside(T.stillHere, T.step2 - 0.2, 'STILL HERE'),
  aside(T.exactly, T.range2, 'ALMOST EXACTLY YOU'),
  tag(T.range2, T.eye2 + 0.5, '135–170 LB (61–77 KG)', 'REPORTED'),
  tag(T.herring2, T.eye2 + 0.5, 'HERRING AND MACKEREL', 'REPORTED'),
  aside(T.eye2, T.rightNow, 'SWIM BUDDY?'),
  aside(T.enjoy, T.step3 - 0.3, 'NOBODY BIGGER THAN YOU… YET'),
  // 2 · bottlenose, beluga
  aside(T.step3 + 0.4, T.fish3, "NOW THEY'RE BIGGER THAN YOU"),
  tag(T.fish3, T.range3, 'FISH AND SQUID', 'REPORTED'),
  tag(T.pounds4, T.salmon4, 'AVG 3,150 LB (1,430 KG)', 'REPORTED'),
  tag(T.salmon4, T.hold, 'FOLLOWS SALMON RUNS INTO RIVER MOUTHS', 'REPORTED'),
  aside(T.giant3, T.step5 - 0.3, '…AND IT HUNTS GIANT SQUID'),
  // 3 · narwhal
  tag(T.tusk, T.halibut, '+ UP TO 9 FT (2.7 M) · = 1.6 YOU', 'REPORTED', 'THE TUSK'),
  tag(T.halibut, T.tooth - 0.3, 'GREENLAND HALIBUT AND ARCTIC COD', 'REPORTED'),
  tag(T.dives, T.notThink, '5,827 FT (1,776 M) · DIVE RECORD', 'REPORTED', 'REMEMBER THAT NUMBER'),
  // 4 · pilot whale, orca
  tag(T.squid6, T.step7 - 0.3, 'HUNTS SQUID AND FISH', 'REPORTED'),
  tag(T.pounds7, T.whatEats, 'UP TO 11 TONS · 22,000 LB (~10 TONNES)', 'REPORTED'),
  tag(T.dolphin5, T.countAs, 'DOLPHIN FAMILY · BIGGEST DOLPHIN', 'REPORTED'),
  tag(T.killer, T.countAs, '"KILLER WHALE"', undefined, undefined, { cross: T.killerDolphin }),
  aside(T.killerDolphin, T.countAs, 'KILLER DOLPHIN?'),
  aside(T.nobody, T.jump - 0.3, 'FROM HERE ON: NOBODY ARGUES'),
  // 5 · gray whale
  aside(T.jump + 0.3, T.step8 + 1, '25 FT (7.6 M) → 45 FT (13.7 M) · NEARLY X2'),
  tag(T.range8, T.mud, '42–49 FT (12.8–14.9 M)', 'REPORTED', "NOAA'S COUNT"),
  tag(T.mud, T.sand, 'SCOOPS UP SEAFLOOR FOR AMPHIPODS', 'REPORTED'),
  aside(T.sand, T.trap, '+ SAND'),
  // 6 · humpback (the bubble net is its own cut-in)
  tag(T.fiftySeven, T.click6, '57 FT (17.4 M) · 61 FT (18.6 M)', 'RECORDS DOUBTED'),
  aside(T.click6, T.step10 - 0.3, 'CLICK… AND BRAIN: NEXT'),
  // 7 · sperm whale
  tag(T.tons10, T.eightyFive, '45 TONS · 90,000 LB (~41 TONNES)', 'REPORTED'),
  tag(T.curves, T.guinness, 'OLD LENGTHS: MEASURED ALONG THE CURVES', 'NEVER VERIFIED'),
  aside(T.both10, T.first8 - 0.4, 'WHALING-ERA NUMBERS, BOTH'),
  // 10 · bowhead
  aside(T.step11 + 1.2, T.hundredTons - 0.2, 'SAME LENGTH AS THE SPERM WHALE'),
  tag(T.hundredTons, T.strains, 'UP TO 100 TONS · 200,000 LB (91 TONNES)', 'REPORTED'),
  tag(T.double11, T.strains + 1.5, 'SPERM WHALE 45 TONS (41 TONNES) · BOWHEAD 100 TONS (91 TONNES)', 'REPORTED'),
  tag(T.perYear, T.in2007 - 0.2, '~100 TONNES · OVER 220,000 LB OF FOOD A YEAR', 'REPORTED'),
  // 11 · fin whale
  aside(T.orcas12, T.fortyFifty, '= 2.8 ORCAS, NOSE TO TAIL'),
  tag(T.fortyFifty, T.twoTons, '40–50 TONS (36–45 TONNES)', 'REPORTED'),
  aside(T.numberTwo, T.oneLeft, '#2'),
  aside(T.notOnLadder, T.step13 - 0.3, '…AND ONE ANIMAL NOT ON THE LADDER'),
  // 12 · blue whale (the heart, artery, tongue and loudest are panels)
  tag(T.weighs, T.krill13, '79–149 TONS (72–135 TONNES) · TYPICAL', 'ESTIMATED'),
  tag(T.krill13, T.ten13, 'UP TO 6 TONS (~5.4 TONNES) OF KRILL A DAY', 'REPORTED'),
  tag(T.suspicion, T.heart - 0.3, 'EARLY LENGTHS OVER 100 FT (30.5 M): SUSPECT', 'REPORTED', 'McCLAIN 2015'),
];

export const GHOSTS: readonly Ghost[] = [
  // The cold open's 110 ft blue whale (paid off in block 12).
  { whale: 'blue', from: T.hundredTen0, until: T.source0, length: 33.6, label: '110 FT (33.6 M)', stamp: '?', stampAt: T.notHere },
  { whale: 'beluga', from: T.sixteen, until: T.hold, length: 4.9, label: 'UP TO 16 FT (4.9 M)', stamp: 'REPORTED', stampAt: T.sixteen + 0.6 },
  { whale: 'orca', from: T.thirtyTwo, until: T.whatEats, length: 9.8, label: 'UP TO 32 FT (9.8 M) · = 5.6 YOU', stamp: 'REPORTED', stampAt: T.thirtyTwo + 0.8 },
  {
    whale: 'humpback', from: T.sixty9, until: T.click6, length: 18.3, label: '~60 FT (18.3 M) · = 10.4 YOU', stamp: 'RECORDS DOUBTED', stampAt: T.doubted,
    shrink: { at: T.doubted + 0.7, length: 14.6, label: '48 FT (14.6 M) · = 8.3 YOU', stamp: 'REPORTED' },
  },
  {
    whale: 'sperm', from: T.eightyFive, until: T.first8, length: 25.9, label: '85 FT (25.9 M) · = 14.8 YOU', sub: 'ESSEX · 1820', stamp: 'CLAIMED', stampAt: T.claimed, cross: T.curves + 1.2,
    shrink: { at: T.guinness, length: 20.7, label: '68 FT (20.7 M) · = 11.8 YOU', sub: 'MALE · 1950 · KURIL ISLANDS · GUINNESS', stamp: 'REPORTED' },
  },
  { whale: 'sperm', from: T.longest, until: T.first8, length: 24, label: '79 FT (24 M) · = 13.7 YOU', sub: 'MALE · 1933 · WHALING RECORDS', stamp: 'REPORTED', stampAt: T.longest + 1.6, lift: 1.4 },
  { whale: 'bowhead', from: T.hundredTons - 0.6, until: T.strains, length: 19, label: 'UP TO 62 FT (19 M) · = 10.8 YOU', stamp: 'REPORTED', stampAt: T.hundredTons + 0.2 },
  { whale: 'fin', from: T.verified, until: T.numberTwo, length: 25.9, label: '85 FT (25.9 M) · = 14.8 YOU', sub: 'FEMALE · 1936–38 SEASON · INSPECTOR-VERIFIED', stamp: 'MEASURED', stampAt: T.fifteen12 },
  { whale: 'fin', from: T.ninety12, until: T.numberTwo, length: 27.3, label: '89.6 FT (27.3 M)', stamp: 'REPORTED', stampAt: T.ninety12 + 1.2, lift: 1.6 },
  {
    whale: 'blue', from: T.ten13, until: T.heart, length: 33.6, label: '110 FT (33.6 M) · = 19.1 YOU', sub: 'NOAA PAGE · 1909 LEDGER', stamp: 'NEVER RELIABLY MEASURED', stampAt: T.suspicion, cross: T.suspicion + 0.6,
    shrink: { at: T.bestAccepted, length: 29.9, label: '98 FT (29.9 M) · = 17.0 YOU', sub: 'BEST ACCEPTED MEASUREMENT', stamp: 'MEASURED' },
  },
];

/** World metres of the step whale's snout, as camera.ts places it (repeated here to place the extras). */
const snout = (len: number): { x: number; y: number } => ({ x: 0.22 + 0.1 * len, y: 0.05 + 0.15 * len });

export const EXTRAS: readonly Extra[] = [
  { whale: 'vaquita', from: T.mother, until: T.step2, length: 1.1, x: snout(1.5).x + 0.3, y: snout(1.5).y + 0.55 },
  { whale: 'sperm', from: T.step11, until: T.hundredTons, length: 16, x: snout(16).x, y: snout(16).y + 5.2, alpha: 0.55 },
  ...[0, 1, 2].map((k): Extra => ({ whale: 'orca', from: T.orcas12 + k * 0.3, until: T.fortyFifty + 0.6, length: 7.6, x: snout(21.5).x + k * 7.7, y: snout(21.5).y + 5.4 })),
];

/** The tag band's rows (top of the frame) and each tag's row: the first row free when it appears. */
export const TAG_ROWS = [64, 184, 304, 424] as const;
export const TAG_X = 1270;
export const TAG_MAX_W = 1180;

export const TAG_ROW: readonly number[] = (() => {
  const busy: number[] = TAG_ROWS.map(() => -Infinity);
  const order = TAGS.map((_, i) => i).sort((a, b) => TAGS[a]!.at - TAGS[b]!.at);
  const out: number[] = TAGS.map(() => -1);
  for (const i of order) {
    const tg = TAGS[i]!;
    const row = busy.findIndex((until) => until <= tg.at);
    out[i] = row;
    if (row >= 0) busy[row] = tg.until + 0.35;
  }
  return out;
})();

/** The ghosts' labels: centred over the ghost, kept this far inside the frame (stage.ts draws them). */
export const GHOST_LABEL_W = 980;
export const GHOST_LABEL_X: readonly [number, number] = [20 + GHOST_LABEL_W / 2, 1900 - GHOST_LABEL_W / 2];
