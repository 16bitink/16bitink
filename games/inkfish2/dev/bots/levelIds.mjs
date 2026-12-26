// The levels for friends, in order, read from the game's own list.
import fs from 'node:fs';
export const COOP_IDS = [...fs.readFileSync(new URL('../../src/coop/levels.ts', import.meta.url), 'utf8').matchAll(/ id: '(t-[a-z-]+)'/g)].map((m) => m[1]);
