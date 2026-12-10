import type { PadRect } from '../render/layout';

/**
 * Touch steering (phones, tablets), two ways:
 * - The strip under the board is a one-axis stick with ONE speed: hold the
 *   thumb a little left or right of where it came down and the raft goes
 *   that way at STICK.speed, however far the thumb is pushed. Let go (or come
 *   back to the middle) and it stops at once. The middle follows the thumb
 *   when it is pushed past STICK.follow, so turning back is a short move.
 * - A finger on the board itself drags the raft like a trackpad: DRAG.gain
 *   times as far as it moved on screen.
 * A short, still tap on either throws the stone.
 *
 * (2026-12-03: the strip was a trackpad too, but it looks like a stick, and
 * a held thumb did nothing while a quick slide flew. Earlier sticks set a
 * speed from the push, so a small push did nothing and a bit more ran away;
 * this one has no speed to manage.)
 */
export const DRAG = {
  /** Raft px on screen per finger px: a little over 1, so one thumb swipe crosses the board. */
  gain: 1.5,
  /** The drawn rail's height in the strip (a hint of where the thumb goes). */
  rail: 56,
  /** The rail's gap to the strip's sides. */
  inset: 16,
} as const;

export const STICK = {
  /** A thumb this close (CSS px) to the middle holds the raft still (jitter, taps). */
  dead: 6,
  /** The middle trails the thumb by at most this much (CSS px), so turning back takes dead + follow. */
  follow: 24,
  /** The raft's one speed, board px/s: a little faster than the fastest stone (640), slower than the arrow keys (900). */
  speed: 720,
} as const;

/** The stick's middle after the thumb moved to `x`: it trails the thumb by at most STICK.follow. */
export function trail(origin: number, x: number): number {
  if (x - origin > STICK.follow) return x - STICK.follow;
  if (origin - x > STICK.follow) return x + STICK.follow;
  return origin;
}

/** Which way the stick steers for a thumb at `x`: -1, 0 or 1, never a speed. */
export function stickDir(origin: number, x: number): -1 | 0 | 1 {
  const d = x - origin;
  return d > STICK.dead ? 1 : d < -STICK.dead ? -1 : 0;
}

/** The raft's next x (board px) after a finger moved `dx` CSS px: the same swipe, the same move. */
export function dragTo(current: number, dx: number, boardPerCss: number): number {
  return current + dx * DRAG.gain * boardPerCss;
}

/** A touch this short (ms) that moved this little (px) is a tap. */
const TAP_MS = 250;
const TAP_MOVE = 12;
/** A tap still counts this long (ms) if the sim hasn't taken it yet. */
const TAP_KEEP_MS = 300;

export function isTap(ms: number, moved: number): boolean {
  return ms <= TAP_MS && moved <= TAP_MOVE;
}

/** What the play scene reads each step, and where it feeds the board's touches. Positions in CSS px. */
export interface DragSource {
  /** `stick`: the touch steers at one speed (the strip) instead of dragging (the board). */
  down(id: string, x: number, stick?: boolean): void;
  move(id: string, x: number): void;
  up(id: string): void;
  cancel(id: string): void;
  /** The finger's movement (CSS px) since the last call. */
  takeDx(): number;
  /** Whether there was a tap (a throw) since the last call. */
  takeTap(): boolean;
  /** Where the held stick steers: -1, 0 or 1 (0 when no thumb is on the strip). */
  dir(): -1 | 0 | 1;
}

/** One finger at a time (a new one takes over); no DOM, so the strip and the board share it. */
export class Drag implements DragSource {
  private pointer: string | null = null;
  private lastX = 0;
  private startX = 0;
  private downAt = 0;
  private moved = 0;
  private dx = 0;
  private tapAt = Number.NEGATIVE_INFINITY;
  private stick = false;
  private origin = 0;
  private steer: -1 | 0 | 1 = 0;

  constructor(private readonly now: () => number = () => performance.now()) {}

  get held(): boolean {
    return this.pointer !== null;
  }

