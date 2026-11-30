import { describe, expect, it } from 'vitest';
import { ambientFor, AMBIENT_LEVEL, CHAPTER_TRACKS, evict, MUSIC_LEVEL, trackFor } from '../src/audio/musicPlan';
import { quickMute, settingsOf, settingsWith } from '../src/audio/soundSettings';
import { MUSIC_TRACKS, AMBIENT_BEDS } from '../src/audio/tracks';
import { newSave, parseSave, serializeSave } from '../src/app/save';

describe('musicPlan', () => {
  it('the theme plays on every screen but play and the ending', () => {
    for (const screen of ['menu', 'map', 'card', 'editor'] as const) expect(trackFor(screen, 4)).toBe('theme');
  });
  it('play uses the chapter track, a boss level the boss track, and clamps the chapter', () => {
    expect(CHAPTER_TRACKS.map((_, i) => trackFor('play', i + 1))).toEqual(['puddle', 'tidepool', 'hotspring', 'winterpond', 'oldlake']);
    expect(trackFor('play', 3, true)).toBe('boss');
    expect(trackFor('play', 99)).toBe('oldlake');
    expect(trackFor('play', 0)).toBe('puddle');
    expect(trackFor('play', Number.NaN)).toBe('puddle');
  });
  it('the ending plays its swell once', () => {
    expect(trackFor('ending', 5)).toBe('ending');
    expect(MUSIC_TRACKS.ending.loopEnd).toBeNull();
    for (const t of Object.values(MUSIC_TRACKS).filter((x) => x !== MUSIC_TRACKS.ending)) expect(t.loopEnd).toBeGreaterThan(t.loopStart + 20);
  });
  it('ambient beds play only in a level, one per chapter', () => {
    expect(ambientFor('menu', 2)).toBeNull();
    expect(ambientFor('ending', 2)).toBeNull();
    expect(ambientFor('play', 2)).toBe('tidepool');
    for (const c of CHAPTER_TRACKS) expect(AMBIENT_BEDS[c].loopEnd).not.toBeNull();
  });
  it('levels run screens > play > paused, and the bed sits under the music', () => {
    expect(MUSIC_LEVEL.screens).toBeGreaterThan(MUSIC_LEVEL.play);
    expect(MUSIC_LEVEL.play).toBeGreaterThan(MUSIC_LEVEL.paused);
    expect(AMBIENT_LEVEL).toBeLessThan(MUSIC_LEVEL.screens);
  });
  it('evict lets the oldest go', () => {
    expect(evict(['a', 'b', 'c'], 2)).toEqual(['a']);
    expect(evict(['a'], 2)).toEqual([]);
  });
});

describe('sound settings', () => {
  it('a save from the single switch carries it to both', () => {
    expect(settingsOf({ sound: false })).toEqual({ music: false, effects: false });
    expect(settingsOf({ sound: true })).toEqual({ music: true, effects: true });
    expect(settingsOf({})).toEqual({ music: true, effects: true });
    expect(settingsOf(null)).toEqual({ music: true, effects: true });
  });
  it('a save with its own music switch keeps them apart', () => {
    expect(settingsOf({ sound: true, music: false })).toEqual({ music: false, effects: true });
    expect(settingsOf({ sound: false, music: true })).toEqual({ music: true, effects: false });
  });
  it('settingsWith changes one switch without touching the original', () => {
    const a = { music: true, effects: true };
    expect(settingsWith(a, 'music', false)).toEqual({ music: false, effects: true });
    expect(a.music).toBe(true);
  });
  it('quick mute turns everything off, then everything on', () => {
    expect(quickMute({ music: true, effects: false })).toEqual({ music: false, effects: false });
    expect(quickMute({ music: false, effects: false })).toEqual({ music: true, effects: true });
  });
  it('the save migrates and round-trips', () => {
    const old = parseSave(JSON.stringify({ v: 1, sound: false })).save;
    expect([old.sound, old.music]).toEqual([false, false]);
    const split = parseSave(serializeSave({ ...newSave(), sound: true, music: false })).save;
    expect([split.sound, split.music]).toEqual([true, false]);
    expect(newSave().music).toBe(true);
  });
});
