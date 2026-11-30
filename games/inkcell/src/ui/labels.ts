import type { EyeLook, InkName, Pattern, Trim } from '../design/types';

/** Names the player sees for the inks, patterns, eye looks and trims. */
export const INKS_LABEL: Readonly<Record<InkName, string>> = {
  moss: 'Moss', teal: 'Teal', sky: 'Sky', violet: 'Violet', rose: 'Rose', madder: 'Madder', ochre: 'Ochre', sepia: 'Sepia', gold: 'Gold',
};
export const PATTERN_LABEL: Readonly<Record<Pattern, string>> = {
  plain: 'Plain', stipple: 'Stipple', stripes: 'Stripes', rings: 'Rings', spots: 'Spots', scales: 'Scales', frost: 'Frost', glow: 'Glow',
};
export const EYE_LABEL: Readonly<Record<EyeLook, string>> = {
  bright: 'Bright', sleepy: 'Sleepy', grumpy: 'Grumpy', worried: 'Worried', starry: 'Starry', brave: 'Brave', glowing: 'Glowing', crown: 'Crown',
};
export const TRIM_LABEL: Readonly<Record<Trim, string>> = { none: 'Plain edge', frost: 'Frost' };
export const COLONY_PARTS_LABEL = { tier1: 'Sisters share your parts (tier I)', full: 'Sisters share your parts (full tier)' } as const;

/** One plain sentence per part kind (index 0 = tier I; later tiers read "more"). */
export const PART_LINES: Readonly<Record<string, readonly [string, string?, string?]>> = {
  whip: ['Swim faster', 'Swim even faster', 'Swim much faster'],
  cilia: ['Turn quicker, a little faster', 'Turn quicker still', 'Turn on a dime'],
  jet: ['Dash forward in a burst', 'A longer, quicker dash', 'The longest, quickest dash'],
  filter: ['Eat green drifters faster', 'Eat green faster still', 'A feast of green'],
  jaws: ['Bite bigger cells', 'Bite bigger, chew faster', 'Bite nearly anything'],
  sucker: ['Drain what it sticks to', 'Drain faster', 'Drain fastest'],
  spike: ['Hurts whatever touches its tip', 'Hurts more', 'Hurts the most'],
  toxin: ['Spit a cloud that hurts', 'A stronger cloud', 'The strongest cloud'],
  shock: ['Zap everything close by', 'Zap harder', 'Zap hardest'],
  plates: ['Takes less damage', 'Takes much less damage', 'Hard to hurt'],
  eyespot: ['See a little farther', 'See farther', 'See far'],
  feelers: ['Sense cells before you see them', 'Sense farther', 'Sense from afar'],
  // the body-size mutation (BODY_SIZE_KEY): sizes II and III drop from Captain Zoe and Mossy
  body: ['Room for more parts', 'Room for more parts', 'Room for even more parts'],
};
