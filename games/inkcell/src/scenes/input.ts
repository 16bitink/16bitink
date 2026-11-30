import type { Button } from '../design/catalogue';
import type { SimInput } from '../app/contract';

/**
 * Everything that steers the cell, turned into one SimInput per step:
 * the mouse (swim towards the pointer, faster the further it is, drift when
 * it rests on the cell), WASD/arrows, the phone's stick, and the part
 * buttons (Space/click = the first, 1-3 each, E = Divide). A press is
 * latched until the sim has read it, so a quick tap is never lost.
 */
export interface PlayerOnScreen {
  /** Centre and radius in CSS px, relative to the play area. */
  readonly x: number;
  readonly y: number;
  readonly r: number;
}

type Press = Button | 'divide';

const STEER_KEYS: Readonly<Record<string, readonly [number, number]>> = {
  KeyW: [0, -1], ArrowUp: [0, -1], KeyS: [0, 1], ArrowDown: [0, 1], KeyA: [-1, 0], ArrowLeft: [-1, 0], KeyD: [1, 0], ArrowRight: [1, 0],
};
/** Pointer distance (in cell radii) that gives full throttle. */
const FULL_THROTTLE_RADII = 4.5;

export class InputHub {
  private readonly held = new Set<string>();
  private pointer: { x: number; y: number } | null = null;
  private stick: { x: number; y: number } | null = null;
  private readonly latched = new Set<Press>();
  private buttons: readonly Button[] = [];
  private readonly off: (() => void)[] = [];

  constructor(private readonly area: HTMLElement, private readonly touch: boolean, private readonly hooks: { pause(): void; mute(): void }) {
    const on = <K extends keyof WindowEventMap>(target: Window | HTMLElement, type: K, fn: (e: WindowEventMap[K]) => void): void => {
      target.addEventListener(type, fn as EventListener);
      this.off.push(() => target.removeEventListener(type, fn as EventListener));
    };
    on(window, 'keydown', (e) => this.key(e, true));
    on(window, 'keyup', (e) => this.key(e, false));
    on(window, 'blur', () => this.held.clear());
    if (!touch) {
      on(area, 'pointermove', (e) => this.point(e));
      on(area, 'pointerdown', (e) => {
        this.point(e);
        if (e.button === 0 && this.buttons[0]) this.latched.add(this.buttons[0]);
      });
      on(area, 'pointerleave', () => {
        this.pointer = null;
      });
    }
  }

  setButtons(list: readonly Button[]): void {
    this.buttons = list;
  }

  /** The phone stick: a unit-ish vector (length = tilt 0..1) or null when let go. */
  setStick(v: { x: number; y: number } | null): void {
    this.stick = v;
  }

  press(p: Press): void {
    this.latched.add(p);
  }

  private point(e: PointerEvent): void {
    const r = this.area.getBoundingClientRect();
    this.pointer = { x: e.clientX - r.left, y: e.clientY - r.top };
  }

  private key(e: KeyboardEvent, down: boolean): void {
    if (e.target instanceof HTMLInputElement) return;
    if (e.code in STEER_KEYS || e.code === 'Space') e.preventDefault();
    if (down) this.held.add(e.code);
    else this.held.delete(e.code);
    if (!down || e.repeat) return;
    if (e.code === 'Escape' || e.code === 'KeyP') this.hooks.pause();
    else if (e.code === 'KeyM') this.hooks.mute();
    else if (e.code === 'KeyE') this.latched.add('divide');
    else if (e.code === 'Space' && this.buttons[0]) this.latched.add(this.buttons[0]);
    else if (/^Digit[1-3]$/.test(e.code)) {
      const b = this.buttons[Number(e.code.slice(5)) - 1];
      if (b) this.latched.add(b);
    }
  }

  /** The input for the next sim step; clears the latched presses. */
  read(player: PlayerOnScreen): SimInput {
    let steer: { x: number; y: number } | null = null;
    let throttle = 0;
    let kx = 0;
    let ky = 0;
    for (const code of this.held) {
      const v = STEER_KEYS[code];
      if (v) {
        kx += v[0];
        ky += v[1];
      }
    }
    if (kx || ky) {
      const l = Math.hypot(kx, ky);
      steer = { x: kx / l, y: ky / l };
      throttle = 1;
    } else if (this.stick && Math.hypot(this.stick.x, this.stick.y) > 0.12) {
      const l = Math.hypot(this.stick.x, this.stick.y);
      steer = { x: this.stick.x / l, y: this.stick.y / l };
      throttle = Math.min(1, l);
    } else if (this.pointer) {
      const dx = this.pointer.x - player.x;
      const dy = this.pointer.y - player.y;
      const d = Math.hypot(dx, dy);
      if (d > player.r * 0.9) {
        steer = { x: dx / d, y: dy / d };
        throttle = Math.min(1, (d - player.r * 0.9) / (player.r * FULL_THROTTLE_RADII));
      }
    }
    const input: SimInput = {
      steer, throttle,
      dash: this.latched.has('dash'), toxin: this.latched.has('toxin'), shock: this.latched.has('shock'), divide: this.latched.has('divide'),
    };
    this.latched.clear();
    return input;
  }

  destroy(): void {
    for (const f of this.off) f();
    this.off.length = 0;
  }
}
