import { barText } from '../src/party/roomBar';
import { describe, expect, it } from 'vitest';
import { COOP_LEVELS } from '../src/coop/levels';
import { EMPTY, finish } from '../src/logic/save';
import { choices, stopsFor, type CrewView } from '../src/party/crewView';
import { FIRST_MAP, MAPS } from '../src/party/maps';
import { readyLine } from '../src/party/ready';
import type { PlayerCard } from '../src/party/messages';

const card = (id: number, more: Partial<PlayerCard> = {}): PlayerCard => ({ id, name: `Fish ${id}`, fish: 'ribbonfin', color: id, mic: false, full: false, coop: 0, ...more });
function view(more: Partial<CrewView> = {}): CrewView {
  const { mode = 'together', players = [card(0)] } = more;
  return { mode, players, stops: stopsFor(mode, players, EMPTY), chosen: mode === 'together' ? COOP_LEVELS[0]!.id : FIRST_MAP.id, you: 0, leads: true, fishes: ['ribbonfin'], owner: false, sells: true, ...more };
}
const acts = (v: CrewView) => choices(v).map((c) => c.act);

describe('what the pearls show', () => {
  it('offers the boss\'s fish as a prize until you have it', () => {
    const prizes = (had: Parameters<typeof stopsFor>[3]) => stopsFor('together', [card(0)], EMPTY, had).flatMap((s) => (s.prize ? [[s.number, s.prize]] : []));
    expect(prizes(['ribbonfin'])).toEqual([[10, 'skipper'], [20, 'icebreaker']]);
    expect(prizes(['ribbonfin', 'skipper'])).toEqual([[20, 'icebreaker']]);
    expect(prizes(['ribbonfin', 'skipper', 'icebreaker'])).toEqual([]);
  });
  it('opens the levels of whoever got furthest', () => {
    expect(stopsFor('together', [card(0)], EMPTY).map((s) => s.state)).toEqual(COOP_LEVELS.map((_, i) => (i ? 'shut' : 'next')));
    expect(stopsFor('together', [card(0), card(1, { coop: 2 })], EMPTY).map((s) => s.state)).toEqual(COOP_LEVELS.map((_, i) => (i ? (i < 3 ? 'open' : 'shut') : 'next')));
    expect(stopsFor('together', [card(0, { coop: 1 })], finish(EMPTY, COOP_LEVELS[0]!.id, [1]))[0]).toMatchObject({ state: 'done', pearls: { found: [1] } });
  });
  it('opens the later levels when anyone has the full game, and never before their turn', () => {
    const open = (players: PlayerCard[]) => stopsFor('together', players, EMPTY).filter((s) => s.state !== 'shut').length;
    expect(open([card(0, { coop: 5 })])).toBe(3);
    expect(open([card(0, { coop: 5 }), card(1, { full: true })])).toBe(6);
  });
  it('opens every map when anyone has the full game', () => {
    const open = (players: PlayerCard[]) => stopsFor('hunger', players, EMPTY).filter((s) => s.state === 'open').length;
    expect(open([card(0)])).toBeLessThan(MAPS.length);
    expect(open([card(0), card(1, { full: true })])).toBe(MAPS.length);
  });
});
describe('who is ready', () => {
  it('says whom you wait for, or who waits for you', () => {
    const ready = { ready: true };
    expect(readyLine([card(0)], 0)).toBe('');
    expect(readyLine([card(0), card(1)], 0)).toBe('It starts when everybody is ready.');
    expect(readyLine([card(0, ready), card(1)], 0)).toBe('Waiting for Fish 1…');
    expect(readyLine([card(0), card(1, ready)], 0)).toBe('Fish 1 is ready and waiting for you.');
    expect(readyLine([card(0), card(1, ready), card(2)], 0)).toBe('1 of 3 are ready.');
    expect(readyLine([card(0, ready), card(1, { away: true })], 0)).toBe('');
  });
});
describe('the way back to the room', () => {
  const bar = (players: PlayerCard[], more = {}) => barText({ code: 'ABCDE', you: 0, players, round: false, inLevel: false, ...more });
  it('says who is there', () => {
    expect(bar([card(0)])).toBe('Waiting for a friend');
    expect(bar([card(0), card(1)])).toBe('Fish 1 is here. Go back');
    expect(bar([card(0), card(1), card(2)], { inLevel: true })).toBe('2 friends are in the room. Go back');
  });
  it('calls you when a round is on', () => {
    expect(bar([card(0, { away: true }), card(1)], { round: true })).toBe('Your friends are playing. Join them');
  });
});
describe('what the big button does', () => {
  it('invites while you are alone, and lets you swim meanwhile only where that works', () => {
    expect(acts(view())).toEqual(['invite']);
    expect(acts(view({ mode: 'hunger' }))).toEqual(['invite', 'alone']);
  });
  it('gets you ready with friends, and still invites until the room is full', () => {
    expect(acts(view({ players: [card(0), card(1)] }))).toEqual(['ready', 'invite']);
    expect(acts(view({ players: [0, 1, 2, 3, 4, 5].map((n) => card(n)) }))).toEqual(['ready']);
  });
  it('waits for friends who are in a level of their own', () => {
    const players = [card(0), card(1, { away: true })];
    expect(acts(view({ players }))).toEqual([null, 'invite']);
    expect(acts(view({ players, mode: 'hunger' }))).toEqual(['alone', 'invite']);
    expect(acts(view({ players: [...players, card(2)] }))).toEqual(['ready', 'invite']);
  });
  it('leads back into a round that goes on, for the host too', () => {
    expect(acts(view({ players: [card(0, { away: true }), card(1)], round: true }))).toEqual(['back']);
  });
  it('lets the host end a round that goes on, to choose something else', () => {
    const on = { players: [card(0, { away: true }), card(1)], round: true, ends: true };
    expect(acts(view(on))).toEqual(['back', 'stop']);
    expect(choices(view(on))[1]!.text).toBe('Choose another level');
    expect(choices(view({ ...on, mode: 'hunger' }))[1]!.text).toBe('Choose another map');
  });
  it('says what is wanted of a guest', () => {
    expect(acts(view({ invited: 'ABCDE' }))).toEqual(['join']);
    expect(acts(view({ players: [card(0), card(1)], you: 1, leads: false }))).toEqual(['ready']);
    expect(acts(view({ players: [card(0), card(1, { ready: true })], you: 1, leads: false }))).toEqual(['unready']);
    expect(choices(view({ players: [card(0, { away: true }), card(1)], you: 1, leads: false }))).toEqual([{ act: null, text: 'Waiting for Fish 0…' }]);
    expect(choices(view({ busy: 'Going to the room…' }))).toEqual([{ act: null, text: 'Going to the room…' }]);
  });
  it('sells a locked map or a level of the full game, but never one that only waits for its turn', () => {
    const shut = stopsFor('hunger', [card(0)], EMPTY).find((s) => s.state === 'shut')!.id;
    expect(acts(view({ mode: 'hunger', chosen: shut }))).toEqual(['offer']);
    expect(acts(view({ mode: 'hunger', chosen: shut, sells: false }))).toEqual([null]);
    expect(acts(view({ chosen: COOP_LEVELS[1]!.id }))).toEqual([null]);
    expect(acts(view({ chosen: COOP_LEVELS[3]!.id }))).toEqual(['offer']);
    expect(acts(view({ chosen: COOP_LEVELS[3]!.id, players: [card(0, { full: true })] }))).toEqual([null]);
  });
});
