import { FPS_LONG } from '../descent/frame';
import { SECTIONS, VOICE_S, WORDS } from './words';

/**
 * When everything happens in "Everything an Orca Hunts… Size Comparison",
 * in seconds of the video, read off the narration (words.ts) so every beat
 * lands on the word that names it. Sections follow script.md's blocks,
 * 0-based (block 1 is 0). Cues compare words without punctuation.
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
const s = sectionStart;

/** How long the end card holds after the last word: YouTube's shortest end screen. */
export const END_HOLD_S = 5;
export const LAST_WORD_S = Math.max(WORDS[WORDS.length - 1]!.end, VOICE_S - 0.2);
export const VIDEO_S = Math.round((LAST_WORD_S + END_HOLD_S) * FPS_LONG) / FPS_LONG;

const B0 = {
  lunge: said('mid-lunge'), you0: said("that's you"), twelve0: said('twelve real hunts'), fourteen0: said('fourteen-inch'),
  seventyTwo0: said('seventy-two'), everyAnimal0: said('every animal at'), source0: said('has a source'), white0: said('a great white', s(0)),
  seals0: said('seals washed'), except0: said('except one'), which0: said('which one'), smallest0: said('the smallest'),
} as const;

const B1 = {
  step1: said('step one'), fifth: said('fifth'), norway: said("norway's"), circle: said('they circle'), ball: said('tight'),
  whack: said('whack'), stunned: said('the stunned'), nuggets: said('nuggets'),
  step2: said('step two'), half2: said('half of you'), salish: said('salish'), spring: said('in spring'), all2: said('all they eat'),
  million: said('a million'), picky: said('picky'), caseOpen: said('the case against'),
} as const;

const B2 = {
  step3: said('step three'), ninety3: said('ninety pounds'), aleutian: said('aleutian'), crashed: said('crashed'), blamed: said('blamed'),
  model: said('its model'), inference: said('inference'), lawyers: said('lawyers'),
  step4: said('step four'), exactly4: said('exactly you'), quiet: said('go'), listen: said('seals listen'), silent: said('silent mode'),
  hereOn: said('from here on'), bigger4: said('bigger than you'),
} as const;

const B3 = {
  step5: said('step five'), bursts: said('bursts'), fastest: said('the fastest of all'), topSpeed: said("an orca's top"), tie: said('a tie'),
  friends: said('bring friends'), dolphins5: said('orcas are dolphins'), thirtyTwo: said('thirty-two feet'), marketing: said('great marketing'),
  shark5: said('a shark', s(3)),
} as const;

const B4 = {
  step6: said('step six'), africa: said('south africa'), describe: said('scientists describe'), starboard: said('starboard', s(4)),
  alone: said('alone'), over6: said('it was over'), burrito: said('microwave'), boat6: said('swam right past'), liver: said('liver'),
  second: said('a second shark'), earlier: said('an earlier study'), gansbaai: said('gansbaai'), vanished: said('vanished'),
  bronze: said('bronze'), fear: said('fear at the top'), chased6: said('chased off'), onBeach: said('right on the beach'),
} as const;

const B5 = {
  step7: said('step seven'), twoOfYou: said('almost two of you'), punta: said('punta'), wild: said('wild'), charge: said('they charge'),
  snatch: said('snatch'), wriggle: said('wriggle'), some: said('only some'), halfTime: said('half the time'), share: said('share the food'),
  beachDay: said('beach day'), next7: said('next the biggest'),
} as const;

const B6 = {
  step8: said('step eight'), sofa: said('sofa'), halfOrca: said('half an orca'), females: said('the females'), recorded8: said('recorded taking'),
  cleverest: said('cleverest'), notBeach: said("doesn't happen"), onIce: said('it happens on ice'), wave8: said('starts with a wave'),
} as const;

const B7 = {
  antarctica: said('antarctica'), safe: said('totally safe'), lineUp: said('line up'), swimAt: said('they swim at'), wave: said('push a wave'),
  sweeps: said('sweeps'), knocks: said('knocks'), described: said('scientists described'), counted: said('counted'), hours: said('seventy-five hours'),
  attacks: said('twenty-two attacks'), fourWaves: said('four waves'), halfHour: said('half an hour'), washed: said('was washed'),
  spooky: said('spooky'), weddell: said('weddell'), fourteen8: said('fourteen of the fifteen'), favorite: said('a favorite'),
  afraid: said('afraid'), hold8: said('hold that thought'),
} as const;

