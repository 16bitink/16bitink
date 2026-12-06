import { describe, expect, it } from 'vitest';
import { BANDS } from '../src/core/types';
import { lintText, MAX_WORDS } from '../src/core/lint';
import { STRINGS } from '../src/locales/en-GB/strings';
import { allowedWords } from '../src/locales/en-GB/vocab';

describe('text lint', () => {
  it('sentence lengths follow the bands', () => {
    expect(MAX_WORDS).toEqual({ r1: 7, r2: 9, r3: 12, r4: 16 });
  });

  it('catches a long sentence, an unknown word and an r1 negative', () => {
    const allowed = new Set(['the', 'fish', 'can', 'not', 'swim', 'is', 'big']);
    expect(lintText('The fish can swim the fish can swim the fish.', 'r1', allowed).length).toBeGreaterThan(0);
    expect(lintText('The zebra is big.', 'r1', allowed)).toEqual(['unknown word "zebra"']);
    expect(lintText('The fish can not swim.', 'r1', allowed).some((p) => p.includes('negative'))).toBe(true);
    expect(lintText('The {n} fish is big.', 'r1', allowed)).toEqual([]);
  });

  it('every string passes for its band', () => {
    const problems: string[] = [];
    for (const [key, entry] of Object.entries(STRINGS)) {
      for (const band of BANDS) {
        const text = entry[band];
        if (text === undefined) continue;
        for (const p of lintText(text, band, allowedWords(band))) problems.push(`${key} [${band}]: ${p}`);
      }
    }
    expect(problems).toEqual([]);
  });

  it('every string has a band version', () => {
    for (const [key, entry] of Object.entries(STRINGS)) expect(BANDS.some((b) => entry[b] !== undefined), key).toBe(true);
  });
});
