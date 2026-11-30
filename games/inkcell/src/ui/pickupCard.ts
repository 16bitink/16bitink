import { CATALOGUE } from '../design/catalogue';
import { BODY_SIZE_KEY, type InkName, type PartKind, type Tier } from '../design/types';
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

/** The body-size mutation's picture: a pen cell outline with one folded membrane wall per size and an outward arrow. */
export function bodySizeIcon(size: number, px: number): string {
  const walls = Array.from({ length: size }, (_, i) => `<circle cx="40" cy="40" r="${30 - i * 4}" fill="none" stroke="#1b1a1f" stroke-width="${i ? 1.2 : 2.4}" opacity="${i ? 0.6 : 1}"/>`).join('');
  return `<svg width="${px}" height="${px}" viewBox="0 0 80 80" aria-hidden="true"><circle cx="40" cy="40" r="30" fill="#9fcfc4" opacity="0.55"/>${walls}`
    + '<path d="M58 22 L70 10 M62 10 H70 V18" fill="none" stroke="#987226" stroke-width="2.6" stroke-linecap="round"/></svg>';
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
    const body = info.part === BODY_SIZE_KEY;
    const name = spec ? `${spec.name} ${ROMAN[tier - 1]}` : body ? `Body size ${ROMAN[tier - 1]}` : info.part;
    const up = info.owned > 0 && tier > info.owned;
    const what = pickupLine(info.part, tier);
    const how = body ? 'Choose it under Body size in the editor' : info.canDivide ? 'Divide to wear it' : 'Wear it in the editor after the level';
    el.innerHTML = `<small class="pk-kicker">Mutation</small><span class="pk-pic"></span><b class="pk-name">${esc(name)}</b>`
      + (what ? `<span class="pk-what">${up ? 'Upgrade: ' : ''}${esc(what)}</span>` : '')
      + `<span class="pk-how">${esc(how)}</span>`
      + (info.first ? `<span class="pk-note">${esc(FIRST_NOTE)}</span>` : '');
    if (spec) el.querySelector('.pk-pic')?.appendChild(partThumb(spec.kind, tier, info.ink, info.phone ? 48 : 80));
    else if (body) el.querySelector('.pk-pic')!.innerHTML = bodySizeIcon(tier, info.phone ? 48 : 80);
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
