import { STICK_MIN } from '@16bitink/game-sdk';
import type { Button } from '../design/catalogue';
import type { CellDesign, PartKind } from '../design/types';
import type { SimView } from '../app/contract';
import { drawCell } from '../art/compose';
import { hiCanvas, ICON, partThumb, wire } from './dom';

/**
 * The play HUD. Laptop: a plate strip along the top (hearts, lives, goal,
 * growth bar with step dots, DNA, sound, pause) and round part buttons in
 * the corner. Phone: two side columns beside the play (never over it):
 * hearts, goal, growth and the stick on the left; pause, sound, the part
 * buttons and Divide on the right, every target ≥ 48 px.
 */
const BUTTON_PART: Readonly<Record<Button, PartKind>> = { dash: 'jet', toxin: 'toxin', shock: 'shock' };
const BUTTON_LABEL: Readonly<Record<Button, string>> = { dash: 'Dash', toxin: 'Toxin', shock: 'Shock' };
const CD_R = 44;
const CD_LEN = 2 * Math.PI * CD_R;

export interface HudHooks {
  pause(): void;
  sound(): boolean;
  press(b: Button | 'divide'): void;
  stick(v: { x: number; y: number } | null): void;
}

export class Hud {
  private readonly top: HTMLElement;
  private readonly left: HTMLElement;
  private readonly right: HTMLElement;
  private readonly corner: HTMLElement;
  private buttons: readonly Button[] = [];
  private last = { hearts: -1, maxHearts: -1, lives: -1, dna: -1, goal: '', growth: -1, steps: '', divide: -1, cds: '', tide: '', marks: '', rides: '', allies: '' };

  constructor(private readonly root: HTMLElement, private readonly hooks: HudHooks, private soundOn: boolean, private readonly touch: boolean) {
    injectChapterCss();
    root.innerHTML = `
      <div class="hud-top">${this.statsHtml()}<div class="tools">${this.toolsHtml()}</div></div>
      <div class="actions"></div>
      <div class="side left">${this.statsHtml()}</div>
      <div class="side right"><div class="row" style="gap:6px">${this.toolsHtml()}</div><div class="col center acts" style="gap:10px"></div></div>
      <div class="stick-zone"><div class="stick-base"></div><div class="stick-knob"></div></div>`;
    [this.top, this.corner, this.left, this.right] = Array.from(root.children) as HTMLElement[] as [HTMLElement, HTMLElement, HTMLElement, HTMLElement];
    wire(root, { pause: () => hooks.pause(), sound: () => this.flipSound() });
    this.bindStick(root.querySelector<HTMLElement>(':scope > .stick-zone')!);
  }

  private statsHtml(): string {
    return `<div class="col" style="gap:4px"><div class="hearts"></div><div class="lives"></div></div>
      <div class="goalbox"><div class="g"></div><div class="growth"><i></i></div></div>
      <div class="ch-row"><div class="tide" hidden>${TIDE_SVG}</div><div class="ch-count marks" hidden>${SHELL_SVG}<span></span></div><div class="ch-count rides" hidden>${BUBBLE_SVG}<span></span></div><div class="ch-allies" hidden title="Your colony"></div></div>
      <div class="dna">${ICON.dna}<span>0</span></div>`;
  }

  private toolsHtml(): string {
    return `<button class="btn icon-btn snd" data-act="sound" aria-label="Sound">${ICON.sound(this.soundOn)}</button><button class="btn icon-btn" data-act="pause" aria-label="Pause">${ICON.pause}</button>`;
  }

  private flipSound(): void {
    this.soundOn = this.hooks.sound();
    for (const b of this.root.querySelectorAll('.snd')) b.innerHTML = ICON.sound(this.soundOn);
  }

