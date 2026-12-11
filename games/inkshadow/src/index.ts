import type { GameHandle, GameHost, GameModule } from '@16bitink/game-sdk';
import { App } from './app/app';
import type { DevOptions } from './app/dev';
import { GAME_VERSION } from './version';

/**
 * InkShadow: a time-loop action roguelite (docs/inkshadow-timeloop.md, build contract
 * docs/inkshadow-build.md). The pure sim lives in src/sim, the flow and save in src/app,
 * the Phaser drawing in src/scenes, DOM screens in src/ui.
 */
export const GAME_ID = 'inkshadow';
export type { DevOptions } from './app/dev';

/** `dev` is for the dev harness only (dev/main.ts). */
export function mount(parent: HTMLElement, host: GameHost, dev?: DevOptions): GameHandle & { readonly app: App } {
  const app = new App(parent, host, dev);
  return { app, destroy: () => app.destroy() };
}

const inkshadow: GameModule = { mount, version: GAME_VERSION };
export default inkshadow;
