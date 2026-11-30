import { PHONE_MEDIA } from '@16bitink/game-sdk';
import type { WorldImages } from '../../art/world/images';
import { WASHES } from '../../art/palette';
import { CATALOGUE } from '../../design/catalogue';
import { wrapAngle } from '../../design/geometry';
import { BODY_LIMITS, BODY_SIZES, EYE_LOOKS, FREE_EYE_LOOKS, INKS, PART_KINDS, PATTERNS, TRIMS, type BodySize, type CellDesign, type EyeLook, type InkName, type PartKind, type Pattern, type Tier, type Trim, type Unlocked } from '../../design/types';
import { BODY_SIZE_FROM } from '../../design/bodySize';
import type { SoundBoard } from '../../audio/sound';
import { radiusAt } from '../../design/geometry';
import { EARNABLE_EYES, EARNABLE_TRIMS, eyeKey, inkKey, ownedKeys, partKey, patternKey, START_COLONY, trimKey } from '../../app/unlocks';
import { esc, ICON, partThumb, thumbAngle, wire } from '../dom';
import { ARROW, renderPartCard, ROMAN } from './partCard';
import { EYE_LABEL, PATTERN_LABEL, TRIM_LABEL } from '../labels';
import { GaugePanel } from './gauges';
import {
  available, costOf, gauges, move, openEditor, partNear, place, previewMove, previewPlace, remove, setBodySize, setEyes, setInk, setPattern, setTier, setTrim,
  statsOf, toggleMirror, tryBody, undo, upgrade, upgradeAll, upgradeAllCost, upgradable, upgradeCost, upgradeTarget, type EditResult, type EditorState,
} from './model';
import { handlePoints, Slide, slideLayout, slotOf, type SlideState } from './slide';

/**
 * The cell editor (the heart of the game): the specimen large on a slide,
 * a tray of the parts found (locked ones as faint silhouettes), drag a part
 * onto the membrane and it snaps where it fits (red where it can't), drag
 * placed parts along the membrane or off to remove, tap one (or its gold
 * upgrade badge) for its part card (grade pictures, Upgrade, grades, Pair,
 * Remove; Esc / U / Delete on a keyboard); the Look tab has body handles, inks, patterns and
 * eyes. Live pen gauges, a DNA budget (the bank pays the difference), Undo,
 * Done. Touch first: everything is a tap or a drag, targets ≥ 44 px.
 */
export interface EditorOpts {
  readonly design: CellDesign;
  readonly bank: number;
  readonly unlocked: Unlocked;
  /** Inks and patterns earned (missing = all); the rest show locked. */
  readonly inks?: readonly InkName[];
  readonly patterns?: readonly Pattern[];
  /** Earned eye looks (beyond the four free ones) and membrane trims (missing = all). */
  readonly eyes?: readonly EyeLook[];
  readonly trims?: readonly Trim[];
  /** Largest body size unlocked (missing = 1: only Captain Zoe and Mossy give more). */
  readonly bodySize?: BodySize;
  /** Keys already looked at; owned things not in it wear a "new" mark. */
  readonly seen?: readonly string[];
  readonly images: WorldImages;
  readonly sound: SoundBoard;
  /** Header line: "Redraw your cell" or "Your daughter cell". */
  readonly title: string;
  readonly kicker: string;
  /** A part kind whose upgrade to point at: opens with that worn part selected and its badge pulsing hard. */
  readonly highlight?: PartKind;
}


export interface EditorResult {
  readonly design: CellDesign;
  readonly bank: number;
  /** Keys of everything owned when it closed: the player has now seen them. */
  readonly viewed: readonly string[];
}

type Drag =
  | { mode: 'new'; kind: PartKind; tier: Tier; x0: number; y0: number; t0: number; moved: boolean }
  | { mode: 'move'; index: number; x0: number; y0: number; moved: boolean }
  | { mode: 'body'; which: 'aspect' | 'bulge'; x0: number; y0: number; body: CellDesign['body'] };

const LABEL_EYES = EYE_LABEL;
const LABEL_TRIM = TRIM_LABEL;
const LABEL_PATTERN = PATTERN_LABEL;
const MOVE_PX = 6;

export class Editor {
  private s: EditorState;
  private readonly el: HTMLElement;
  private readonly canvas: HTMLCanvasElement;
  private readonly slide: Slide;
  private readonly gaugePanel: GaugePanel;
  private drag: Drag | null = null;
  private pointer: { x: number; y: number } | null = null;
  private selected: number | null = null;
  private tab: 'parts' | 'look' = 'parts';
  /**
   * Whether new parts go on as mirrored pairs. The Pairs switch shows only while nothing is selected; with a part
   * selected its card's own button splits or pairs that part (owner 2026-11-30: never two buttons for one thing).
   */
  private pairs = true;
  private raf = 0;
  private t = 0;
  private lastT = 0;
  private msgTimer: ReturnType<typeof setTimeout> | null = null;
  private ghost: HTMLCanvasElement | null = null;
  private readonly off: (() => void)[] = [];