  /** Rebuilds the part buttons for a design (after the editor). */
  setDesign(design: CellDesign, buttons: readonly Button[]): void {
    this.buttons = buttons;
    const make = (phone: boolean): string => [
      ...buttons.map((b, i) => {
        const tier = design.parts.find((p) => p.kind === BUTTON_PART[b])?.tier ?? 1;
        return `<button class="act" data-b="${b}" data-tier="${tier}" aria-label="${BUTTON_LABEL[b]}"><svg class="cd" viewBox="0 0 100 100"><circle cx="50" cy="50" r="${CD_R}" stroke-dasharray="0 ${CD_LEN}"/></svg><i></i>${phone || this.touch ? '' : `<span class="key">${i === 0 ? '␣' : i + 1}</span>`}<span class="lbl">${BUTTON_LABEL[b]}</span></button>`;
      }),
      `<button class="act divide" data-b="divide" aria-label="Divide" disabled><span class="meter"></span><i></i>${phone || this.touch ? '' : '<span class="key">E</span>'}<span class="lbl">Divide</span></button>`,
    ].join('');
    this.corner.innerHTML = make(false);
    this.right.querySelector('.acts')!.innerHTML = make(true);
    for (const el of this.root.querySelectorAll<HTMLElement>('.act')) {
      const b = el.dataset.b as Button | 'divide';
      const pic = b === 'divide' ? divideThumb(design) : partThumb(BUTTON_PART[b], Number(el.dataset.tier) as 1 | 2 | 3, design.ink, 62);
      el.querySelector('i')?.replaceWith(pic);
      el.addEventListener('pointerdown', (e) => {
        e.preventDefault();
        e.stopPropagation();
        if (!(el as HTMLButtonElement).disabled) this.hooks.press(b);
      });
    }
    this.last.divide = -1;
    this.last.cds = '';
  }

  update(v: SimView): void {
    const L = this.last;
    if (v.hearts !== L.hearts || v.maxHearts !== L.maxHearts) {
      const lost = v.hearts < L.hearts;
      const html = Array.from({ length: v.maxHearts }, (_, i) => ICON.heart(i < v.hearts, lost && i === v.hearts ? 'pop' : '')).join('');
      for (const el of this.root.querySelectorAll('.hearts')) el.innerHTML = html;
      L.hearts = v.hearts;
      L.maxHearts = v.maxHearts;
    }
    if (v.lives !== L.lives) {
      const gained = L.lives >= 0 && v.lives > L.lives;
      const html = `${[0, 1, 2].map((i) => {
        const icon = ICON.life(i < v.lives);
        return gained && i === v.lives - 1 ? `<span class="life-new">${icon}</span>` : icon;
      }).join('')}`;
      for (const el of this.root.querySelectorAll('.lives')) el.innerHTML = html;
      L.lives = v.lives;
    }
    if (v.dna !== L.dna) {
      for (const el of this.root.querySelectorAll<HTMLElement>('.dna')) {
        el.querySelector('span')!.textContent = String(v.dna);
        el.classList.remove('bump');
        void el.offsetWidth;
        el.classList.add('bump');
      }
      L.dna = v.dna;
    }
    const goal = `${v.goal.text}|${v.goal.progress}|${v.goal.target}|${v.sizeStep}`;
    if (goal !== L.goal) {
      const prog = v.goal.target > 1 ? `<b>${Math.min(v.goal.progress, v.goal.target)}/${v.goal.target}</b>` : '';
      for (const el of this.root.querySelectorAll('.goalbox .g')) el.innerHTML = `${escText(v.goal.text)}${prog}`;
      L.goal = goal;
    }
    const g = Math.round(v.growth * 200) / 200;
    if (g !== L.growth) {
      for (const el of this.root.querySelectorAll<HTMLElement>('.growth')) {
        el.querySelector('i')!.style.width = `${Math.min(100, g * 100)}%`;
        el.classList.toggle('full', g >= 1);
      }
      L.growth = g;
    }
    const d = Math.round(v.divideMeter * 50) / 50;
    if (d !== L.divide) {
      for (const el of this.root.querySelectorAll<HTMLButtonElement>('.divide')) {
        el.disabled = d < 1;
        el.classList.toggle('lit', d >= 1);
        el.style.setProperty('--m', `${d * 100}%`);
      }
      L.divide = d;
    }
    this.chapterBits(v);
    this.colonyBits(v);
    // Cooldown rings: only touch the DOM when a ring moved (every frame's attribute writes cost style recalcs).
    const cds = this.buttons.map((b) => Math.round((v.cooldowns[b] ?? 0) * 200) / 200).join('|');
    if (cds === L.cds) return;
    L.cds = cds;
    for (const el of this.root.querySelectorAll<HTMLElement>('.act[data-b]')) {
      const b = el.dataset.b as Button | 'divide';
      if (b === 'divide') continue;
      const cd = Math.round((v.cooldowns[b] ?? 0) * 200) / 200;
      el.classList.toggle('cooling', cd > 0);
      el.querySelector('circle')?.setAttribute('stroke-dasharray', `${cd * CD_LEN} ${CD_LEN}`);
    }
  }

