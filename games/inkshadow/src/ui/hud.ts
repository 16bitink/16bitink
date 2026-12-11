import { RARITY_CSS } from '../scenes/art';
import { WANDS } from '../sim/items';
import { poolInReach } from '../sim/shadows';
import { SPELLS, manaCost } from '../sim/spells';
import type { World } from '../sim/state';
import { flintManaMax } from '../sim/world';
import { button, h } from './dom';

const SPELL_KEYS = ['U', 'I', 'O', 'P'] as const;
const TOAST_TIME = 2600;

interface Slot {
  readonly el: HTMLElement;
  readonly name: HTMLElement;
  readonly cost: HTMLElement;
  readonly cd: HTMLElement;
}

/** The in-loop HUD: HP/mana/level top-left, spells + wand + Call at the bottom, Journal + sound top-right. */
export class Hud {
  readonly el: HTMLDivElement;
  private readonly hp = h('div');
  private readonly mana = h('div');
  private readonly lvl = h('div', 'is-lvl');
  private readonly slots: Slot[] = [];
  private readonly wand: Slot;
  private readonly call: Slot;
  private readonly toasts = h('div', 'is-toasts');
  readonly soundBtn: HTMLButtonElement;

  constructor(onJournal: () => void, onSound: () => void, soundOn: boolean) {
    this.el = h('div', 'is-hud');
    const tl = h('div', 'is-hud-tl', '', [h('div', 'is-bar is-hp', '', [this.hp]), h('div', 'is-bar is-mana', '', [this.mana]), this.lvl]);
    this.soundBtn = button('is-small', soundOn ? 'Sound on' : 'Sound off', onSound);
    const tr = h('div', 'is-hud-tr', '', [button('is-small', 'Journal (J)', onJournal), this.soundBtn]);
    const bottom = h('div', 'is-hud-bottom');
    for (let i = 0; i < 4; i++) {
      const s = slot(SPELL_KEYS[i]!);
      this.slots.push(s);
      bottom.appendChild(s.el);
    }
    this.wand = slot('K');
    this.call = slot('E');
    bottom.append(this.wand.el, this.call.el);
    this.el.append(tl, tr, bottom, this.toasts);
  }

  setSound(on: boolean): void {
    this.soundBtn.textContent = on ? 'Sound on' : 'Sound off';
  }

  update(w: World): void {
    const f = w.flint;
    this.hp.style.width = `${(100 * Math.max(0, f.hp)) / f.maxHp}%`;
    const mm = flintManaMax(w);
    this.mana.style.width = `${(100 * f.mana) / mm}%`;
    this.lvl.textContent = `HP ${Math.ceil(f.hp)}/${f.maxHp} · Mana ${Math.floor(f.mana)}/${mm} · Level ${f.level} · Potions ${f.potions}`;
    w.profile.prepared.forEach((sp, i) => {
      const s = this.slots[i]!;
      s.el.classList.toggle('is-empty', !sp);
      s.name.textContent = sp ? SPELLS[sp].name : '—';
      s.cost.textContent = sp ? `${Math.round(manaCost(w.profile, sp))}` : '';
      s.cd.style.height = sp ? `${Math.min(100, (100 * f.spellCd[i]!) / Math.max(0.01, SPELLS[sp].cooldown))}%` : '0';
    });
    const wd = WANDS[f.wand.def];
    this.wand.name.textContent = wd ? wd.name : 'Wand';
    this.wand.name.style.color = RARITY_CSS[f.wand.rarity] ?? '';
    this.wand.cd.style.height = `${Math.min(100, 100 * (f.wandCd / Math.max(0.01, wd?.interval ?? 0.35)))}%`;
    const known = w.profile.spellsKnown.includes('call');
    this.call.name.textContent = known ? 'Call' : 'Use';
    this.call.cost.textContent = known ? `${Math.round(manaCost(w.profile, 'call'))}` : '';
    this.call.el.classList.toggle('is-glow', known && poolInReach(w) !== null);
  }

  toast(text: string): void {
    const t = h('div', 'is-toast', text);
    this.toasts.appendChild(t);
    while (this.toasts.children.length > 3) this.toasts.firstChild?.remove();
    setTimeout(() => t.remove(), TOAST_TIME);
  }
}

function slot(key: string): Slot {
  const name = h('div', '', '');
  const cost = h('div', 'is-cost');
  const cd = h('div', 'is-cd');
  const el = h('div', 'is-skill', '', [h('span', 'is-key', key), name, cost, cd]);
  return { el, name, cost, cd };
}
