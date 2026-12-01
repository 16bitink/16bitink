import { FPS_LONG } from '../descent/frame';
import { SECTIONS, VOICE_S, WORDS } from './words';

/**
 * When everything happens in "Whale Size Comparison… But Every Whale Is
 * Real", in seconds of the video, read off the narration (words.ts) so every
 * beat lands on the word that names it. Sections follow script.md's blocks,
 * 0-based: 0 cold open, 1 vaquita + harbour porpoise, 2 bottlenose + beluga,
 * 3 narwhal, 4 pilot whale + orca, 5 gray whale, 6 humpback, 7 sperm whale,
 * 8 the sperm whale combo, 9 the game, 10 bowhead, 11 fin whale, 12 blue
 * whale, 13 the twist. Cues compare words without punctuation.
 */

const bare = (s: string): string => s.toLowerCase().replace(/[^a-z0-9'-]/g, '');

/** When `text` is first said at or after `after` seconds (a word or a few words in a row). */
export function said(text: string, after = 0): number {
  const want = text.split(/\s+/).map(bare);
  for (let i = 0; i + want.length <= WORDS.length; i++) {
    if (WORDS[i]!.start < after) continue;
    if (want.every((w, k) => bare(WORDS[i + k]!.text) === w)) return WORDS[i]!.start;
  }
  throw new Error(`"${text}" isn't said after ${after}s`);
}

export const sectionStart = (i: number): number => SECTIONS[i]!.start;
export const sectionEnd = (i: number): number => SECTIONS[i]!.end;
const s = sectionStart;

/** How long the end card holds after the last word: YouTube's shortest end screen. */
export const END_HOLD_S = 5;
export const LAST_WORD_S = Math.max(WORDS[WORDS.length - 1]!.end, VOICE_S - 0.2);
export const VIDEO_S = Math.round((LAST_WORD_S + END_HOLD_S) * FPS_LONG) / FPS_LONG;

/** Block 0: cold open. */
const B0 = {
  you0: said("that's you"),
  thirteen0: said('thirteen real whales'),
  dolphins0: said('dolphins and porpoises'),
  under0: said('from under five'),
  ninety8: said('ninety-eight feet'),
  hundredTen0: said('a hundred and ten'),
  notHere: said('not here'),
  source0: said('real source'),
  survive: said("won't survive"),
  bigger0: said('bigger than anything'),
  first0: said('but first'),
  smallest0: said('the smallest'),
} as const;

/** Block 1: vaquita, harbour porpoise. */
const B1 = {
  step1: said('step one'),
  pounds1: said('sixty-five'),
  shorter: said('shorter'),
  smallFish: said('small fish'),
  rare: said('very very rare'),
  y2025: said('2025', s(1)),
  mother: said('mother'),
  stillHere: said('still here'),
  step2: said('step two'),
  exactly: said('exactly you'),
  range2: said('five to five'),
  herring2: said('herring', s(1)),
  eye2: said('eye to eye'),
  enjoy: said('enjoy it'),
  rightNow: said('right now'),
} as const;

/** Block 2: bottlenose, beluga. */
const B2 = {
  step3: said('step three'),
  fish3: said('fish and squid'),
  range3: said('is a range'),
  pick: said('pick one'),
  step4: said('step four'),
  sixteen: said('sixteen', s(2)),
  pounds4: said('thirty-one hundred'),
  salmon4: said('salmon', s(2)),
  hold: said('hold onto'),
  click3: said('click', s(2)),
  giant3: said('giant squid', s(2)),
} as const;

/** Block 3: narwhal. */
const B3 = {
  step5: said('step five'),
  tusk: said('plus a tusk'),
  halibut: said('greenland halibut'),
  cod: said('arctic cod'),
  tooth: said('a tooth'),
  canine: said('left canine'),
  nerves: said('millions'),
  toothache: said('toothache'),
  dives: said('dives deep'),
  sixThousand4: said('six thousand feet'),
  notThink: said('what you think'),
} as const;

/** Block 4: pilot whale, orca. */
const B4 = {
  step6: said('step six'),
  squid6: said('squid and fish'),
  step7: said('step seven'),
  thirtyTwo: said('thirty-two feet'),
  pounds7: said('twenty-two thousand'),
  whatEats: said('what it eats'),
  salmon7: said('eats salmon'),
  biggs: said("bigg's"),
  twist5: said("here's the twist"),
  dolphin5: said('is a dolphin'),
  killer: said('killer whale'),
  killerDolphin: said('killer dolphin'),
  countAs: said('so does a dolphin'),
  nobody: said('nobody argues'),
  bigFast: said('big fast'),
} as const;

/** Block 5: gray whale. */
const B5 = {
  jump: said('sizes jump'),
  double: said('nearly double'),
  step8: said('step eight'),
  lieDown: said('lie down'),
  range8: said('forty-two to'),
  mud: said('the mud'),
  amphipods: said('amphipods'),
  sand: said('side of sand'),
  trap: said('a trap'),
} as const;

/** Block 6: humpback. */
const B6 = {
  step9: said('step nine'),
  net: said('a net'),
  krill9: said('krill and herring'),
  comesUp: said('comes up'),
  gulp9: said('gulp', s(6)),
  breath: said('own breath'),
  sixty9: said('up to sixty feet'),
  fiftySeven: said('fifty-seven'),
  doubted: said('both doubted'),
  click6: said('click', s(6)),
} as const;

/** Block 7: sperm whale, its real size. */
const B7 = {
  step10: said('step ten'),
  head10: said('that head'),
  tons10: said('forty-five tons'),
  eightyFive: said('eighty-five feet'),
  claimed: said('claimed'),
  curves: said('curves'),
  guinness: said('the figure guinness'),
  kuril: said('kuril'),
  longest: said('the longest in the whaling'),
  both10: said('whaling-era numbers'),
  amazing: said('amazing part'),
} as const;

/** Block 8: the sperm whale combo. */
const B8 = {
  first8: said('first the click'),
  db236: said('thirty-six decibels'),
  louder: said('louder'),
  careful: said('careful though'),
  deep8: said('next how deep'),
  normal: said('normal dive'),
  past: said('past six thousand'),
  narwhal8: said("the narwhal's number"),
  deeper: said('goes deeper'),
  beaked: said('beaked whale'),
  twoHours: said('two hours'),
  brain8: said('and the brain'),
  biggestBrain: said('the biggest brain'),
  lot: said('a lot of brain'),
  dark: said('in the dark'),
  giant8: said('giant squid', s(8)),
} as const;

/** Block 9: the game. */
const B9 = {
  game: s(9),
  eat9: said('eat and grow', s(9)),
  site: said('16bitink', s(9)),
  twoHundred9: said('two hundred years', s(9)),
} as const;

/** Block 10: bowhead. */
const B10 = {
  step11: said('step eleven'),
  hundredTons: said('a hundred tons'),
  double11: said('more than double'),
  strains: said('strains copepods'),
  perYear: said('a year', s(10)),
  in2007: said('2007'),
  patented: said('patented'),
  aged: said('that whale was'),
  century: said('a century'),
  eyeLens: said('eye-lens'),
  overTwoHundred: said('were over two'),
  noaa11: said('noaa says'),
  happy: said('happy birthday'),
} as const;

/** Block 11: fin whale. */
const B11 = {
  step12: said('step twelve'),
  orcas12: said('three orcas'),
  fortyFifty: said('forty to fifty'),
  twoTons: said('two tons of krill'),
  krill12: said('krill herring and capelin'),
  verified: said('biggest verified'),
  fifteen12: said('almost fifteen'),
  ninety12: said('almost ninety'),
  numberTwo: said('number two'),
  oneLeft: said('one whale left'),
  notOnLadder: said("isn't on the ladder"),
} as const;

/** Block 12: blue whale. */
const B12 = {
  step13: said('step thirteen'),
  weighs: said('weighs eighty'),
  krill13: said('six tons of krill'),
  ten13: said('hundred-and-ten-foot'),
  y1909: said('1909'),
  official: said('official pages'),
  eightyEight: said('eighty-eight blue whales'),
  suspicion: said('suspicion'),
  bestAccepted: said('best accepted'),
  seventeen: said('seventeen of you'),
  heart: said('its heart'),
  preserved: said('preserved'),
  golf: said('golf cart'),
  heartKnown: said('biggest heart known'),
  swim: said('swim through'),
  artery: said('main artery'),
  headFits: said('your head'),
  restOf: said('the rest of you'),
  tongue: said('its tongue'),
  elephant: said('elephant'),
  loudest: said('the loudest animal'),
  halfTrue: said('half true'),
  quieter: said('quieter'),
  farther: said('carries farther'),
} as const;

/** Block 13: the twist and the close. */
const B13 = {
  biggestEver: s(13),
  in2023: said('2023'),
  perucetus: said('perucetus colossus'),
  fiftySix: said('fifty-six to sixty-six'),
  tons375: said('seventy-five tons'),
  weigh: said('how do you weigh'),
  y2024: said('2024'),
  seventy14: said('about seventy'),
  y2025b: said('2025', s(13)),
  forty14: said('about forty'),
  sweater: said('sweater'),
  blue14: said('and the blue whale', s(13)),
  heaviestKnown: said('still the heaviest'),
  dinos: said('even the biggest dinosaurs'),
  argentino: said('argentinosaurus'),
  fewSci: said('a few scientists'),
  newborn: said('a newborn blue whale'),
  gains: said('gains about'),
  bornAlmost: said('born almost'),
  which: said('so which whale'),
  start14: said('if you want to start'),
  inkfish2: said('inkfish', s(13)),
  site2: said('16bitink', s(13)),
} as const;

/** Every beat, by name. */
export const T = { ...B0, ...B1, ...B2, ...B3, ...B4, ...B5, ...B6, ...B7, ...B8, ...B9, ...B10, ...B11, ...B12, ...B13 } as const;

/** The beats block by block (script.md's blocks, 0-based), for the test that each lands inside its block. */
export const BEATS_BY_BLOCK: readonly Readonly<Record<string, number>>[] = [B0, B1, B2, B3, B4, B5, B6, B7, B8, B9, B10, B11, B12, B13];