const B8 = {
  game: s(8), eat9: said('eat and grow', s(8)), site: said('16bitink', s(8)), backOff: said('back off', s(8)),
} as const;

const B9 = {
  step9: said('step nine'), thousand9: said('two thousand'), team9: said('one team spent'), fourKills: said('only four kills'),
  mothers: said('the mothers'), defended: said('defended'), help: said('and sometimes help'), humpbacks: said('humpbacks', s(9)),
  crash: said('crash orca'), study115: said('one study pulled'), started: said('humpbacks started'), shielded: said('shielded'),
  sunfish: said('sunfish'), bodyguards: said('bodyguards'), calves: said('only the calves'), backAway: said('back away from'),
} as const;

const B10 = {
  iceland: said('off iceland'), chased: said('chased', s(10)), sixtyEight: said('sixty-eight'), twentyEight: said('twenty-eight'),
  porpoising: said('porpoising'), running: said('running away'), explain: said('explain'), sperm11: said('and sperm whales'),
  california11: said('off california'), ring: said('formed a ring'), tails: said('tails out'), notSave: said("didn't save"),
  teamwork: said('teamwork'), backLadder: said('back to the ladder'), twice: said('twice as long'),
} as const;

const B11 = {
  step10: said('step ten'), three10: said('about three of you'), gulf: said("mexico's gulf"), fourAttacks: said('four attacks'),
  moctezuma: said('moctezuma'), groups: said('groups of five'), pelvic: said('pelvic'), youngster: said('youngster'),
  grown10: said('a grown whale shark'), armor: said('armor'), longer10: said('longer than the orca', s(11)),
} as const;

const B12 = {
  step11: said('step eleven'), sixYou: said('over six of you'), firstPrey: said('the first prey'), pounds11: said('twenty thousand'),
  record11: said('on the record'), tenTons: said('ten tons'), remember: said('and remember'), lastStep: said('the last step'),
  until2019: said('until 2019'),
} as const;

const B13 = {
  step12: said('step twelve'), elevenYou: said('around eleven'), threeOrcas: said('almost three orcas'), bremer: said('bremer'),
  march: said('march'), firstTime: said('for the first time'), howDo: said('how do you take'), twelveTo: said('twelve to fourteen'),
  third: said('a third of its'), females13: said('led by females'), offScreen: said("we'll leave"), seventy: said('seventy orcas'),
  crowd: said('whole crowd'), fifty: said('around fifty'), hundredFifty: said('a hundred and fifty'), calf13: said('two weeks later'),
  y2021: said('2021'), threeBlue: said('three blue whales'), sixteen13: said('at least sixteen'), biggestDolphin: said('the biggest dolphin on earth'),
  dontHunt: said("is there anything on this ladder they don't"),
} as const;

const B14 = {
  lookAgain: said('look at the ladder'), herring15: said('a herring', s(14)), white15: said('a great white', s(14)), blue15: said('a blue whale', s(14)),
  standing: said('standing next'), you15: said('you', s(14) + 8), noConfirmed: said('no confirmed'), bite: said('there was a bite'),
  strange: said('the strange part'), thirtyFour: said('thirty-four'), across: said('across about'), fish15: said('fish', s(14) + 30),
  waited: said('waited'), seven15: said('seven times'), tookBack: said('took it back'), caution: said('urge caution'),
} as const;

const B15 = {
  boats: said('sink boats'), since2020: said('since 2020'), rudders: said('rudders'), hundreds: said('hundreds of times'), sunk: said('have sunk'),
  nobody: said('nobody has been'), oneInFive: said('one run-in in five'), revenge: said('revenge'), unproven: said('unproven'),
  gladis: said('one idea'), fad: said('just a fad'), eitherWay: said('either way'), notPeople: said('not the people'), presents: said('except the one animal'),
  which16: said('which hunt'), start16: said('if you want to start'), inkfish2: said('inkfish', s(15)), site2: said('16bitink', s(15)),
} as const;

/** Every beat, by name. */
export const T = { ...B0, ...B1, ...B2, ...B3, ...B4, ...B5, ...B6, ...B7, ...B8, ...B9, ...B10, ...B11, ...B12, ...B13, ...B14, ...B15 } as const;
