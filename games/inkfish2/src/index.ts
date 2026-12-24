import type { GameHandle, GameHost, GameModule } from '@16bitink/game-sdk';
import { version } from '../package.json';
import { startGame } from './game';

const inkfish2: GameModule = {
  version,
  mount(parent: HTMLElement, host: GameHost): GameHandle {
    const { destroy } = startGame(parent, host);
    return { destroy };
  },
};
export default inkfish2;
