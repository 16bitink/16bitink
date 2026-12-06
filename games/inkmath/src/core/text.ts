import { LOCALES } from '../locales';
import type { BandText } from '../locales/en-GB/strings';
import { BANDS, type Band, type LocaleId, type TextKey, type TextRef, type TextVar } from './types';

/** The band's version, else the nearest lower band, else the nearest higher one. */
export function resolveBand(entry: BandText, band: Band): string | undefined {
  const at = BANDS.indexOf(band);
  for (let i = at; i >= 0; i--) {
    const v = entry[BANDS[i]!];
    if (v !== undefined) return v;
  }
  for (let i = at + 1; i < BANDS.length; i++) {
    const v = entry[BANDS[i]!];
    if (v !== undefined) return v;
  }
  return undefined;
}

const formatters = new Map<string, Intl.NumberFormat>();

/** "1,000" in en-GB. */
export function formatNumber(n: number, locale: LocaleId = 'en-GB'): string {
  let f = formatters.get(locale);
  if (!f) {
    f = new Intl.NumberFormat(LOCALES[locale].tag, { maximumFractionDigits: 2 });
    formatters.set(locale, f);
  }
  return f.format(n);
}

function formatVar(v: TextVar, band: Band, locale: LocaleId): string {
  if (typeof v === 'number') return formatNumber(v, locale);
  if (typeof v === 'string') return v;
  if ('words' in v) return LOCALES[locale].numberWords(v.words);
  return render(v.key, undefined, band, locale);
}

/** All player text goes through here. A missing key shows the key (and never throws). A text starts with a capital. */
export function t(ref: TextRef | TextKey, band: Band, locale: LocaleId = 'en-GB'): string {
  const { key, vars } = typeof ref === 'string' ? { key: ref, vars: undefined } : ref;
  if (!LOCALES[locale].strings[key]) return key;
  const text = render(key, vars, band, locale);
  return text.charAt(0).toLocaleUpperCase(LOCALES[locale].tag) + text.slice(1);
}

function render(key: TextKey, vars: TextRef['vars'], band: Band, locale: LocaleId): string {
  const entry = LOCALES[locale].strings[key];
  const text = entry ? resolveBand(entry, band) : undefined;
  if (text === undefined) return key;
  if (!vars) return text;
  return text.replace(/\{([a-z]+)\}/gi, (whole, name: string) => {
    const v = vars[name];
    return v === undefined ? whole : formatVar(v, band, locale);
  });
}

/** Whether a key has text in this locale. */
export function hasText(key: TextKey, locale: LocaleId = 'en-GB'): boolean {
  return LOCALES[locale].strings[key] !== undefined;
}