  /**
   * The tide dial (a brass ring: the arrow turns to where the water pulls and
   * fades at slack; the hand sweeps the cycle and blinks before a turn) and
   * the shell-marker and bubble-column counters. Writes only on change.
   */
  private chapterBits(v: SimView): void {
    const L = this.last;
    const c = v.current ?? null;
    const tide = c ? `${Math.round((Math.atan2(c.y, c.x) * 180) / Math.PI / 3) * 3}|${Math.round(Math.abs(c.strength) * 20)}|${Math.round(c.phase * 90)}|${c.turnIn !== null && c.turnIn < 3}` : '';
    if (tide !== L.tide) {
      L.tide = tide;
      for (const el of this.root.querySelectorAll<HTMLElement>('.tide')) {
        el.hidden = !c;
        if (!c) continue;
        const mag = Math.min(1, Math.abs(c.strength));
        const deg = (Math.atan2(c.y, c.x) * 180) / Math.PI;
        el.style.setProperty('--a', `${Number.isFinite(deg) && mag > 0.02 ? deg : 0}deg`);
        el.style.setProperty('--m', String(0.2 + 0.8 * mag));
        el.style.setProperty('--h', `${c.phase * 360}deg`);
        el.classList.toggle('turning', c.turnIn !== null && c.turnIn < 3);
        el.classList.toggle('slack', mag < 0.12);
        el.title = mag < 0.12 ? 'Slack water' : `Tide pulling, ${Math.round(mag * 100)}%`;
      }
    }
    const markers = v.markers ?? [];
    const marks = markers.length ? `${markers.filter((m) => m.state === 'done').length}/${markers.length}` : '';
    if (marks !== L.marks) {
      L.marks = marks;
      for (const el of this.root.querySelectorAll<HTMLElement>('.ch-count.marks')) {
        el.hidden = !marks;
        el.querySelector('span')!.textContent = marks;
        el.classList.remove('bump');
        void el.offsetWidth;
        if (marks) el.classList.add('bump');
      }
    }
    const lanes = v.lanes?.length ?? 0;
    const rides = lanes ? String(v.rides ?? 0) : '';
    if (rides !== L.rides) {
      L.rides = rides;
      for (const el of this.root.querySelectorAll<HTMLElement>('.ch-count.rides')) {
        el.hidden = !rides;
        el.querySelector('span')!.textContent = rides;
        el.classList.remove('bump');
        void el.offsetWidth;
        if (rides) el.classList.add('bump');
      }
    }
  }

  /** Your colony: one small cell per sister place, inked while she is with you (like hearts), bumping on a change. */
  private colonyBits(v: SimView): void {
    const col = v.colony ?? null;
    const key = col && col.size > 0 ? `${col.allies}/${col.size}` : '';
    if (key === this.last.allies) return;
    const lost = col && this.last.allies ? col.allies < Number(this.last.allies.split('/')[0]) : false;
    this.last.allies = key;
    for (const el of this.root.querySelectorAll<HTMLElement>('.ch-allies')) {
      el.hidden = !key;
      if (!col || !key) continue;
      el.innerHTML = Array.from({ length: col.size }, (_, i) => sisterSvg(i < col.allies, lost && i === col.allies)).join('');
      el.title = `Your colony: ${col.allies} of ${col.size} sisters with you`;
    }
  }

