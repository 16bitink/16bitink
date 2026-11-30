import type { PadRect } from '../render/layout';

/**
 * The thumbstick on touch screens: a raft only moves sideways, so it's a
 * one-axis stick, a pill with a knob that springs back to the middle. It
 * works like a regular joystick: the base stays put (by the strip's left
 * edge under the board, for the left thumb; in the middle of a wide
 * screen's right band) and the knob follows the thumb within its travel.
 * Past a small dead zone the raft moves at a steady speed: a light push is
 * a slower nudge, and most of the travel is full speed, so the speed
 * doesn't wander with the thumb. A short, still tap anywhere in the strip
 * throws the stone. Sizes in CSS px (docs/mobile-playbook.md: knob 48+,
 * base 120+).
 */
export const STICK = {
  /** The knob's diameter. */
  knob: 60,
  /** How far the knob goes either way from the middle. */
  travel: 64,
  /** The pill's height. */
  height: 72,
  /** Deflection (share of the travel) that reads as nothing. */
  dead: 0.15,
  /** Deflection from which the raft goes at full speed. */
  full: 0.6,
  /** Speed (share of full) just past the dead zone: a nudge, never a crawl. */
  floor: 0.45,
  /** The pill's left edge from the strip's left edge, when it sits on the left. */
  inset: 20,
  /** A touch this far (px) beyond the pill's ends still grabs the knob. */
  grab: 36,
} as const;

/** A touch this short (ms) that moved this little (px) is a tap. */
const TAP_MS = 250;
const TAP_MOVE = 12;
/** A tap still counts this long (ms) if the sim hasn't taken it yet. */
const TAP_KEEP_MS = 300;

/** The stick's reading for a knob `dx` px from the middle: -1 (full left) .. 1 (full right). */
export function stickValue(dx: number, travel: number): number {
  const a = Math.min(1, Math.abs(dx) / travel);
  if (a <= STICK.dead) return 0;
  const t = Math.min(1, (a - STICK.dead) / (STICK.full - STICK.dead));
  return Math.sign(dx) * (STICK.floor + (1 - STICK.floor) * t);
}

const HALF_W = STICK.travel + STICK.knob / 2;

/** The base's middle (px from the strip's left) for a strip `w` wide. */
export function homeX(w: number, align: PadRect['align']): number {
  if (align === 'left' && w >= HALF_W * 2 + STICK.inset) return STICK.inset + HALF_W;
  return w / 2;
}

/** Whether a touch at `x` takes hold of the stick (else it can only tap to throw). */
export function grabs(x: number, home: number): boolean {
  return Math.abs(x - home) <= HALF_W + STICK.grab;
}

export function isTap(ms: number, moved: number): boolean {
  return ms <= TAP_MS && moved <= TAP_MOVE;
}

/** What the play scene reads from a stick each step. */
export interface StickSource {
  value(): number;
  /** Whether the stick was tapped since the last call (a throw). */
  takeTap(): boolean;
}

export class Stick implements StickSource {
  private readonly el: HTMLElement;
  private readonly base: HTMLElement;
  private readonly knob: HTMLElement;
  private rect: PadRect | null = null;
  private pointer: number | null = null;
  /** Whether the held touch steers (it landed on the stick) or can only tap. */
  private steering = false;
  private home = 0;
  private x = 0;
  private startX = 0;
  private downAt = 0;
  private moved = 0;
  private tapAt = Number.NEGATIVE_INFINITY;

  constructor(parent: HTMLElement, private readonly now: () => number = () => performance.now()) {
    this.el = document.createElement('div');
    this.el.className = 'stick';
    this.el.hidden = true;
    this.el.innerHTML = '<div class="stick-base"><i class="stick-arrow l"></i><i class="stick-arrow r"></i><div class="stick-knob"></div></div>';
    this.base = this.el.querySelector<HTMLElement>('.stick-base')!;
    this.knob = this.el.querySelector<HTMLElement>('.stick-knob')!;
    this.el.addEventListener('pointerdown', this.down);
    this.el.addEventListener('pointermove', this.move);
    this.el.addEventListener('pointerup', this.up);
    this.el.addEventListener('pointercancel', this.cancel);
    this.el.addEventListener('lostpointercapture', this.cancel);
    parent.appendChild(this.el);
  }

  /** Puts the stick in its strip (CSS px on the page), or hides it. */
  place(rect: PadRect | null): void {
    this.rect = rect;
    this.el.hidden = rect === null;
    if (!rect) {
      this.release();
      return;
    }
    Object.assign(this.el.style, { left: `${rect.x}px`, top: `${rect.y}px`, width: `${rect.w}px`, height: `${rect.h}px` });
    this.home = homeX(rect.w, rect.align);
    if (this.pointer === null) this.rest();
    else this.draw(true);
  }

  value(): number {
    return this.pointer === null || !this.steering ? 0 : stickValue(this.x - this.home, STICK.travel);
  }

  takeTap(): boolean {
    const tapped = this.now() - this.tapAt <= TAP_KEEP_MS;
    this.tapAt = Number.NEGATIVE_INFINITY;
    return tapped;
  }

  /** Lets go (pause, a card over the game): the raft stops. */
  release(): void {
    this.pointer = null;
    this.steering = false;
    this.tapAt = Number.NEGATIVE_INFINITY;
    this.rest();
  }

  destroy(): void {
    this.el.remove();
  }

  private localX(e: PointerEvent): number {
    return e.clientX - this.el.getBoundingClientRect().left;
  }

  private readonly down = (e: PointerEvent): void => {
    // A second finger is ignored, unless the first press lost its pointerup (then the new one takes over).
    if (this.pointer !== null && !e.isPrimary) return;
    e.preventDefault();
    this.pointer = e.pointerId;
    this.x = this.localX(e);
    this.startX = this.x;
    this.steering = grabs(this.x, this.home);
    this.downAt = this.now();
    this.moved = 0;
    if (this.steering) this.draw(true);
    // Keeps the thumb's moves coming when it slides off the strip; best effort (an already-lifted pointer throws).
    try {
      this.el.setPointerCapture(e.pointerId);
    } catch {
      // Moves still arrive while the thumb stays on the strip.
    }
  };

  private readonly move = (e: PointerEvent): void => {
    if (e.pointerId !== this.pointer) return;
    this.x = this.localX(e);
    this.moved = Math.max(this.moved, Math.abs(this.x - this.startX));
    if (this.steering) this.draw(true);
  };

  private readonly up = (e: PointerEvent): void => {
    if (e.pointerId !== this.pointer) return;
    if (isTap(this.now() - this.downAt, this.moved)) this.tapAt = this.now();
    this.pointer = null;
    this.steering = false;
    this.rest();
  };

  private readonly cancel = (e: PointerEvent): void => {
    if (e.pointerId !== this.pointer) return;
    this.pointer = null;
    this.steering = false;
    this.rest();
  };

  /** The knob centred on the base, faded. */
  private rest(): void {
    this.x = this.home;
    this.draw(false);
  }

  private draw(active: boolean): void {
    const dx = Math.max(-STICK.travel, Math.min(STICK.travel, this.x - this.home));
    this.base.style.left = `${this.home - HALF_W}px`;
    this.knob.style.transform = `translateX(${dx}px)`;
    this.el.classList.toggle('active', active);
  }
}
