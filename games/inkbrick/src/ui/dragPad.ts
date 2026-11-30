import type { PadRect } from '../render/layout';

/**
 * Touch steering (phones, tablets): the raft follows the finger's movement,
 * like a trackpad, as in most phone brick breakers. A finger anywhere, in
 * the strip under the board or on the board itself, moves the raft
 * DRAG.gain times as far as it moved on the screen. The same swipe always
 * gives the same move, from wherever it starts and at any speed: there is
 * no dead zone, no speed to manage, and the finger never covers the raft.
 * A short, still tap throws the stone.
 *
 * (2026-11-30: this replaced a thumbstick that set the raft's speed. A small
 * push did nothing, and a slightly bigger one ran away.)
 */
export const DRAG = {
  /** Raft px on screen per finger px: a little over 1, so one thumb swipe crosses the board. */
  gain: 1.5,
  /** The drawn rail's height in the strip (a hint of where the thumb goes). */
  rail: 56,
  /** The rail's gap to the strip's sides. */
  inset: 16,
} as const;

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
  down(id: string, x: number): void;
  move(id: string, x: number): void;
  up(id: string): void;
  cancel(id: string): void;
  /** The finger's movement (CSS px) since the last call. */
  takeDx(): number;
  /** Whether there was a tap (a throw) since the last call. */
  takeTap(): boolean;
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

  constructor(private readonly now: () => number = () => performance.now()) {}

  get held(): boolean {
    return this.pointer !== null;
  }

  down(id: string, x: number): void {
    this.pointer = id;
    this.lastX = x;
    this.startX = x;
    this.downAt = this.now();
    this.moved = 0;
  }

  move(id: string, x: number): void {
    if (id !== this.pointer) return;
    this.dx += x - this.lastX;
    this.lastX = x;
    this.moved = Math.max(this.moved, Math.abs(x - this.startX));
  }

  up(id: string): void {
    if (id !== this.pointer) return;
    if (isTap(this.now() - this.downAt, this.moved)) this.tapAt = this.now();
    this.pointer = null;
  }

  cancel(id: string): void {
    if (id === this.pointer) this.pointer = null;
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
    this.pointer = null;
    this.dx = 0;
    this.tapAt = Number.NEGATIVE_INFINITY;
  }
}

/** The strip under the board (or low in the right band): a rail that the thumb slides along. */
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
  }

  destroy(): void {
    this.el.remove();
  }

  private readonly onDown = (e: PointerEvent): void => {
    e.preventDefault();
    this.down(`pad:${e.pointerId}`, e.clientX);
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
  };

  private readonly onUp = (e: PointerEvent): void => {
    this.up(`pad:${e.pointerId}`);
    this.el.classList.toggle('active', this.held);
  };

  private readonly onCancel = (e: PointerEvent): void => {
    this.cancel(`pad:${e.pointerId}`);
    this.el.classList.toggle('active', this.held);
  };
}
