/**
 * Which background track plays where, and how loud: pure rules, so they can
 * be tested. The theme plays on every screen; in a level, each pair of zones
 * (sunlit shallows down to the trench) has a track of its own.
 */
export type TrackId = 'theme' | 'sunlit' | 'reef' | 'open' | 'twilight' | 'abyss';

/** The screens that have a say in which track plays. */
export type MusicScreen = 'menu' | 'guide' | 'play' | 'result';

/** Chapter 1..10's track, in depth order: two zones share one. */
export const CHAPTER_TRACKS: readonly TrackId[] = ['sunlit', 'sunlit', 'reef', 'reef', 'open', 'open', 'twilight', 'twilight', 'abyss', 'abyss'];

export function trackFor(screen: MusicScreen, chapter = 1): TrackId {
  if (screen !== 'play') return 'theme';
  const i = Math.min(CHAPTER_TRACKS.length - 1, Math.max(0, Math.floor(chapter) - 1 || 0));
  return CHAPTER_TRACKS[i]!;
}

/** Where the music sits (0..1 of its own level): fuller on the screens, lower in play under the effects. */
export const MUSIC_LEVEL = { screens: 0.5, play: 0.3 } as const;

export function musicLevelFor(screen: MusicScreen): number {
  return screen === 'play' ? MUSIC_LEVEL.play : MUSIC_LEVEL.screens;
}

/** Seconds a track takes to crossfade in or out. */
export const MUSIC_FADE_S = 1.2;
/** Decoded tracks kept in memory: the theme and the current zone's. */
export const MUSIC_KEPT = 2;