  constructor(parent: HTMLElement, private readonly o: EditorOpts, private readonly done: (r: EditorResult) => void) {
    this.s = openEditor(o.design, o.bank, o.unlocked, { inks: o.inks, patterns: o.patterns, eyes: o.eyes, trims: o.trims, bodySize: o.bodySize ?? 1 });
    this.el = document.createElement('div');
    this.el.className = 'ed';
    this.el.innerHTML = `
      <div class="ed-col left"><div class="tabs"><button class="tab on" data-act="tab" data-tab="parts">Parts</button><button class="tab" data-act="tab" data-tab="look">Look</button></div><div class="tray"></div><div class="look" hidden></div></div>
      <div class="ed-centre"><canvas class="slide"></canvas><div class="ed-head"><p class="kicker">${esc(o.kicker)}</p><p class="title" style="font-size:30px">${esc(o.title)}</p></div><div class="badges"></div><div class="ed-msg"></div></div>
      <div class="ed-col right"><div class="bank"></div><div class="upall-slot"></div><div class="bsize"></div><div class="gauges"></div><section class="partcard" role="dialog" tabindex="-1" hidden></section>
        <div class="ed-btns"><button class="btn plain pairs on" data-act="pairs" aria-pressed="true" title="New parts go on as mirrored pairs">Pairs</button><button class="btn plain" data-act="undo">Undo</button><button class="btn go big done" data-act="done">Done</button></div></div>`;
    parent.appendChild(this.el);
    this.canvas = this.el.querySelector<HTMLCanvasElement>('canvas.slide')!;
    this.slide = new Slide(this.canvas.getContext('2d')!, o.images);
    this.gaugePanel = new GaugePanel(this.el.querySelector<HTMLElement>('.gauges')!, gauges(statsOf(this.s)));
    wire(this.el, {
      tab: (b) => this.setTab(b.dataset.tab as 'parts' | 'look'),
      pairs: (b) => {
        this.pairs = !this.pairs;
        b.classList.toggle('on', this.pairs);
        b.setAttribute('aria-pressed', String(this.pairs));
      },
      undo: () => {
        this.s = undo(this.s);
        this.selected = null;
        this.o.sound.play('remove');
        this.refresh();
      },
      done: () => this.finish(),
    });
    this.bindPointer();
    if (o.highlight) {
      const i = upgradable(this.s).find((j) => this.s.design.parts[j]!.kind === o.highlight);
      if (i !== undefined) this.selected = i;
    }
    this.refresh();
    if (this.selected !== null) this.focusCard('upgrade');
    this.lastT = performance.now();
    const loop = (now: number): void => {
      const dt = Math.min(0.05, Math.max(0, (now - this.lastT) / 1000));
      this.lastT = now;
      this.t += dt;
      this.frame(dt);
      this.raf = requestAnimationFrame(loop);
    };
    this.raf = requestAnimationFrame(loop);
  }

  private finish(): void {
    this.o.sound.play('place');
    const r = { design: this.s.design, bank: available(this.s), viewed: ownedKeys({ unlocked: this.o.unlocked, inks: this.o.inks ?? INKS, patterns: this.o.patterns ?? PATTERNS, eyes: this.o.eyes ?? EARNABLE_EYES, trims: this.o.trims ?? EARNABLE_TRIMS, colony: START_COLONY, bodySize: this.o.bodySize ?? 1 }) };
    this.destroy();
    this.done(r);
  }

  destroy(): void {
    cancelAnimationFrame(this.raf);
    for (const f of this.off) f();
    this.ghost?.remove();
    this.el.remove();
  }

  // Panels ------------------------------------------------------------------

  private setTab(tab: 'parts' | 'look'): void {
    this.tab = tab;
    for (const b of this.el.querySelectorAll<HTMLElement>('.tab')) b.classList.toggle('on', b.dataset.tab === tab);
    this.el.querySelector<HTMLElement>('.tray')!.hidden = tab !== 'parts';
    this.el.querySelector<HTMLElement>('.look')!.hidden = tab !== 'look';
    this.selected = null;
    this.refresh();
  }

  private isNew(key: string): boolean {
    return this.o.seen !== undefined && !this.o.seen.includes(key);
  }

  private refresh(): void {
    this.renderTray();
    this.renderLook();
    this.renderBank();
    this.renderCard();
  }