  private bindStick(zone: HTMLElement): void {
    const knob = zone.querySelector<HTMLElement>('.stick-knob')!;
    let id: number | null = null;
    const set = (e: PointerEvent): void => {
      const r = zone.getBoundingClientRect();
      const max = STICK_MIN.base / 2 - 8;
      let dx = e.clientX - (r.left + r.width / 2);
      let dy = e.clientY - (r.top + r.height / 2);
      const l = Math.hypot(dx, dy);
      if (l > max) {
        dx = (dx / l) * max;
        dy = (dy / l) * max;
      }
      knob.style.transform = `translate(${dx}px, ${dy}px)`;
      this.hooks.stick({ x: dx / max, y: dy / max });
    };
    const end = (e: PointerEvent): void => {
      if (e.pointerId !== id) return;
      id = null;
      knob.style.transform = '';
      this.hooks.stick(null);
    };
    zone.addEventListener('pointerdown', (e) => {
      id = e.pointerId;
      zone.setPointerCapture(e.pointerId);
      set(e);
    });
    zone.addEventListener('pointermove', (e) => {
      if (e.pointerId === id) set(e);
    });
    zone.addEventListener('pointerup', end);
    zone.addEventListener('pointercancel', end);
  }

  get partButtons(): readonly Button[] {
    return this.buttons;
  }
}

const escText = (s: string): string => s.replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);

/** The Divide button's picture: the cell pinching in two. */
function divideThumb(design: CellDesign): HTMLCanvasElement {
  const size = 62;
  const plain: CellDesign = { ...design, parts: design.parts.filter((p) => p.kind === 'eyespot') };
  return hiCanvas(size, size, (ctx) => {
    drawCell(ctx, plain, { x: size / 2 - 11, y: size / 2, radius: 13, facing: -Math.PI / 2, time: 0.1 });
    drawCell(ctx, plain, { x: size / 2 + 11, y: size / 2, radius: 13, facing: -Math.PI / 2, time: 0.4, seed: 0.3 });
  });
}

/** The tide dial: brass bezel, ink ticks, a phase hand and the flow arrow (rotated by CSS variables). */
const TIDE_SVG = `<svg viewBox="0 0 64 64" aria-hidden="true">
<defs><radialGradient id="ikc-brass" cx="40%" cy="35%" r="70%"><stop offset="0" stop-color="#f6dd8e"/><stop offset="0.6" stop-color="#d7a94a"/><stop offset="1" stop-color="#9a7417"/></radialGradient></defs>
<circle cx="32" cy="32" r="30" fill="url(#ikc-brass)" stroke="#1b1a1f" stroke-width="2"/>
<circle cx="32" cy="32" r="23.5" fill="#e9f1ec" stroke="#1b1a1f" stroke-width="1.4"/>
<g stroke="#1b1a1f" stroke-width="1.2">${Array.from({ length: 12 }, (_, i) => {
  const a = (i / 12) * Math.PI * 2;
  const r0 = i % 3 === 0 ? 24.5 : 26;
  return `<line x1="${(32 + Math.cos(a) * r0).toFixed(1)}" y1="${(32 + Math.sin(a) * r0).toFixed(1)}" x2="${(32 + Math.cos(a) * 29).toFixed(1)}" y2="${(32 + Math.sin(a) * 29).toFixed(1)}"/>`;
}).join('')}</g>
<g class="hand"><line x1="32" y1="32" x2="32" y2="11" stroke="#987226" stroke-width="1.6" stroke-linecap="round"/><circle cx="32" cy="11" r="2" fill="#987226"/></g>
<g class="flow"><path d="M14 32 C 20 29 25 35 31 32 C 36 29.5 40 33 44 32" fill="none" stroke="#3d7d74" stroke-width="3" stroke-linecap="round"/><path d="M41 25.5 L51 32 L41 38.5 Z" fill="#3d7d74" stroke="#1b1a1f" stroke-width="1.4" stroke-linejoin="round"/></g>
<circle cx="32" cy="32" r="3" fill="#1b1a1f"/></svg>`;

const SHELL_SVG = `<svg viewBox="0 0 32 32" aria-hidden="true"><path d="M16 28 L 7 24 C 2 16 6 6 16 4 C 26 6 30 16 25 24 Z" fill="#efd2bf" stroke="#1b1a1f" stroke-width="1.6" stroke-linejoin="round"/>${[-9, -4.5, 0, 4.5, 9].map((x) => `<path d="M16 27 L ${16 + x} 7" stroke="#a65d4c" stroke-width="0.9"/>`).join('')}</svg>`;
const BUBBLE_SVG = `<svg viewBox="0 0 32 32" aria-hidden="true"><circle cx="13" cy="20" r="8" fill="#c9e0de" stroke="#3d6774" stroke-width="1.6"/><circle cx="22" cy="9" r="5" fill="#c9e0de" stroke="#3d6774" stroke-width="1.4"/><circle cx="10" cy="17" r="2" fill="#fffdf6"/></svg>`;

