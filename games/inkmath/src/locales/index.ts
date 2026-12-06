import type { LocaleId } from '../core/types';
import { STRINGS as EN_GB_STRINGS, type BandText } from './en-GB/strings';
import { numberWords as enGbWords, wordTiles as enGbTiles, tilesToNumber as enGbParse, allTiles as enGbAllTiles } from './en-GB/numbers';

/** What a language brings: its texts, its number words and how numbers are written. */
export interface Locale {
  readonly id: LocaleId;
  /** BCP 47 tag for Intl and for the speech voice. */
  readonly tag: string;
  readonly strings: Readonly<Record<string, BandText>>;
  numberWords(n: number): string;
  wordTiles(n: number): string[];
  tilesToNumber(tiles: readonly string[]): number;
  allTiles(): string[];
}

export const LOCALES: Readonly<Record<LocaleId, Locale>> = {
  'en-GB': {
    id: 'en-GB',
    tag: 'en-GB',
    strings: EN_GB_STRINGS,
    numberWords: enGbWords,
    wordTiles: enGbTiles,
    tilesToNumber: enGbParse,
    allTiles: enGbAllTiles,
  },
};