  private renderTray(): void {
    const tray = this.el.querySelector<HTMLElement>('.tray')!;
    const st = statsOf(this.s);
    const ink = this.s.design.ink;
    tray.innerHTML = '';
    const kinds = [...PART_KINDS].sort((a, b) => Number(!this.s.unlocked[a]) - Number(!this.s.unlocked[b]));
    for (const kind of kinds) {
      const top = this.s.unlocked[kind];
      const spec = CATALOGUE[kind];
      const n = st.counts[kind] ?? 0;
      const card = document.createElement('button');
      const fresh = top !== undefined && this.isNew(partKey(kind, top));
      card.className = `pcard${top ? '' : ' locked'}${top && n >= spec.max ? ' full' : ''}${fresh ? ' fresh' : ''}`;
      card.dataset.kind = kind;
      const tier = (top ?? 1) as Tier;
      card.innerHTML = `${fresh ? '<span class="newmark">' + (top && top > 1 ? 'new tier' : 'new') + '</span>' : ''}<span class="pips">${top ? [1, 2, 3].map((t) => `<i class="${t <= top ? 'on' : ''}"></i>`).join('') : ''}</span>${top ? `<span class="count">${n}/${spec.max}</span>` : ''}<i class="th"></i><span class="pn">${esc(top && top > 1 ? `${spec.name} ${ROMAN[top - 1]}` : spec.name)}</span><span class="pc">${top ? `${spec.tiers[tier].cost} protein` : 'find its mutation'}</span>`;
      card.querySelector('i.th')?.replaceWith(partThumb(kind, tier, ink, 64));
      tray.appendChild(card);
      if (!top) continue;
      card.addEventListener('pointerdown', (e) => {
        e.preventDefault();
        this.drag = { mode: 'new', kind, tier, x0: e.clientX, y0: e.clientY, t0: performance.now(), moved: false };
        this.selected = null;
        this.renderCard();
      });
    }
  }

  private inkOwned = (ink: InkName): boolean => this.o.inks === undefined || this.o.inks.includes(ink);
  private patternOwned = (p: Pattern): boolean => this.o.patterns === undefined || this.o.patterns.includes(p);
  private eyeOwned = (e: EyeLook): boolean => FREE_EYE_LOOKS.includes(e) || this.o.eyes === undefined || this.o.eyes.includes(e);
  private trimOwned = (t: Trim): boolean => t === 'none' || this.o.trims === undefined || this.o.trims.includes(t);
  private lockedCosmetics = (): boolean =>
    INKS.some((i) => !this.inkOwned(i)) || PATTERNS.some((p) => !this.patternOwned(p)) || EYE_LOOKS.some((e) => !this.eyeOwned(e)) || TRIMS.some((t) => !this.trimOwned(t));

  /** A chip that may be locked ("earned later") or new: patterns, eye looks, trims. */
  private chipHtml(act: string, v: string, label: string, on: boolean, own: boolean, fresh: boolean): string {
    return `<button class="chip ${on ? 'on' : ''}${own ? '' : ' locked'}${fresh ? ' fresh' : ''}" data-act="${act}" data-v="${v}" ${own ? '' : 'disabled'} title="${own ? label : `${label} (earned later)`}" aria-label="${own ? label : `${label} (earned later)`}">${label}${fresh ? '<span class="newmark">new</span>' : ''}</button>`;
  }

  private inkHtml(ink: InkName, cur: InkName): string {
    const own = this.inkOwned(ink);
    const fresh = own && this.isNew(inkKey(ink));
    return `<button class="sw ${ink === cur ? 'on' : ''}${own ? '' : ' locked'}${fresh ? ' fresh' : ''}" data-act="ink" data-v="${ink}" aria-label="${ink}${own ? '' : ' (earned later)'}" title="${own ? ink : 'earned later'}" ${own ? '' : 'disabled'} style="background:${WASHES[ink].wash}">${fresh ? '<span class="newmark">new</span>' : ''}</button>`;
  }

  private patternHtml(p: Pattern, cur: Pattern): string {
    const own = this.patternOwned(p);
    return this.chipHtml('pattern', p, LABEL_PATTERN[p], p === cur, own, own && this.isNew(patternKey(p)));
  }

  private eyeHtml(e: EyeLook, cur: EyeLook): string {
    const own = this.eyeOwned(e);
    return this.chipHtml('eyes', e, LABEL_EYES[e], e === cur, own, own && !FREE_EYE_LOOKS.includes(e) && this.isNew(eyeKey(e)));
  }

  private trimHtml(t: Trim, cur: Trim): string {
    const own = this.trimOwned(t);
    return this.chipHtml('trim', t, LABEL_TRIM[t], t === cur, own, own && t !== 'none' && this.isNew(trimKey(t)));
  }

