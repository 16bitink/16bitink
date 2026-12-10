import { FPS_LONG } from '../descent/frame';
import { SECTIONS, VOICE_S, WORDS } from './words';

/**
 * When everything happens in "Your Life as Every Rank in an Orca Pod", in
 * seconds of the video, read off the narration (words.ts) so every beat lands
 * on the word that names it. Blocks are 0-based (script.md's block 1 is 0);
 * `b(i, '…')` finds a phrase inside block i. Cues compare words without
 * punctuation or case.
 */

const bare = (s: string): string => s.toLowerCase().replace(/[^a-z0-9'-]/g, '');

/** When `text` is first said at or after `after` seconds (a word or a few words in a row). */
export function said(text: string, after = 0): number {
  const want = text.split(/\s+/).map(bare);
  for (let i = 0; i + want.length <= WORDS.length; i++) {
    if (WORDS[i]!.start < after) continue;
    if (want.every((w, k) => bare(WORDS[i + k]!.text) === w)) return WORDS[i]!.start;
  }
  throw new Error(`orcapod: "${text}" isn't said after ${after}s`);
}

export const sectionStart = (i: number): number => SECTIONS[i]!.start;
export const sectionEnd = (i: number): number => SECTIONS[i]!.end;
const b = (i: number, text: string): number => said(text, sectionStart(i));

/** How long the end card holds after the last word: YouTube's shortest end screen. */
export const END_HOLD_S = 5;
export const LAST_WORD_S = Math.max(WORDS[WORDS.length - 1]!.end, VOICE_S - 0.2);
export const VIDEO_S = Math.round((LAST_WORD_S + END_HOLD_S) * FPS_LONG) / FPS_LONG;

const B1 = {
  tall0: b(0, 'almost as tall'), belongs0: b(0, 'it belongs'), bull0: b(0, 'a full-grown bull'), today0: b(0, 'today'), game0: b(0, 'like a game'),
  six0: b(0, 'six levels'), newborn0: b(0, 'a newborn'), runs0: b(0, 'runs the whole'), source0: b(0, 'has a source'), strange0: b(0, 'the strange part'),
  notBiggest0: b(0, 'not the biggest'), first0: b(0, 'but first'), levelOne0: b(0, 'level one'),
} as const;

const B2 = {
  lvl1: b(1, 'level one'), resident: b(1, 'southern resident'), months: b(1, 'seventeen months'), yearHalf: b(1, 'a year and a half'),
  born: b(1, "now you're born"), seven2: b(1, 'about seven feet'), longer2: b(1, 'already longer'), job: b(1, 'first job'), breathe: b(1, 'and breathe'),
  tutorial: b(1, 'no tutorial'), milk: b(1, 'nothing but milk'), look2: b(1, 'and look at yourself'), orange: b(1, 'orange'), peachy: b(1, 'peachy'),
  explain2: b(1, 'one explanation'), bw: b(1, 'black and white'),
} as const;

const B3 = {
  creases: b(2, 'those creases'), packaging: b(2, 'factory packaging'), spot: b(2, 'researchers use them'), hardest: b(2, 'hardest'),
  third: b(2, 'about a third'), half3: b(2, 'roughly half'), close3: b(2, 'keeps you close'), sleep: b(2, 'and sleep'), study3: b(2, 'one small study'),
  other3: b(2, 'other scientists'), survive3: b(2, 'survive all that'), lvl2: b(2, 'level two'),
} as const;

const B4 = {
  lvl2b: b(3, 'level two'), dialect: b(3, 'dialect'), calls4: b(3, 'resident orcas talk'), seven17: b(3, 'between seven and seventeen'),
  notBorn: b(3, "you're not born"), copying: b(3, 'by copying'), accents: b(3, 'orcas have accents'), jkl: b(3, 'the three southern'),
  different4: b(3, 'a little different'), drift: b(3, 'the calls drift'), study4: b(3, 'in one study'), suggests: b(3, 'in a way that suggests'),
  clan: b(3, 'a clan'), every4: b(3, 'every southern resident'), trends: b(3, 'orcas have trends'),
} as const;

const B5 = {
  rule: b(4, 'the biggest rule'), never5: b(4, 'never'), matriline: b(4, 'your matriline'), dinner: b(4, 'at dinnertime'), canada: b(4, 'up in canada'),
  most5: b(4, 'most of them'), family5: b(4, 'mostly with close'), weird: b(4, 'the weird stuff'), hat1987: b(4, 'in 1987'), hat: b(4, 'like a hat'),
  months5: b(4, 'within a few months'), faded: b(4, 'the trend faded'), blackberry: b(4, 'blackberry'), lvl3pre: b(4, 'level three'),
} as const;

const B6 = {
  lvl3: b(5, 'level three'), splits: b(5, 'splits'), boy6: b(5, "if you're a boy"), grow6: b(5, 'your dorsal fin'),
  thirteen: b(5, 'about thirteen'), nine18: b(5, 'anywhere from nine'), keeps6: b(5, 'and it keeps going'), nickname: b(5, 'even have a nickname'),
  sprouter: b(5, 'a sprouter'), official: b(5, 'not an official'), girlsFins: b(5, "girls' fins grow"), taller6: b(5, 'much taller'), ladies: b(5, 'ladies'),
} as const;

const B7 = {
  lvl4: b(6, 'level four'), twentyOne: b(6, 'twenty-one feet'), firstCalf: b(6, 'your first calf'), every5: b(6, 'about every five'), five7: b(6, 'almost five'),
  dad: b(6, 'and the dad'), dna: b(6, 'dna tests'), often7: b(6, 'often from another'), j1: b(6, 'j-one'), half7: b(6, 'about half'), why7: b(6, 'why so often'),
  dating: b(6, 'orca dating'), dads7: b(6, "dads don't help"), home7: b(6, 'orca dads go home'),
} as const;

const B8 = {
  hardest8: b(7, 'hardest one to watch'), july: b(7, 'in july'), tahlequah: b(7, 'tahlequah'), lived: b(7, 'lived only'), letGo: b(7, "didn't let go"),
  days17: b(7, 'for seventeen days'), thousand: b(7, 'a thousand miles'), finally: b(7, 'finally let it go'), cant: b(7, "scientists can't know"),
  grief: b(7, 'grief'), chinook8: b(7, 'not enough chinook'),
} as const;

const B9 = {
  story: b(8, "tahlequah's story"), phoenix: b(8, 'phoenix'), late2024: b(8, 'in late 2024'), early2025: b(8, 'in early 2025'), sons2: b(8, 'two living sons'),
  games: b(8, 'we make games'), inkfish9: b(8, 'in inkfish'), eat9: b(8, 'then eat'), site9: b(8, '16bitink'), remember9: b(8, 'boys, welcome back') - 0.9,
  welcome: b(8, 'welcome back'), problem: b(8, 'big problem'),
} as const;

const B10 = {
  lvl5: b(9, 'level five'), grown10: b(9, 'fully grown'), biggest10: b(9, 'the biggest orca in the family'), four10: b(9, 'four of you'),
  record10: b(9, 'the biggest orcas on record'), thirtyTwo: b(9, 'thirty-two feet'), notHere: b(9, "aren't from around"), flex: b(9, 'your real flex'),
  yours10: b(9, 'yours ends up'), girls10: b(9, "the girls' fins"), tell10: b(9, 'tell every orca'), easiest: b(9, 'the easiest'),
  boss10: b(9, 'must be the boss'), notClose: b(9, 'not even close'),
} as const;

const B11 = {
  mama: b(10, "mama's boy"), shares11: b(10, 'she still shares'), forty11: b(10, 'one study followed'), every11: b(10, 'every son who'),
  half11: b(10, 'about half'), shrink: b(10, "didn't shrink"), daughters: b(10, 'daughters'), noCost: b(10, 'no clear cost'), less11: b(10, 'share less'),
  room: b(10, 'room service'), thanks: b(10, 'thanks, son'), idea11: b(10, 'one idea'), giving: b(10, 'giving away'), harder: sectionEnd(10) - 0.6,
} as const;

const B12 = {
  scary: b(11, 'the scary part'), six100: b(11, 'almost six hundred'), fourteen: b(11, 'fourteen times'), lost12: b(11, 'lost without'),
  lifespans: b(11, 'in the lifespans'), males12: b(11, 'males live about'), females12: b(11, 'females about fifty'), northern12: b(11, 'among the northern'),
  thirtyFour: b(11, 'by thirty-four'), fortyOne: b(11, 'by forty-one'), giant: b(11, "giant isn't"), whoIs: b(11, 'who is'), back12: b(11, "you're back"),
  lvl6pre: b(11, 'level six'),
} as const;

const B13 = {
  lvl6: b(12, 'level six'), stop13: b(12, 'you stop having'), half13: b(12, 'about half of females'), none46: b(12, 'none have calves'),
  menopause: b(12, "that's menopause"), five13: b(12, 'just five ocean'), humans: b(12, 'plus humans'), why13: b(12, 'so why stop'),
  another13: b(12, 'another study found'), seventy13: b(12, 'seventy'), retire: b(12, 'retirement'), unlock13: sectionStart(13) - 0.3,
} as const;

const B14 = {
  lead: b(13, 'the lead'), older14: b(13, 'older females'), scarce: b(13, 'when salmon are scarce'), chinook14: b(13, 'when salmon are scarce') + 1.4,
  study14: b(13, 'another study followed'), died14: b(13, 'when a grandmother died'), lean: b(13, 'lean salmon'), past14: b(13, 'past having calves'),
  good14: b(13, 'in good salmon'), who14: b(13, 'who does she lead'), sons14: b(13, 'her sons'), net: b(13, 'safety net'), need14: b(13, 'need every one'),
  seventySix: b(13, 'seventy-six'), up2: b(13, 'up two'),
} as const;

const B15 = {
  famous: b(14, 'most famous'), granny: b(14, 'granny'), howOld: b(14, 'how old'), hundred: b(14, 'maybe over a hundred'), seventyFour: b(14, 'seventy-four'),
  estimate15: b(14, 'the famous estimate'), either: b(14, 'either way'), ahead15: b(14, 'out ahead'), map1996: b(14, 'in one 1996'), thin: b(14, 'grew thin'),
  goodbye: b(14, 'said goodbye'), answer: b(14, "here's the answer"), notBiggest15: b(14, 'not the biggest'), grandma15: b(14, "it's an old grandmother"),
  follows: b(14, 'whole family follows'),
} as const;

const B16 = {
  lineUp: b(15, 'line them all up'), newborn16: b(15, 'newborn'), learner16: b(15, 'learner'), teen16: b(15, 'teen'), mother16: b(15, 'mother'),
  bull16: b(15, 'bull'), top16: b(15, 'at the top'), smaller16: b(15, 'smaller than the bull'), twoPaths: b(15, 'two paths'), boys16: b(15, 'the boys grow'),
  girls16: b(15, 'the girls raise'), from16: b(15, 'from a seven-foot'), grandma16: b(15, 'to a grandmother'), pick: b(15, 'which orca life'),
  comments: b(15, 'tell me in the comments'), rather: b(15, "if you'd rather"), play: b(15, 'play inkfish'), free16: b(15, 'the first chapter'),
  site16: b(15, '16bitink'),
} as const;

/** Every beat, by name. */
export const T = { ...B1, ...B2, ...B3, ...B4, ...B5, ...B6, ...B7, ...B8, ...B9, ...B10, ...B11, ...B12, ...B13, ...B14, ...B15, ...B16 } as const;
