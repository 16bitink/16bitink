import { describe, expect, it } from 'vitest';
import { parseMark, REIDENTIFY_MS, supportAction } from '../src/lib/client/supportChat';

const NOW = 1_800_000_000_000;

describe('supportAction', () => {
  it('does nothing for a guest the chat never knew', () => {
    expect(supportAction(null, null, NOW)).toBe('none');
  });

  it('logs the chat out when the player signed out', () => {
    expect(supportAction(null, { id: 'a', at: NOW }, NOW)).toBe('logout');
  });

  it('identifies a newly signed-in player, or a different one', () => {
    expect(supportAction('a', null, NOW)).toBe('identify');
    expect(supportAction('b', { id: 'a', at: NOW }, NOW)).toBe('identify');
  });

  it('skips a player identified today, refreshes after a day', () => {
    expect(supportAction('a', { id: 'a', at: NOW - 1000 }, NOW)).toBe('none');
    expect(supportAction('a', { id: 'a', at: NOW - REIDENTIFY_MS }, NOW)).toBe('identify');
  });
});

describe('parseMark', () => {
  it('reads a stored mark and rejects junk', () => {
    expect(parseMark('{"id":"a","at":5}')).toEqual({ id: 'a', at: 5 });
    expect(parseMark(null)).toBeNull();
    expect(parseMark('nope')).toBeNull();
    expect(parseMark('{"id":1}')).toBeNull();
  });
});
