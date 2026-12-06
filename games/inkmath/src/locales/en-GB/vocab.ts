import type { Band } from '../../core/types';
import { allTiles } from './numbers';
import { RESIDENT_NAMES, HERO_NAME } from './names';

/**
 * Words allowed per reading band (docs/inkmath-design.md, "Text, reading level").
 *
 * TODO-verify: the statutory lists below (Appendix 1 common exception words, the
 * Years 3-4 spelling list) and the maths vocabulary were written from memory in
 * docs/inkmath-research.md (Part B), not copied from gov.uk. Check them against
 * Appendix 1 of the English programmes of study before release. The COMMON lists
 * stand in for a decodable-word list: high-frequency words a child reads at that
 * stage, chosen by hand; a new word must be added here on purpose.
 */
const words = (s: string): string[] => s.split(/[\s,]+/).filter(Boolean).map((w) => w.toLowerCase());

export const Y1_EXCEPTION = words(
  'the a do to today of said says are were was is his has I you your they be he me she we no go so by my here there where love come some one once ask friend school put push pull full house our',
);
export const Y2_EXCEPTION = words(
  'door floor poor because find kind mind behind child children wild climb most only both old cold gold hold told every everybody even great break steak pretty beautiful after fast last past father class grass pass plant path bath hour move prove improve sure sugar eye could should would who whole any many clothes busy people water again half money Mr Mrs parents Christmas',
);
export const Y34_SPELLING = words(
  'accident accidentally actual actually address answer appear arrive believe bicycle breath breathe build busy business calendar caught centre century certain circle complete consider continue decide describe different difficult disappear early earth eight eighth enough exercise experience experiment extreme famous favourite February forward forwards fruit grammar group guard guide heard heart height history imagine increase important interest island knowledge learn length library material medicine mention minute natural naughty notice occasion occasionally often opposite ordinary particular peculiar perhaps popular position possess possession possible potatoes pressure probably promise purpose quarter question recent regular reign remember sentence separate special straight strange strength suppose surprise therefore though although thought through various weight woman women',
);

export const MATHS_Y1 = words(
  'one more less than fewer most least equal to count number add plus altogether total take away subtract minus left equals bond half quarter whole long short tall heavy light full empty first next last before after today yesterday tomorrow morning afternoon evening o\'clock past coin note pence circle square triangle rectangle cube sphere cone pyramid turn right forwards backwards',
);
export const MATHS_Y2 = words(
  'tens ones digit greater order odd even sum difference how many tally pictogram table group array times multiply divide share groups double third three quarters inverse estimate measure centimetre metre gram kilogram litre temperature degrees minute hour pound change side vertex vertices edge face line symmetry angle clockwise anticlockwise pattern sequence',
);
export const MATHS_Y3 = words(
  'hundreds hundred product multiple remainder column columns estimate inverse tenth numerator denominator unit fraction equivalent perimeter millimetre noon midnight acute obtuse perpendicular parallel horizontal vertical bar chart scale axis round nearest exchange swap partition place value worth',
);

/** High-frequency words for r1-r2 (stand-in for a decodable list; see TODO-verify). */
const COMMON_R1 = words(
  'and it in on at up an am can did get got had him her its not yes big red hot fun run sit hop top tap jump stop look see let us we this that what with will hi he him then them back fix fixed help helps get make made it\'s let\'s i\'m good well best fish sea all on off now new old way day play plays',
);
const COMMON_R2 = words(
  'how which when if or but more each time each try tries side sides start end first next very much just like into out from over long find found tell keep keeps went goes going ready nice yes spot thing things',
);
/** Story and game words for r3 (Years 3-4 readers). */
const COMMON_R3 = words(
  `about along also as been between big bigger biggest both box brilliant broke build building builds carries carry catch change changing clapping clean colour comes counting crab crane cab coral cuttlefish dad does done down eel eggs everyone fact facts fills filter fins floor food for forward gate gift glowing grab grown-ups grows guess guesses happy have head her hermit hook ink inside job jobs jaws kelp lamp land lantern let level levels lost loud loading lot lots match missing makes moray moved name nearly nickname oyster oysters page painting pearl pearls pick pile player playing please pouch pufferfish puff put reads reading reef rest right rope says seahorse second set shell shells shoot shore smallest largest sign slip so spot stuck storm string strings stuck sure swim tells test their these thinking to too town treasure tried tries undo undoes up waiting wants watch watches weigh what where while who wiggle with work worked write written writes words zero your yours its leave game something went wrong load the again star starfish anemone bench arch chest glass fan sponge decoration decorations homes home welcome washed bottle open free fit grown out loud ups stops changing heavier side balance balances say said spot fixing gulps looks eat babies swim three hearts throat second jaws within glowing empty question checking checks own sum sums pile helps fix hundreds tens ones top small too right best guess guessed real nearest
  age animal apart arm arrow base bell card check classroom clear close compare desks fell few finish growing hint know lift map middle must near need other part pieces practise read same settings soon split step strong tape tie together use year yet halfway tick ticks`,
);

const NUMBER_WORDS = allTiles().flatMap((t) => t.split('-'));
const NAMES = words([...Object.values(RESIDENT_NAMES), HERO_NAME].join(' '));

const BY_BAND: Readonly<Record<Band, readonly string[][]>> = {
  r1: [Y1_EXCEPTION, MATHS_Y1, COMMON_R1],
  r2: [Y1_EXCEPTION, Y2_EXCEPTION, MATHS_Y1, MATHS_Y2, COMMON_R1, COMMON_R2],
  r3: [Y1_EXCEPTION, Y2_EXCEPTION, Y34_SPELLING, MATHS_Y1, MATHS_Y2, MATHS_Y3, COMMON_R1, COMMON_R2, COMMON_R3],
  r4: [Y1_EXCEPTION, Y2_EXCEPTION, Y34_SPELLING, MATHS_Y1, MATHS_Y2, MATHS_Y3, COMMON_R1, COMMON_R2, COMMON_R3],
};

const cache = new Map<Band, ReadonlySet<string>>();

/** Every word a text in this band may use: the band's lists, number words and names. */
export function allowedWords(band: Band): ReadonlySet<string> {
  let set = cache.get(band);
  if (!set) {
    set = new Set([...BY_BAND[band].flat(), ...NUMBER_WORDS, ...NAMES]);
    cache.set(band, set);
  }
  return set;
}