  down(id: string, x: number, stick = false): void {
    this.pointer = id;
    this.lastX = x;
    this.startX = x;
    this.downAt = this.now();
    this.moved = 0;
    this.stick = stick;
    this.origin = x;
    this.steer = 0;
  }

  move(id: string, x: number): void {
    if (id !== this.pointer) return;
    if (this.stick) {
      this.origin = trail(this.origin, x);
      this.steer = stickDir(this.origin, x);
    } else {
      this.dx += x - this.lastX;
    }
    this.lastX = x;
    this.moved = Math.max(this.moved, Math.abs(x - this.startX));
  }

  up(id: string): void {
    if (id !== this.pointer) return;
    if (isTap(this.now() - this.downAt, this.moved)) this.tapAt = this.now();
    this.letGo();
  }

  cancel(id: string): void {
    if (id === this.pointer) this.letGo();
  }

  dir(): -1 | 0 | 1 {
    return this.pointer !== null && this.stick ? this.steer : 0;
  }

  private letGo(): void {
    this.pointer = null;
    this.stick = false;
    this.steer = 0;
  }

  takeDx(): number {
    const dx = this.dx;
    this.dx = 0;
    return dx;
  }

  takeTap(): boolean {
    const tapped = this.now() - this.tapAt <= TAP_KEEP_MS;
    this.tapAt = Number.NEGATIVE_INFINITY;
    return tapped;
  }

  /** Lets go (pause, a card over the game): nothing carries over. */
  release(): void {
    this.letGo();
    this.dx = 0;
    this.tapAt = Number.NEGATIVE_INFINITY;
  }
}

/** The strip under the board (or low in the right band): the one-speed stick; the arrow it steers to lights up. */
export class DragPad extends Drag {
  private readonly el: HTMLElement;

  constructor(parent: HTMLElement, now?: () => number) {
    super(now);
    this.el = document.createElement('div');
    this.el.className = 'drag-pad';
    this.el.hidden = true;
    this.el.innerHTML = '<div class="drag-rail"><i class="drag-arrow l"></i><i class="drag-grip"></i><i class="drag-arrow r"></i></div>';
    this.el.addEventListener('pointerdown', this.onDown);
    this.el.addEventListener('pointermove', this.onMove);
    this.el.addEventListener('pointerup', this.onUp);
    this.el.addEventListener('pointercancel', this.onCancel);
    this.el.addEventListener('lostpointercapture', this.onCancel);
    parent.appendChild(this.el);
  }

  /** Puts the strip on the page (CSS px), or hides it. */
  place(rect: PadRect | null): void {
    this.el.hidden = rect === null;
    if (!rect) {
      this.release();
      return;
    }
    Object.assign(this.el.style, { left: `${rect.x}px`, top: `${rect.y}px`, width: `${rect.w}px`, height: `${rect.h}px` });
  }

  override release(): void {
    super.release();
    this.el.classList.remove('active');
    this.show();
  }

  private show(): void {
    const d = this.dir();
    this.el.classList.toggle('go-l', d < 0);
    this.el.classList.toggle('go-r', d > 0);
  }

  destroy(): void {
    this.el.remove();
  }

  private readonly onDown = (e: PointerEvent): void => {
    e.preventDefault();
    this.down(`pad:${e.pointerId}`, e.clientX, true);
    this.el.classList.add('active');
    // Keeps the thumb's moves coming when it slides off the strip; best effort (an already-lifted pointer throws).
    try {
      this.el.setPointerCapture(e.pointerId);
    } catch {
      // Moves still arrive while the thumb stays on the strip.
    }
  };

  private readonly onMove = (e: PointerEvent): void => {
    this.move(`pad:${e.pointerId}`, e.clientX);
    this.show();
  };

  private readonly onUp = (e: PointerEvent): void => {
    this.up(`pad:${e.pointerId}`);
    this.el.classList.toggle('active', this.held);
    this.show();
  };

  private readonly onCancel = (e: PointerEvent): void => {
    this.cancel(`pad:${e.pointerId}`);
    this.el.classList.toggle('active', this.held);
    this.show();
  };
}
