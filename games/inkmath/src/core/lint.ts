import type { Band } from './types';

/** Most words in one sentence, per band. */
export const MAX_WORDS: Readonly<Record<Band, number>> = { r1: 7, r2: 9, r3: 12, r4: 16 };

const NEGATIVES = new Set(['not', 'no', 'never', 'nothing', 'nobody', 'none', "don't", "can't", "won't", "isn't", "didn't", "doesn't"]);
const SUFFIXES = ['s', 'es', 'ed', 'd', 'ing', 'er', 'est', 'ly', "'s"];

/** Whether a word, or its stem with a common ending taken off, is allowed. */
function known(word: string, allowed: ReadonlySet<string>): boolean {
  if (allowed.has(word)) return true;
  for (const suf of SUFFIXES) {
    if (!word.endsWith(suf) || word.length <= suf.length + 1) continue;
    const stem = word.slice(0, -suf.length);
    if (allowed.has(stem) || allowed.has(`${stem}e`)) return true;
    // hopping → hop, bigger → big
    if (stem.length > 2 && stem.at(-1) === stem.at(-2) && allowed.has(stem.slice(0, -1))) return true;
    // carries → carry
    if (stem.endsWith('i') && allowed.has(`${stem.slice(0, -1)}y`)) return true;
  }
  return false;
}

/**
 * Problems with a text for a band: sentences too long, words outside the band's
 * list, negatives in r1. Placeholders ({n}) and numerals count as one word each
 * and are always allowed; symbols (+ − = < >) are not words.
 */
export function lintText(text: string, band: Band, allowed: ReadonlySet<string>): string[] {
  const problems: string[] = [];
  const clean = text.replace(/\{[a-z]+\}s?/gi, ' 0 ');
  for (const sentence of clean.split(/[.!?…:]+/)) {
    const tokens = sentence.match(/[A-Za-z][A-Za-z'’-]*|\d[\d,]*s?/g) ?? [];
    if (tokens.length > MAX_WORDS[band]) problems.push(`sentence of ${tokens.length} words (max ${MAX_WORDS[band]}): "${sentence.trim()}"`);
    for (const tok of tokens) {
      if (/^\d/.test(tok)) continue;
      const word = tok.toLowerCase().replace(/’/g, "'");
      if (band === 'r1' && NEGATIVES.has(word)) problems.push(`negative "${word}" in r1`);
      const parts = allowed.has(word) ? [word] : word.split('-');
      for (const p of parts) if (!known(p, allowed)) problems.push(`unknown word "${p}"`);
    }
  }
  return problems;
}