  private renderLook(): void {
    const look = this.el.querySelector<HTMLElement>('.look')!;
    const d = this.s.design;
    look.innerHTML = `
      <h4>Body</h4>
      <label class="slider"><span>Length</span><input type="range" data-k="aspect" min="${BODY_LIMITS.aspect.min}" max="${BODY_LIMITS.aspect.max}" step="0.02" value="${d.body.aspect}"></label>
      <label class="slider"><span>Bulge</span><input type="range" data-k="bulge" min="${BODY_LIMITS.bulge.min}" max="${BODY_LIMITS.bulge.max}" step="0.02" value="${d.body.bulge}"></label>
      <p class="note" style="font-size:18px">or drag the handles on the slide</p>
      <h4>Ink</h4><div class="swatches">${INKS.map((ink) => this.inkHtml(ink, d.ink)).join('')}</div>
      <h4>Pattern</h4><div class="chips">${PATTERNS.map((p) => this.patternHtml(p, d.pattern)).join('')}</div>
      ${this.lockedCosmetics() ? '<p class="note" style="font-size:18px">Faint ones are earned in later levels.</p>' : ''}
      <h4>Eyes</h4><div class="chips">${EYE_LOOKS.map((e) => this.eyeHtml(e, d.eyes ?? 'bright')).join('')}</div>
      <h4>Edge</h4><div class="chips">${TRIMS.map((t) => this.trimHtml(t, d.trim ?? 'none')).join('')}</div>`;
    const lookTab = this.el.querySelector<HTMLElement>('.tab[data-tab="look"]');
    lookTab?.classList.toggle('fresh', INKS.some((i) => this.inkOwned(i) && this.isNew(inkKey(i))) || PATTERNS.some((p) => this.patternOwned(p) && this.isNew(patternKey(p))) || EARNABLE_EYES.some((e) => this.eyeOwned(e) && this.isNew(eyeKey(e))) || EARNABLE_TRIMS.some((t) => this.trimOwned(t) && this.isNew(trimKey(t))));
    wire(look, {
      ink: (b) => this.apply(setInk(this.s, b.dataset.v as CellDesign['ink'])),
      pattern: (b) => this.apply(setPattern(this.s, b.dataset.v as CellDesign['pattern'])),
      eyes: (b) => this.apply(setEyes(this.s, b.dataset.v as NonNullable<CellDesign['eyes']>)),
      trim: (b) => this.apply(setTrim(this.s, b.dataset.v as Trim)),
    });
    for (const input of look.querySelectorAll<HTMLInputElement>('input[type=range]')) {
      const start = (): void => {
        this.bodyStart = this.s;
      };
      input.addEventListener('pointerdown', start);
      input.addEventListener('input', () => {
        const base = this.bodyStart ?? this.s;
        const body = { ...this.s.design.body, [input.dataset.k!]: Number(input.value) };
        const next = tryBody(this.s, body);
        this.s = { ...next, history: base === this.s ? next.history : [...base.history, base.design] };
        this.renderBank();
      });
      input.addEventListener('change', () => {
        this.bodyStart = null;
        this.renderTray();
      });
    }
  }

  private bodyStart: EditorState | null = null;

  private renderBank(): void {
    const bank = this.el.querySelector<HTMLElement>('.bank')!;
    const left = available(this.s);
    const delta = this.o.bank - left;
    const cost = costOf(this.s.design);
    this.renderSize();
    bank.innerHTML = `<span class="kicker">Protein to spend</span><span class="big">${ICON.dna}${left}</span>
      <span class="delta ${delta > 0 ? 'spend' : delta < 0 ? 'refund' : ''}">${delta > 0 ? `− ${delta} <span class="dl">for these changes</span><span class="ds">spent</span>` : delta < 0 ? `+ ${-delta} <span class="dl">back from parts removed</span><span class="ds">back</span>` : 'No changes yet'}</span><span class="dim worth" style="font-size:14px">This cell is worth ${cost} protein</span>`;
    this.renderUpAll(left);
  }

  /**
   * Body size I / II / III above the gauges, like the part card's Grade row: a bigger body fits more parts but
   * turns and swims slower (the gauges show it). Locked steps say which boss drops them. No protein cost: the
   * slower cell is the price.
   */
  private renderSize(): void {
    const box = this.el.querySelector<HTMLElement>('.bsize');
    if (!box) return;
    const cur = this.s.design.size ?? 1;
    const top = this.o.bodySize ?? 1;
    const room = Math.round(statsOf(this.s).room * 100);
    const next = BODY_SIZES.find((n) => n > top);
    box.innerHTML = `<div class="bs-head"><span class="kicker">Body size</span><span class="bs-room" title="How much of the membrane your parts cover">Room ${room}%<span class="bs-used"> used</span></span></div>
      <div class="bs-steps" role="group" aria-label="Body size">${BODY_SIZES.map((n) => {
        const own = n <= top;
        const label = own ? `Body size ${ROMAN[n - 1]}` : `Body size ${ROMAN[n - 1]}: beat ${BODY_SIZE_FROM[n]}`;
        return `<button class="pc-chip${n === cur ? ' on' : ''}${own ? '' : ' unfound'}" data-act="bsize" data-v="${n}" aria-pressed="${n === cur}" title="${esc(label)}" aria-label="${esc(label)}"${own ? '' : ' aria-disabled="true"'}>${ROMAN[n - 1]}</button>`;
      }).join('')}</div>
      ${next ? `<p class="bs-lock">${ROMAN[next - 1]}: beat ${esc(BODY_SIZE_FROM[next])}</p>` : '<p class="bs-lock">Bigger: more room, slower turns</p>'}`;
    wire(box, { bsize: (b) => this.resize(Number(b.dataset.v) as BodySize) });
  }

