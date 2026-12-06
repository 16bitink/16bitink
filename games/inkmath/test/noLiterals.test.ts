/// <reference types="vite/client" />
import { describe, expect, it } from 'vitest';

/** All player text goes through t(): no words written straight into a scene. */
const SOURCES = import.meta.glob('../src/{app,plays,town,ui}/**/*.ts', { query: '?raw', import: 'default', eager: true }) as Record<string, string>;
const PATTERNS = [
  /\.(textContent|innerText|placeholder|title|ariaLabel)\s*=\s*['"`][^'"`]*[A-Za-z]{2}/,
  /\bfillText\(\s*['"`][^'"`]*[A-Za-z]{2}/,
  /\btext:\s*['"`][^'"`]*[A-Za-z]{2}/,
  /\bspeak\(\s*['"`]/,
  /setAttribute\(\s*['"](aria-label|title|placeholder)['"]\s*,\s*['"`][^'"`]*[A-Za-z]{2}/,
];

describe('no literal player text in scenes', () => {
  it('scans the scene folders', () => {
    expect(Object.keys(SOURCES).length).toBeGreaterThan(5);
  });

  it('finds none', () => {
    const hits: string[] = [];
    for (const [file, src] of Object.entries(SOURCES)) {
      src.split('\n').forEach((line, i) => {
        if (PATTERNS.some((p) => p.test(line))) hits.push(`${file}:${i + 1}: ${line.trim()}`);
      });
    }
    expect(hits).toEqual([]);
  });
});
