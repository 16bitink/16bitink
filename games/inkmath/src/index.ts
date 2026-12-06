import type { GameHandle, GameHost, GameModule } from '@16bitink/game-sdk';
import { App } from './app/app';
import { GAME_VERSION } from './version';

/**
 * InkMath: Otto's sea-floor town grows as you learn (docs/inkmath-design.md).
 * The flow lives in src/app, the learning engine in src/engine, skills in
 * src/skills, curricula and languages as data in src/curricula and src/locales.
 */
export const GAME_ID = 'inkmath';

export interface InkMathHandle extends GameHandle {
  /** Dev and screenshot helpers. */
  readonly debug: App['debug'];
}

/** Mounts InkMath into `parent`, filling it. */
export function mount(parent: HTMLElement, host: GameHost): InkMathHandle {
  const app = new App(parent, host);
  return { destroy: () => app.destroy(), debug: app.debug };
}

const inkmath: GameModule = { mount, version: GAME_VERSION };
export default inkmath;
