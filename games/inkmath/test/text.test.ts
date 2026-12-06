import { describe, expect, it } from 'vitest';
import { resolveBand, t, formatNumber } from '../src/core/text';
import { numberWords } from '../src/locales/en-GB/numbers';

describe('text resolver', () => {
  it('picks the band, or the nearest lower one', () => {
    const entry = { r1: 'one', r3: 'three' };
    expect(resolveBand(entry, 'r3')).toBe('three');
    expect(resolveBand(entry, 'r4')).toBe('three');
    expect(resolveBand(entry, 'r2')).toBe('one');
  });

  it('falls back upward only when nothing lower exists', () => {
    expect(resolveBand({ r3: 'three' }, 'r1')).toBe('three');
  });

  it('fills placeholders and formats numbers for the locale', () => {
    expect(formatNumber(1000, 'en-GB')).toBe('1,000');
    expect(t({ key: 'test.count', vars: { n: 1000 } }, 'r3')).toBe('Count to 1,000.');
    expect(t({ key: 'test.count', vars: { n: { words: 342 } } }, 'r3')).toBe('Count to three hundred and forty-two.');
  });

  it('shows the key, never crashes, on a missing text', () => {
    expect(t('no.such.key', 'r3')).toBe('no.such.key');
  });

  it('writes numbers in words (en-GB)', () => {
    expect(numberWords(0)).toBe('zero');
    expect(numberWords(7)).toBe('seven');
    expect(numberWords(15)).toBe('fifteen');
    expect(numberWords(40)).toBe('forty');
    expect(numberWords(42)).toBe('forty-two');
    expect(numberWords(100)).toBe('one hundred');
    expect(numberWords(507)).toBe('five hundred and seven');
    expect(numberWords(610)).toBe('six hundred and ten');
    expect(numberWords(999)).toBe('nine hundred and ninety-nine');
    expect(numberWords(1000)).toBe('one thousand');
  });
});