/** A sister place in the colony row: a little cell, inked when she is with you, a dashed ghost when not. */
function sisterSvg(on: boolean, pop: boolean): string {
  return on
    ? `<svg viewBox="0 0 32 32" aria-hidden="true"><circle cx="16" cy="16" r="11" fill="#f3ead2" stroke="#1b1a1f" stroke-width="2"/><circle cx="13" cy="15" r="4" fill="#9a80bd" stroke="#5d4887" stroke-width="1"/><circle cx="20" cy="12" r="1.6" fill="#1b1a1f"/><circle cx="22" cy="18" r="1.3" fill="#1b1a1f"/></svg>`
    : `<svg viewBox="0 0 32 32" aria-hidden="true" class="${pop ? 'pop' : ''}"><circle cx="16" cy="16" r="11" fill="none" stroke="#1b1a1f" stroke-width="1.6" stroke-dasharray="3 3" opacity="0.5"/></svg>`;
}

/** The chapter HUD's styles (kept here with the markup; injected once). */
function injectChapterCss(): void {
  if (document.getElementById('ikc-hud-ch')) return;
  const st = document.createElement('style');
  st.id = 'ikc-hud-ch';
  st.textContent = `
.ikc .ch-row { display: flex; align-items: center; gap: 10px; }
.ikc .ch-row [hidden] { display: none !important; }
.ikc .ch-row:not(:has(> :not([hidden]))) { display: none; }
.ikc .tide { width: 56px; height: 56px; flex: none; filter: drop-shadow(0 2px 0 rgba(40,30,20,0.25)); }
.ikc .tide svg { width: 100%; height: 100%; display: block; }
.ikc .tide .flow { transform-origin: 32px 32px; transform: rotate(var(--a, 0deg)) scale(var(--m, 1)); transition: transform 0.25s ease-out, opacity 0.4s; }
.ikc .tide .hand { transform-origin: 32px 32px; transform: rotate(var(--h, 0deg)); transition: transform 0.25s linear; }
.ikc .tide.slack .flow { opacity: 0.35; }
.ikc .tide.turning { animation: ikc-tide-turn 0.6s ease-in-out infinite alternate; }
@keyframes ikc-tide-turn { from { transform: rotate(-4deg); } to { transform: rotate(4deg); } }
.ikc .ch-count { display: flex; align-items: center; gap: 4px; font: italic 700 22px var(--serif, Georgia, serif); }
.ikc .ch-count svg { width: 26px; height: 26px; }
.ikc .ch-count.bump { animation: ikc-bump 0.3s ease; }
.ikc.phone .ch-row { flex-wrap: wrap; gap: 6px; }
.ikc.phone .tide { width: 44px; height: 44px; }
.ikc.phone .ch-count { font-size: 18px; }
.ikc .ch-allies { display: flex; gap: 2px; }
.ikc .ch-allies svg { width: 26px; height: 26px; }
.ikc .ch-allies svg.pop { animation: ikc-bump 0.4s ease; }
.ikc.phone .ch-allies svg { width: 22px; height: 22px; }
/* toasts stack in a column instead of sitting on top of each other */
.ikc .toasts { display: flex; flex-direction: column; align-items: center; gap: 8px; }
.ikc .toasts::before { content: ''; flex: 0 0 16%; }
/* a life won back by dividing: the new cell pops in */
.ikc .life-new { display: inline-block; animation: ikc-life-new 0.9s ease-out both; }
@keyframes ikc-life-new { 0% { transform: scale(0.2); opacity: 0; } 55% { transform: scale(1.45); opacity: 1; } 100% { transform: scale(1); } }
.ikc .toasts .toast { position: relative; left: auto; top: auto; flex: none; animation-name: ikc-toast-stack; }
@keyframes ikc-toast-stack { 0% { opacity: 0; transform: translateY(16px) scale(0.92); } 10%, 82% { opacity: 1; transform: none; } 100% { opacity: 0; transform: translateY(-10px); } }
`;
  document.head.appendChild(st);
}
