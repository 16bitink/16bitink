import type { GameHost } from '@16bitink/game-sdk';
import type { Profile, SaveData } from '../core/save';
import type { JobDef, ChapterDef, YearDef } from '../core/types';
import type { Ui } from '../ui/dom';

export type ScreenName = 'profiles' | 'town' | 'map' | 'settings';

/** What every screen gets from the app. */
export interface AppCtx {
  readonly root: HTMLElement;
  readonly host: GameHost;
  readonly ui: Ui;
  readonly save: SaveData;
  readonly profile: Profile | null;
  readonly year: YearDef | undefined;
  readonly now: () => number;
  readonly allOpen: boolean;
  /** Session memory: new skills met today, a gift waiting, the piece just built. */
  readonly session: Session;
  setProfile(p: Profile): void;
  setSave(s: SaveData): void;
  go(screen: ScreenName): void;
  startJob(job: JobDef, chapter: ChapterDef): void;
}

export interface Session {
  newToday: string[];
  gift: boolean;
  justBuilt: string | null;
  greeted: boolean;
}
