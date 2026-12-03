import Phaser from 'phaser';
import { STEP, type SimInput } from '../sim/types';
import { dragTo, STICK, type DragSource } from '../ui/dragPad';

/**
 * The raft's controls: the mouse's x drives it directly; the arrows or A/D
 * move it at 900 px/s; on a touch screen a thumb held left or right on the
 * strip under the board moves it at one speed, and a finger on the board
 * drags it by its movement, like a trackpad (src/ui/dragPad.ts). A click, a tap or Space launches; Esc or P pauses.
 * `take` is called once per sim step.
 */
export const KEY_SPEED = 900;

/** How screen (game px) positions map to the board, for the scene's current layout. */
export interface InputView {
  /** Screen (game px) x to board px. */
  toBoardX(screenX: number): number;
  /** Screen (game px) x to CSS px. */
  toCss(screenX: number): number;
  /** Board px per CSS px. */
  boardPerCss(): number;
}

export class PlayInput {
  enabled = true;
  private target: number | null = null;
  private launch = false;
  private keyDir = 0;
  private readonly held = new Set<string>();

  constructor(
    scene: Phaser.Scene,
    private readonly view: InputView,
    onPause: () => void,
    private readonly drag: DragSource | null = null,
  ) {
    // On a touch screen fingers drag; a mouse (a tablet's trackpad) still points.
    const drags = (p: Phaser.Input.Pointer): boolean => this.drag !== null && p.wasTouch;
    const id = (p: Phaser.Input.Pointer): string => `board:${p.id}`;
    scene.input.on('pointermove', (p: Phaser.Input.Pointer) => {
      if (drags(p)) this.drag!.move(id(p), view.toCss(p.x));
      else if (this.enabled) this.target = view.toBoardX(p.x);
    });
    scene.input.on('pointerdown', (p: Phaser.Input.Pointer) => {
      if (drags(p)) {
        this.drag!.down(id(p), view.toCss(p.x));
        return;
      }
      if (!this.enabled) return;
      this.target = view.toBoardX(p.x);
      this.launch = true;
    });
    const lift = (p: Phaser.Input.Pointer): void => {
      if (drags(p)) this.drag!.up(id(p));
    };
    scene.input.on('pointerup', lift);
    scene.input.on('pointerupoutside', lift);
    const down = (e: KeyboardEvent): void => {
      const k = e.key.toLowerCase();
      if (k === 'escape' || k === 'p') {
        onPause();
        return;
      }
      if (!this.enabled) return;
      if (k === ' ' || k === 'arrowup' || k === 'w') {
        this.launch = true;
        e.preventDefault();
      }
      if (['arrowleft', 'a', 'arrowright', 'd'].includes(k)) {
        this.held.add(k);
        this.target = null;
        e.preventDefault();
      }
      this.updateDir();
    };
    const up = (e: KeyboardEvent): void => {
      this.held.delete(e.key.toLowerCase());
      this.updateDir();
    };
    addEventListener('keydown', down);
    addEventListener('keyup', up);
    scene.events.once('shutdown', () => {
      removeEventListener('keydown', down);
      removeEventListener('keyup', up);
    });
  }

  private updateDir(): void {
    const left = this.held.has('arrowleft') || this.held.has('a');
    const right = this.held.has('arrowright') || this.held.has('d');
    this.keyDir = (right ? 1 : 0) - (left ? 1 : 0);
  }

  /** This step's input, given where the raft is now. */
  take(current: number): SimInput {
    const dx = this.drag?.takeDx() ?? 0;
    const tapped = this.drag?.takeTap() ?? false;
    // From the raft's real place (the sim keeps it off the walls), so a swipe back moves it back at once.
    if (dx !== 0 && this.enabled) this.target = dragTo(current, dx, this.view.boardPerCss());
    const stick = this.enabled ? (this.drag?.dir() ?? 0) : 0;
    if (stick !== 0) this.target = null;
    const paddleX =
      this.keyDir !== 0 ? current + this.keyDir * KEY_SPEED * STEP
      : stick !== 0 ? current + stick * STICK.speed * STEP
      : (this.target ?? current);
    const launch = this.launch || (this.enabled && tapped);
    this.launch = false;
    return { paddleX, launch };
  }
}
