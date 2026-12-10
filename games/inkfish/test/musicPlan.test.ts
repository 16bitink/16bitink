import { describe, expect, it } from 'vitest';
import { MUSIC_LEVEL, trackFor } from '../src/audio/musicPlan';
import { ZONE_INFO } from '../src/levels/zones';

describe('music plan', () => {
  it('plays the theme everywhere but in a level', () => {
    expect(trackFor('menu')).toBe('theme');
    expect(trackFor('result', 7)).toBe('theme');
  });

  it('gives each pair of zones its own track, sunlit to the trench', () => {
    const tracks = ZONE_INFO.map((z) => trackFor('play', z.id));
    expect(tracks).toEqual(['sunlit', 'sunlit', 'reef', 'reef', 'open', 'open', 'twilight', 'twilight', 'abyss', 'abyss']);
  });

  it('falls back to the nearest track for a chapter out of range', () => {
    expect(trackFor('play', 0)).toBe('sunlit');
    expect(trackFor('play', 99)).toBe('abyss');
  });

  it('sits lower under play than on the screens', () => {
    expect(MUSIC_LEVEL.play).toBeLessThan(MUSIC_LEVEL.screens);
  });
});
