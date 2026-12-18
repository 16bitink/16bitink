import { describe, expect, it } from 'vitest';
import { guestsFor, ruleFits, weekdayGoals, type ZoneTraits } from '../src/gen/dials';

const ALL: ZoneTraits = { sky: true, hooks: true, hunter: true };
const DEEP: ZoneTraits = { sky: false, hooks: false, hunter: true };

describe('which rules a zone can host (the engine silently drops what doesn\'t fit)', () => {
  it('keeps Glow Bloom in the deep, birds and the swell under the sky, Murky out of the deep', () => {
    expect(ruleFits('glowBloom', 'tidepool', ALL, 'winter', 'grow', 2)).toBe(false);
    expect(ruleFits('glowBloom', 'midnight', DEEP, 'winter', 'grow', 2)).toBe(true);
    expect(ruleFits('seabirds', 'midnight', DEEP, 'winter', 'marked', 6)).toBe(false);
    expect(ruleFits('seabirds', 'kelp', ALL, 'winter', 'marked', 6)).toBe(true);
    expect(ruleFits('winterSwell', 'trench', DEEP, 'winter', 'grow', 2)).toBe(false);
    expect(ruleFits('winterSwell', 'kelp', ALL, 'spring', 'grow', 2)).toBe(false);
    expect(ruleFits('murky', 'twilight', DEEP, 'autumn', 'grow', 2)).toBe(false);
    expect(ruleFits('murky', 'kelp', ALL, 'autumn', 'grow', 2)).toBe(true);
    expect(ruleFits('murky', 'kelp', ALL, 'winter', 'grow', 2)).toBe(false);
  });

  it('needs an open-water hunter for Hunted and hooks for a Hook Storm', () => {
    expect(ruleFits('hunted', 'abyss', { ...DEEP, hunter: false }, 'winter', 'grow', 2)).toBe(false);
    expect(ruleFits('hookStorm', 'twilight', DEEP, 'winter', 'grow', 2)).toBe(false);
    expect(ruleFits('chili', 'trench', DEEP, 'winter', 'marked', 6)).toBe(true);
  });

  it('keeps the weekday\'s kind, the giant in the light, and winter Fridays cold', () => {
    expect(ruleFits('oneLife', 'kelp', ALL, 'winter', 'grow', 1)).toBe(false);
    expect(ruleFits('lightsOut', 'kelp', ALL, 'winter', 'giant', 0)).toBe(false);
    expect(ruleFits('jellyBloom', 'kelp', ALL, 'winter', 'grow', 5)).toBe(false);
    expect(ruleFits('winterSwell', 'kelp', ALL, 'winter', 'grow', 5)).toBe(true);
  });

  it('lets guests swim only where they make sense, and in winter only from winter zones', () => {
    expect(guestsFor('kelp', 'winter', 'plenty')).toEqual(['inkling']);
    expect(guestsFor('kelp', 'winter', 'lightsOut')).toEqual(['inkling', 'lanternfish']);
    expect(guestsFor('reef', 'summer', 'plenty')).toEqual(expect.arrayContaining(['goby', 'tuna', 'mako']));
    expect(guestsFor('tidepool', 'winter', 'plenty')).toEqual(['perchfry']);
  });

  it('gives Monday a warm-up goal and Sunday the giant', () => {
    expect(weekdayGoals(1)).toEqual(['grow', 'foodFall']);
    expect(weekdayGoals(0)).toEqual(['giant']);
  });
});