  private resize(size: BodySize): void {
    if (size === (this.s.design.size ?? 1)) return;
    const r = setBodySize(this.s, size);
    this.apply(r);
    if (r.ok) this.say(size > 1 ? `Body size ${ROMAN[size - 1]}: more room, slower` : 'Body size I: small and nimble');
  }

  /** "Upgrade all N" under the protein box: a gold plate button with the count and the total cost. */
  private renderUpAll(left: number): void {
    const slot = this.el.querySelector<HTMLElement>('.upall-slot')!;
    const n = this.tab === 'parts' ? upgradable(this.s).length : 0;
    slot.hidden = n < 2;
    this.el.classList.toggle('has-upall', n >= 2);
    if (n < 2) {
      slot.innerHTML = '';
      return;
    }
    const cost = upgradeAllCost(this.s);
    const short = Math.max(0, cost - left);
    slot.innerHTML = `<button class="btn upall" data-act="upall" ${short ? 'disabled' : ''}><span class="pc-medal">${ARROW}</span><span class="pc-up-tx"><b>Upgrade all ${n}</b><small>${ICON.dna}${short ? `Need ${short} more<span class="pw"> protein</span>` : `${cost} protein`}</small></span></button>`;
    wire(slot, { upall: () => this.upgradeEverything() });
  }

  private upgradeEverything(): void {
    const r = upgradeAll(this.s);
    this.selected = null;
    this.apply(r);
    if (r.ok) this.say(`Upgraded ${r.count} parts`);
  }

  private upgradeOne(i: number): void {
    const r = upgrade(this.s, i);
    this.apply(r);
    if (r.ok && r.moved) this.say('Slid along to make room');
  }

  /**
   * Where a part's badge goes: just outside the membrane at the part's base,
   * shifted along the edge so it never covers the part, and never on top of
   * another badge (a badge is a 44 px target).
   */
  private badgeSpot(angle: number, l: ReturnType<typeof slideLayout>, w: DOMRect, taken: readonly { x: number; y: number }[]): { x: number; y: number } {
    const reach = radiusAt(this.s.design.body, angle) + 0.28;
    const side = angle > 0 && angle < Math.PI ? 1 : -1;
    const spot = (along: number, out: number): { x: number; y: number } => ({
      x: Math.max(24, Math.min(w.width - 24, l.cx + (Math.cos(angle) * (reach + out) + Math.sin(angle) * along * side) * l.r)),
      y: Math.max(24, Math.min(w.height - 24, l.cy + (Math.sin(angle) * (reach + out) - Math.cos(angle) * along * side) * l.r)),
    });
    const tries = [spot(0.5, 0), spot(-0.5, 0), spot(0.85, 0.1), spot(-0.85, 0.1), spot(0, 0.75), spot(1.2, 0.25), spot(-1.2, 0.25)];
    return tries.find((c) => taken.every((t) => Math.hypot(t.x - c.x, t.y - c.y) >= 48)) ?? tries[0]!;
  }

  /** A gold arrow beside every placed part that has a better grade found: a tap opens its card, Upgrade focused. */
  private renderBadges(): void {
    const box = this.el.querySelector<HTMLElement>('.badges');
    if (!box) return;
    box.innerHTML = '';
    if (this.tab !== 'parts') return;
    const l = this.layout();
    const w = this.canvas.getBoundingClientRect();
    const taken: { x: number; y: number }[] = [];
    for (const i of upgradable(this.s)) {
      if (i === this.selected) continue;
      const p = this.s.design.parts[i]!;
      const to = upgradeTarget(this.s, i)!;
      const at = this.badgeSpot(p.angle, l, w, taken);
      taken.push(at);
      const b = document.createElement('button');
      b.className = `upbadge${this.o.highlight === p.kind ? ' spot' : ''}`;
      b.setAttribute('aria-label', `${CATALOGUE[p.kind].name}: upgrade to ${ROMAN[to - 1]}`);
      b.title = `Upgrade to ${ROMAN[to - 1]}: ${upgradeCost(this.s, i, to)} protein`;
      b.innerHTML = ARROW;
      b.style.left = `${at.x}px`;
      b.style.top = `${at.y}px`;
      b.addEventListener('pointerdown', (e) => e.stopPropagation());
      b.addEventListener('click', () => this.select(i, 'upgrade'));
      box.appendChild(b);
    }
  }

