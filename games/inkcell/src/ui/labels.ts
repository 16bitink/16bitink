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
