import { CATALOGUE } from '../design/catalogue';
import type { InkName, PartKind, Tier } from '../design/types';
import { esc, partThumb } from './dom';
import { PART_LINES } from './labels';

const ROMAN = ['I', 'II', 'III'] as const;
const HOLD_MS = 3500;
const FADE_MS = 400;
const FIRST_NOTE = 'A strand of DNA from a popped cell.';

export interface PickupInfo {
  readonly part: string;
  readonly tier: number;
  readonly ink: InkName;
  /** Highest tier of this part already unlocked (0 = none). */
  readonly owned: number;
  readonly canDivide: boolean;
  readonly first: boolean;
  readonly phone: boolean;
}

export function pickupLine(part: string, tier: number): string {
  const lines = PART_LINES[part];
  return lines?.[Math.min(2, Math.max(0, tier - 1))] ?? lines?.[0] ?? '';
}

/** Queues the "Mutation" cards: one at a time, never overlapping. */
export class PickupCards {
  private queue: PickupInfo[] = [];
  private current: HTMLElement | null = null;
  private timers: number[] = [];
  private dead = false;

  constructor(private readonly layer: HTMLElement) {}

  show(info: PickupInfo): void {
    if (this.dead) return;
    this.queue.push(info);
    if (!this.current) this.next();
  }

  destroy(): void {
    this.dead = true;
    for (const t of this.timers) clearTimeout(t);
    this.timers = [];
    this.queue = [];
    this.current?.remove();
    this.current = null;
  }

  private next(): void {
    const info = this.queue.shift();
    if (!info) return;
    const spec = CATALOGUE[info.part as PartKind];
    const tier = Math.min(3, Math.max(1, info.tier)) as Tier;
    const el = document.createElement('div');
    el.className = 'pickup';
    el.setAttribute('role', 'status');
    const name = spec ? `${spec.name} ${ROMAN[tier - 1]}` : info.part;
    const up = info.owned > 0 && tier > info.owned;
    const what = pickupLine(info.part, tier);
    const how = info.canDivide ? 'Divide to wear it' : 'Wear it in the editor after the level';
    el.innerHTML = `<small class="pk-kicker">Mutation</small><span class="pk-pic"></span><b class="pk-name">${esc(name)}</b>`
      + (what ? `<span class="pk-what">${up ? 'Upgrade: ' : ''}${esc(what)}</span>` : '')
      + `<span class="pk-how">${esc(how)}</span>`
      + (info.first ? `<span class="pk-note">${esc(FIRST_NOTE)}</span>` : '');
    if (spec) el.querySelector('.pk-pic')?.appendChild(partThumb(spec.kind, tier, info.ink, info.phone ? 48 : 80));
    this.layer.appendChild(el);
    this.current = el;
    this.timers.push(window.setTimeout(() => el.classList.add('out'), HOLD_MS));
    this.timers.push(window.setTimeout(() => {
      el.remove();
      if (this.current === el) this.current = null;
      this.next();
    }, HOLD_MS + FADE_MS));
  }
}
