import type { Input } from '../sim/state';

/** Menu-level keys, handled by the app rather than the sim. */
export type Command = 'journal' | 'pause' | 'debug' | 'sound' | 'confirm';

const COMMANDS: Readonly<Record<string, Command>> = { KeyJ: 'journal', Escape: 'pause', F1: 'debug', KeyM: 'sound', Enter: 'confirm' };
const GAME_KEYS = new Set(['Space', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'F1', 'ShiftLeft', 'ShiftRight']);

/**
 * Keyboard (design-doc table): move A/D or arrows, W/up climbs, jump Space,
 * drop S+Space, roll Shift, wand K, spells U I O P, Call/use E, potion Q, scroll R.
 */
export class Keys {
  private readonly down = new Set<string>();
  private readonly onDown = (e: KeyboardEvent): void => {
    if (GAME_KEYS.has(e.code)) e.preventDefault();
    if (e.repeat) return;
    this.down.add(e.code);
    const c = COMMANDS[e.code];
    if (c) this.command(c);
  };
  private readonly onUp = (e: KeyboardEvent): void => {
    this.down.delete(e.code);
  };
  private readonly onBlur = (): void => this.down.clear();

  constructor(private readonly command: (c: Command) => void) {
    addEventListener('keydown', this.onDown);
    addEventListener('keyup', this.onUp);
    addEventListener('blur', this.onBlur);
  }

  private any(...codes: string[]): boolean {
    return codes.some((c) => this.down.has(c));
  }

  read(): Input {
    return {
      left: this.any('KeyA', 'ArrowLeft'),
      right: this.any('KeyD', 'ArrowRight'),
      up: this.any('KeyW', 'ArrowUp'),
      down: this.any('KeyS', 'ArrowDown'),
      jump: this.any('Space'),
      roll: this.any('ShiftLeft', 'ShiftRight', 'KeyL'),
      wand: this.any('KeyK'),
      spells: [this.any('KeyU'), this.any('KeyI'), this.any('KeyO'), this.any('KeyP')],
      call: this.any('KeyE'),
      potion: this.any('KeyQ'),
      scroll: this.any('KeyR'),
    };
  }

  destroy(): void {
    removeEventListener('keydown', this.onDown);
    removeEventListener('keyup', this.onUp);
    removeEventListener('blur', this.onBlur);
  }
}

/** Two inputs held together (keyboard + touch). */
export function mergeInputs(a: Input, b: Input): Input {
  return {
    left: a.left || b.left, right: a.right || b.right, up: a.up || b.up, down: a.down || b.down,
    jump: a.jump || b.jump, roll: a.roll || b.roll, wand: a.wand || b.wand,
    spells: [a.spells[0] || b.spells[0], a.spells[1] || b.spells[1], a.spells[2] || b.spells[2], a.spells[3] || b.spells[3]],
    call: a.call || b.call, potion: a.potion || b.potion, scroll: a.scroll || b.scroll,
  };
}
