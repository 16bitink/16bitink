import assert from 'node:assert/strict'; import { ABILITIES, POOLS, CHOICES, fresh, deal, take } from './evolve.js';
for (const fish of Object.keys(POOLS)) for (let n = 0; n < 3000; n++) { let own = fresh(); for (let stage = 0; stage < 4; stage++) { const hand = deal(fish, own); assert.equal(hand.length, CHOICES); assert.equal(new Set(hand).size, CHOICES);
  assert(hand.some((k) => ABILITIES[k].kind === 'plain') && hand.some((k) => ABILITIES[k].kind === 'special')); assert(hand.every((k) => POOLS[fish].includes(k) && own[k] < ABILITIES[k].max)); const next = take(own, hand[n % 3]); assert.notEqual(next, own); own = next; } }
// Every possible order of picks, not just random ones, must leave a full hand at all four stages.
const every = (fish, own, stage) => { if (stage === 4) return; assert.equal(deal(fish, own).length, CHOICES); for (const k of POOLS[fish]) if (own[k] < ABILITIES[k].max) every(fish, take(own, k), stage + 1); };
for (const fish of Object.keys(POOLS)) every(fish, fresh(), 0);
assert.equal(CHOICES, 3); const full = fresh(); for (const k of POOLS.ribbonfin) full[k] = ABILITIES[k].max; assert.throws(() => deal('ribbonfin', full));
const seen = {}; for (let i = 0; i < 4000; i++) for (const k of deal('ribbonfin', fresh())) seen[k] = (seen[k] || 0) + 1; assert.equal(Object.keys(seen).length, POOLS.ribbonfin.length); console.log('cards ok', seen);
