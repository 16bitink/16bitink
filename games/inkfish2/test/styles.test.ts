import { readdirSync, readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';

/** What stands outside of every bracket of a style sheet. */
function outermost(css: string): string[] {
  let depth = 0;
  let head = '';
  const found: string[] = [];
  for (const c of css.replace(/\/\*[\s\S]*?\*\//g, '').replace(/url\([^)]*\)/g, '')) {
    if (c === '{') {
      if (depth++ === 0) found.push(head.trim());
      head = '';
    } else if (c === '}') {
      depth--;
      head = '';
    } else if (depth === 0) head += c;
  }
  expect(depth).toBe(0);
  return found;
}
describe('the styles of the game', () => {
  // The page around it has names like .shot too. A rule that got out squashed the picture of the start screen.
  it.each(['src/ui/style.css', 'src/party/style.css'])('%s touches nothing outside the game', (file) => {
    const all = outermost(readFileSync(file, 'utf8'));
    expect(all.length).toBeGreaterThan(0);
    expect(all.filter((s) => s !== '.inkfish2' && s !== ':where(.inkfish2)' && !s.startsWith('@keyframes'))).toEqual([]);
  });
});

describe('the pictures of the game', () => {
  // The site is built with Astro, where a picture without ?url is an object and not an address: it shows as missing.
  it('are all asked for as an address', () => {
    const files = readdirSync('src', { recursive: true, encoding: 'utf8' }).filter((f) => f.endsWith('.ts'));
    const bad = files.filter((f) => /from '[^']+\.(webp|png|jpe?g|avif|svg)'/.test(readFileSync(`src/${f}`, 'utf8')));
    expect(bad).toEqual([]);
  });
});
