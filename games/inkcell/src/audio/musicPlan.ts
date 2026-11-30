import type { AmbientId, TrackId } from './tracks';

/** The screens that have a say in which track plays. */
export type MusicScreen = 'menu' | 'map' | 'card' | 'editor' | 'play' | 'ending';

/** Chapter 1..5's track and ambient bed, in campaign order. */
export const CHAPTER_TRACKS: readonly (TrackId & AmbientId)[] = ['puddle', 'tidepool', 'hotspring', 'winterpond', 'oldlake'];

const chapterIndex = (chapter: number): number => Math.min(CHAPTER_TRACKS.length - 1, Math.max(0, Math.floor(chapter) - 1 || 0));

/** The track for a screen: the theme on the menu, map, level cards and editor; the chapter's track in play (a boss level's boss track); the ending's swell. */
export function trackFor(screen: MusicScreen, chapter = 1, boss = false): TrackId {
  if (screen === 'ending') return 'ending';
  if (screen !== 'play') return 'theme';
  return boss ? 'boss' : CHAPTER_TRACKS[chapterIndex(chapter)]!;
}

/** The ambient bed: the chapter's water while a level plays, none on menus or over the ending. */
export function ambientFor(screen: MusicScreen, chapter = 1): AmbientId | null {
  return screen === 'play' ? CHAPTER_TRACKS[chapterIndex(chapter)]! : null;
}

/** Where the music sits (0..1 of its bus): full on the screens, lower in play under the effects, lower still when paused. */
export const MUSIC_LEVEL = { screens: 0.5, play: 0.32, paused: 0.18 } as const;
/** The ambient bed's level in play. */
export const AMBIENT_LEVEL = 0.25;
/** The music dips to this share of its level for a moment at the zoom-out "grow", then comes back. */
export const DUCK = { to: 0.6, hold: 1.4 } as const;

export const MUSIC_LEVEL_FOR = (screen: MusicScreen): number => (screen === 'play' || screen === 'ending' ? MUSIC_LEVEL.play : MUSIC_LEVEL.screens);

/** Seconds a track takes to crossfade in or out. */
export const MUSIC_FADE_S = 1.2;

/** How many decoded tracks stay in memory (most recently heard last). Returns the ids to let go. */
export function evict<T>(order: readonly T[], kept: number): T[] {
  return order.slice(0, Math.max(0, order.length - kept));
}