  private select(i: number | null, focus?: string): void {
    this.selected = i;
    this.renderCard();
    if (focus) this.focusCard(focus);
  }

  private focusCard(act: string): void {
    const b = this.el.querySelector<HTMLButtonElement>(`.partcard [data-act="${act}"]`);
    (b && !b.disabled ? b : this.el.querySelector<HTMLElement>('.partcard'))?.focus({ preventScroll: true });
  }

  private isPhone(): boolean {
    return globalThis.matchMedia?.(PHONE_MEDIA).matches ?? false;
  }

  /**
   * The selected part's card: in the right-hand panel (instead of the gauges)
   * on a desktop, a bottom sheet on a phone with the slide lifted so the part
   * stays in sight above it.
   */
  private renderCard(): void {
    this.renderBadges();
    const card = this.el.querySelector<HTMLElement>('.partcard')!;
    const p = this.selected === null ? undefined : this.s.design.parts[this.selected];
    if (!p) this.selected = null;
    const open = !!p && this.tab === 'parts';
    this.el.querySelector<HTMLElement>('.ed-btns .pairs')?.toggleAttribute('hidden', open);
    const phone = this.isPhone();
    const focused = (document.activeElement as HTMLElement | null)?.closest('.partcard') ? (document.activeElement as HTMLElement).dataset.act : undefined;
    card.hidden = !open;
    this.el.classList.toggle('carding', open);
    this.el.classList.toggle('sheet', open && phone);
    // Mounted beside the gauges on desktop, straight on the editor (a sheet) on phones.
    const home = phone ? this.el : this.el.querySelector<HTMLElement>('.ed-col.right')!;
    if (card.parentElement !== home) home.insertBefore(card, phone ? null : home.querySelector('.ed-btns'));
    if (!open) {
      card.innerHTML = '';
      this.liftSlide(0);
      return;
    }
    const i = this.selected!;
    renderPartCard(card, this.s, i, {
      close: () => this.select(null),
      upgrade: () => this.upgradeOne(i),
      tier: (t) => (t === upgradeTarget(this.s, i) ? this.upgradeOne(i) : this.apply(setTier(this.s, i, t))),
      pair: () => this.apply(toggleMirror(this.s, i)),
      remove: () => this.removeSelected(),
    }, phone ? 58 : 92);
    if (focused) this.focusCard(focused);
    this.liftSlide(phone ? card.offsetHeight : 0);
  }

  /** Phones: slide the plate up just enough that the selected part sits above the sheet. */
  private liftSlide(sheet: number): void {
    const centre = this.el.querySelector<HTMLElement>('.ed-centre')!;
    const p = this.selected === null ? null : this.s.design.parts[this.selected];
    let lift = 0;
    if (sheet && p) {
      const l = this.layout();
      const box = this.canvas.getBoundingClientRect();
      const reach = radiusAt(this.s.design.body, p.angle) + CATALOGUE[p.kind].tiers[p.tier].size;
      const lowest = Math.max(Math.sin(p.angle), p.mirror ? Math.sin(-p.angle) : -1);
      const bottom = l.cy + Math.max(lowest * reach, 0.6) * l.r + 18;
      lift = Math.max(0, Math.round(bottom - (box.height - sheet)));
    }
    centre.style.setProperty('--lift', `${lift}px`);
  }

  private removeSelected(): void {
    if (this.selected === null) return;
    const r = remove(this.s, this.selected);
    this.selected = null;
    this.apply(r, 'remove');
  }

