import { STICK_MIN, TOUCH } from '@16bitink/game-sdk';
import { NO_INPUT, type Input } from '../sim/state';
import { h } from './dom';

type Held = 'jump' | 'roll' | 'wand' | 'call' | 'potion' | 's0' | 's1' | 's2' | 's3';

/** Phone controls: left stick, big jump/roll/wand (≥48 px), smaller spells + Call (≥44 px). Shown by CSS on phones only. */
export class TouchControls {
  readonly el: HTMLDivElement;
  private sx = 0;
  private sy = 0;
  private readonly held = new Set<Held>();
  private readonly buttons = new Map<Held, HTMLElement>();

  constructor() {
    this.el = h('div', 'is-touch');
    this.el.appendChild(this.stick());
    const big = TOUCH.comfy + 12;
    const right = (i: number): number => 16 + i * (big + TOUCH.gap);
    this.add('jump', 'Jump', 'is-big', { right: right(0), bottom: 16 });
    this.add('roll', 'Roll', 'is-big', { right: right(1), bottom: 16 });
    this.add('wand', 'Wand', 'is-big', { right: right(0), bottom: 16 + big + TOUCH.gap });
    const mid = TOUCH.min + 4;
    for (let i = 0; i < 4; i++) this.add(`s${i}` as Held, String(i + 1), 'is-mid', { right: 16 + (3 - i) * (mid + TOUCH.gap), bottom: 16 + 2 * (big + TOUCH.gap) });
    this.add('call', 'Call', 'is-mid', { right: right(1) + 6, bottom: 16 + big + TOUCH.gap + 6 });
    this.add('potion', 'Q', 'is-mid', { right: right(2) + 6, bottom: 16 });
  }

  private stick(): HTMLElement {
    const base = h('div', 'is-stick');
    const knob = h('div', 'is-knob');
    base.style.width = base.style.height = `${STICK_MIN.base + 12}px`;
    base.appendChild(knob);
    const move = (e: PointerEvent): void => {
      const r = base.getBoundingClientRect();
      const dx = e.clientX - (r.left + r.width / 2);
      const dy = e.clientY - (r.top + r.height / 2);
      const m = Math.max(1, Math.hypot(dx, dy) / (r.width / 2));
      this.sx = dx / (r.width / 2) / m;
      this.sy = dy / (r.height / 2) / m;
      knob.style.transform = `translate(${this.sx * 40}px, ${this.sy * 40}px)`;
    };
    const end = (): void => {
      this.sx = this.sy = 0;
      knob.style.transform = '';
    };
    base.addEventListener('pointerdown', (e) => {
      base.setPointerCapture(e.pointerId);
      move(e);
    });
    base.addEventListener('pointermove', (e) => e.buttons && move(e));
    base.addEventListener('pointerup', end);
    base.addEventListener('pointercancel', end);
    return base;
  }

  private add(id: Held, text: string, size: string, at: { right: number; bottom: number }): void {
    const b = h('div', `is-tbtn ${size}`, text);
    b.style.right = `${at.right}px`;
    b.style.bottom = `${at.bottom}px`;
    b.addEventListener('pointerdown', (e) => {
      b.setPointerCapture(e.pointerId);
      this.held.add(id);
    });
    const up = (): void => void this.held.delete(id);
    b.addEventListener('pointerup', up);
    b.addEventListener('pointercancel', up);
    this.buttons.set(id, b);
    this.el.appendChild(b);
  }

  /** Call glows when a pool is in reach. */
  setCallGlow(on: boolean): void {
    this.buttons.get('call')?.classList.toggle('is-glow', on);
  }

  read(): Input {
    const t = 0.35;
    const s = (k: Held): boolean => this.held.has(k);
    return {
      ...NO_INPUT,
      left: this.sx < -t, right: this.sx > t, up: this.sy < -0.5, down: this.sy > 0.5,
      jump: s('jump'), roll: s('roll'), wand: s('wand'), call: s('call'), potion: s('potion'),
      spells: [s('s0'), s('s1'), s('s2'), s('s3')],
    };
  }
}
