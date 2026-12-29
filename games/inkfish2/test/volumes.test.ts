import { describe, expect, it } from 'vitest';
import { FULL_SOUND, isSilent, levelOf, readVolumes, setVolume, switchAll } from '../src/logic/volumes';

describe('the volumes', () => {
  it('start full, and survive being kept', () => {
    expect(readVolumes(null, null)).toEqual(FULL_SOUND);
    const mine = setVolume(setVolume(FULL_SOUND, 'music', 0.3), 'friends', 0.5);
    expect(readVolumes(JSON.stringify(mine), null)).toEqual(mine);
  });
  it('keep the game silent for those who turned it off before, but not their friends', () => {
    const v = readVolumes(null, 'off');
    expect([v.music, v.effects, v.story, v.friends, v.muted]).toEqual([0, 0, 0, 1, false]);
    expect(isSilent(v, false)).toBe(true);
    expect(isSilent(v, true)).toBe(false);
  });
  it('do not trust the storage', () => {
    for (const raw of ['{', '7', 'null', '[]', '"off"']) expect(readVolumes(raw, null)).toEqual(FULL_SOUND);
    expect(readVolumes('{"music":9,"effects":-1,"story":"x","friends":null,"muted":1}', null)).toEqual({ ...FULL_SOUND, music: 1, effects: 0 });
  });
  it('never change what they are given', () => {
    const v = Object.freeze({ ...FULL_SOUND });
    expect(setVolume(v, 'music', 0.2).music).toBe(0.2);
    expect(switchAll(v, false).muted).toBe(true);
    expect(v).toEqual(FULL_SOUND);
  });
});
describe('muting all', () => {
  it('silences friends too, and brings back what was set', () => {
    const mine = setVolume(FULL_SOUND, 'music', 0.4);
    const off = switchAll(mine, true);
    for (const c of ['music', 'effects', 'story', 'friends'] as const) expect(levelOf(off, c)).toBe(0);
    expect(switchAll(off, true)).toEqual(mine);
  });
  it('turns everything up when every slider was at nothing', () => {
    const old = readVolumes(null, 'off');
    expect(switchAll(old, false)).toEqual(FULL_SOUND);
    const none = setVolume(old, 'friends', 0);
    expect(switchAll(none, true)).toEqual(FULL_SOUND);
    expect(isSilent(switchAll(switchAll(none, true), true), true)).toBe(true);
  });
  it('does not leave you in silence when only friends were on', () => {
    const muted = switchAll(readVolumes(null, 'off'), true);
    expect(muted.muted).toBe(true);
    // Later, alone: friends do not count, so one press must bring the game back.
    expect(isSilent(switchAll(muted, false), false)).toBe(false);
  });
  it('ends when a slider is pulled up', () => {
    const v = setVolume(switchAll(FULL_SOUND, false), 'music', 0.5);
    expect(v.muted).toBe(false);
    expect(levelOf(v, 'music')).toBeCloseTo(0.25);
    expect(setVolume(switchAll(FULL_SOUND, false), 'music', 0).muted).toBe(true);
  });
});