  /** Esc closes the card, U upgrades the selected part, Delete removes it. */
  private onKey(e: KeyboardEvent): void {
    if (this.selected === null || e.metaKey || e.ctrlKey || e.altKey) return;
    if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement) return;
    const i = this.selected;
    if (e.key === 'Escape') this.select(null);
    else if (e.key === 'u' || e.key === 'U') {
      if (upgradeTarget(this.s, i)) this.upgradeOne(i);
      else this.say('Already the best grade you have');
    } else if (e.key === 'Delete' || e.key === 'Backspace') this.removeSelected();
    else return;
    e.preventDefault();
    e.stopPropagation();
  }

  private apply(r: EditResult, sound: 'place' | 'remove' = 'place'): void {
    if (!r.ok) {
      this.say(r.reason);
      this.o.sound.play('deny');
      return;
    }
    this.s = r.state;
    this.o.sound.play(sound);
    this.refresh();
  }

  private say(msg: string): void {
    const el = this.el.querySelector<HTMLElement>('.ed-msg')!;
    el.textContent = msg;
    el.classList.add('on');
    if (this.msgTimer) clearTimeout(this.msgTimer);
    this.msgTimer = setTimeout(() => el.classList.remove('on'), 1600);
  }

  // Slide -------------------------------------------------------------------

  private layout(): ReturnType<typeof slideLayout> {
    const r = this.canvas.getBoundingClientRect();
    return slideLayout(r.width, r.height);
  }

  /** Pointer (client px) → slide px, body polar angle and distance (radii). */
  private probe(cx: number, cy: number): { x: number; y: number; angle: number; d: number; inside: boolean } {
    const box = this.canvas.getBoundingClientRect();
    const x = cx - box.left;
    const y = cy - box.top;
    const l = slideLayout(box.width, box.height);
    const bx = (x - l.cx) / l.r;
    const by = (y - l.cy) / l.r;
    return { x, y, angle: Math.atan2(by, bx), d: Math.hypot(bx, by), inside: x >= 0 && y >= 0 && x <= box.width && y <= box.height };
  }

  private bindPointer(): void {
    const on = <K extends keyof WindowEventMap>(type: K, fn: (e: WindowEventMap[K]) => void): void => {
      window.addEventListener(type, fn as EventListener);
      this.off.push(() => window.removeEventListener(type, fn as EventListener));
    };
    this.canvas.addEventListener('pointerdown', (e) => this.downOnSlide(e));
    on('pointermove', (e) => this.moveDrag(e));
    on('pointerup', (e) => this.endDrag(e));
    on('pointercancel', () => this.cancelDrag());
    on('resize', () => this.renderCard());
    on('keydown', (e) => this.onKey(e));
    const back = (): void => {
      if (!document.hidden) this.slide.invalidate();
    };
    document.addEventListener('visibilitychange', back);
    this.off.push(() => document.removeEventListener('visibilitychange', back));
  }

  private downOnSlide(e: PointerEvent): void {
    e.preventDefault();
    const p = this.probe(e.clientX, e.clientY);
    const l = this.layout();
    if (this.tab === 'look') {
      const hp = handlePoints(l, this.s.design);
      for (const k of ['aspect', 'bulge'] as const) {
        if (Math.hypot(p.x - hp[k].x, p.y - hp[k].y) < 26) {
          this.drag = { mode: 'body', which: k, x0: e.clientX, y0: e.clientY, body: this.s.design.body };
          this.bodyStart = this.s;
          return;
        }
      }
    }
    const rm = radiusAt(this.s.design.body, p.angle);
    const i = partNear(this.s.design, p.angle, 0.38);
    const part = this.s.design.parts[i];
    const reach = part ? CATALOGUE[part.kind].tiers[part.tier].size : 0;
    if (i >= 0 && p.d > rm * 0.45 && p.d < rm + reach + 0.45) {
      this.drag = { mode: 'move', index: i, x0: e.clientX, y0: e.clientY, moved: false };
      return;
    }
    this.select(null);
  }

  private moveDrag(e: PointerEvent): void {
    const d = this.drag;
    if (!d) return;
    this.pointer = { x: e.clientX, y: e.clientY };
    if (d.mode === 'body') {
      const l = this.layout();
      const dx = (e.clientX - d.x0) / l.r;
      const body = d.which === 'aspect'
        ? { ...d.body, aspect: clamp(d.body.aspect - dx * 0.9, BODY_LIMITS.aspect) }
        : { ...d.body, bulge: clamp(d.body.bulge + dx * 1.1, BODY_LIMITS.bulge) };
      this.s = { ...tryBody(this.s, body), history: this.s.history };
      this.renderBank();
      return;
    }
    if (Math.hypot(e.clientX - d.x0, e.clientY - d.y0) > MOVE_PX) d.moved = true;
    if (d.mode === 'new') this.floatGhost(e, d.kind, d.tier);
  }

  /** Off the slide, the dragged part follows the finger as a little picture. */
  private floatGhost(e: PointerEvent, kind: PartKind, tier: Tier): void {
    const p = this.probe(e.clientX, e.clientY);
    const show = !p.inside;
    if (show && !this.ghost) {
      this.ghost = partThumb(kind, tier, this.s.design.ink, 72);
      this.ghost.classList.add('floatghost');
      document.body.appendChild(this.ghost);
    }
    if (this.ghost) {
      this.ghost.hidden = !show;
      this.ghost.style.left = `${e.clientX}px`;
      this.ghost.style.top = `${e.clientY}px`;
    }
  }

  private endDrag(e: PointerEvent): void {
    const d = this.drag;
    if (!d) return;
    this.drag = null;
    this.ghost?.remove();
    this.ghost = null;
    const p = this.probe(e.clientX, e.clientY);
    if (d.mode === 'body') {
      const base = this.bodyStart;
      this.bodyStart = null;
      if (base && base.design !== this.s.design) this.s = { ...this.s, history: [...base.history, base.design] };
      this.renderLook();
      this.renderTray();
      return;
    }
    if (d.mode === 'new') {
      if (!d.moved) {
        const r = place(this.s, d.kind, d.tier, this.freeAngle(d.kind), this.pairs);
        this.apply(r);
        if (r.ok) this.selected = this.s.design.parts.length - 1;
        this.renderCard();
        return;
      }
      if (!p.inside || p.d > 3) return;
      const r = place(this.s, d.kind, d.tier, p.angle, this.pairs);
      this.apply(r);
      return;
    }
    if (!d.moved) {
      this.o.sound.click();
      this.select(this.selected === d.index ? null : d.index);
      return;
    }
    if (this.offMembrane(p)) {
      this.selected = null;
      this.apply(remove(this.s, d.index), 'remove');
      return;
    }
    this.apply(move(this.s, d.index, this.dragAngle(d.index, p.angle)));
    this.select(d.index);
  }

  private cancelDrag(): void {
    this.drag = null;
    this.ghost?.remove();
    this.ghost = null;
  }

  /** A placed part dragged far out, or deep inside, comes off. */
  private offMembrane(p: { d: number; angle: number; inside: boolean }): boolean {
    const rm = radiusAt(this.s.design.body, p.angle);
    return !p.inside || p.d > rm + 1.55 || p.d < rm * 0.3;
  }

  /** Mirrored parts are dragged by either copy: grabbing the lower copy moves the pair the same way. */
  private dragAngle(i: number, angle: number): number {
    const part = this.s.design.parts[i];
    if (!part?.mirror) return angle;
    return Math.abs(wrapAngle(angle - part.angle)) <= Math.abs(wrapAngle(angle + part.angle)) ? angle : -angle;
  }

  /** Where a tapped tray part goes: its natural place, or the nearest free spot. */
  private freeAngle(kind: PartKind): number {
    return thumbAngle(kind);
  }

  private frame(dt: number): void {
    const dpr = Math.min(2, globalThis.devicePixelRatio || 1);
    const box = this.canvas.getBoundingClientRect();
    const w = Math.round(box.width * dpr);
    const h = Math.round(box.height * dpr);
    if (this.canvas.width !== w || this.canvas.height !== h) {
      this.canvas.width = w;
      this.canvas.height = h;
      this.renderCard();
    }
    const l = slideLayout(box.width, box.height);
    const state = this.slideState();
    this.slide.draw(l, state, dpr);
    this.gaugePanel.draw(gauges(statsOf({ ...this.s, design: state.design })), dt);
  }

  /** What the slide shows this frame, including the live preview of a drag. */
  private slideState(): SlideState {
    const base: SlideState = { design: this.s.design, time: this.t, slot: null, ghostAngle: null, selected: this.selected, red: null, handles: this.tab === 'look' };
    const d = this.drag;
    const ptr = this.pointer;
    if (!d || !ptr || d.mode === 'body' || !d.moved) return base;
    const p = this.probe(ptr.x, ptr.y);
    if (d.mode === 'new') {
      if (!p.inside) return { ...base, slot: slotOf(d.kind) };
      const a = p.d < 3 ? previewPlace(this.s, d.kind, d.tier, p.angle, this.pairs) : null;
      if (a === null) return { ...base, slot: slotOf(d.kind), red: { kind: d.kind, tier: d.tier, x: p.x, y: p.y, remove: false } };
      const r = place(this.s, d.kind, d.tier, a, this.pairs);
      return r.ok ? { ...base, design: r.state.design, slot: slotOf(d.kind), ghostAngle: a, selected: null } : { ...base, slot: slotOf(d.kind), red: { kind: d.kind, tier: d.tier, x: p.x, y: p.y, remove: false } };
    }
    const part = this.s.design.parts[d.index];
    if (!part) return base;
    const without = remove(this.s, d.index);
    if (this.offMembrane(p)) return { ...base, design: without.ok ? without.state.design : base.design, selected: null, red: { kind: part.kind, tier: part.tier, x: p.x, y: p.y, remove: true } };
    const angle = this.dragAngle(d.index, p.angle);
    const a = previewMove(this.s, d.index, angle);
    if (a === null) return { ...base, design: without.ok ? without.state.design : base.design, selected: null, slot: slotOf(part.kind), red: { kind: part.kind, tier: part.tier, x: p.x, y: p.y, remove: false } };
    const r = move(this.s, d.index, a);
    return r.ok ? { ...base, design: r.state.design, slot: slotOf(part.kind), ghostAngle: a, selected: null } : base;
  }
}

const clamp = (v: number, lim: { readonly min: number; readonly max: number }): number => Math.max(lim.min, Math.min(lim.max, v));
