import type { GameHandle, GameHost, GameModule } from '@16bitink/game-sdk';
import { App } from './app/app';
import { GAME_VERSION } from './version';

/**
 * InkCell: cell-stage evolution (docs/inkcell-design.md). Start as a speck in
 * a drop of water, eat, grow, divide and redraw yourself. The flow lives in
 * src/app, the play scene in src/scenes, screens and the editor in src/ui.
 */
export const GAME_ID = 'inkcell';

/** Mounts InkCell into `parent`, filling it and tracking its size. */
export function mount(parent: HTMLElement, host: GameHost): GameHandle {
  const app = new App(parent, host);
  return { destroy: () => app.destroy() };
}

const inkcell: GameModule = { mount, version: GAME_VERSION };
export default inkcell;
