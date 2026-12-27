// The levels for friends, in order, read from the game's own list.
import fs from 'node:fs';
const read = (file) => fs.readFileSync(new URL(`../../src/coop/${file}.ts`, import.meta.url), 'utf8');
export const COOP_IDS = [...`${read('levels')}${read('chapter2')}`.matchAll(/ id: '(t-[a-z-]+)'/g)].map((m) => m[1]);
